
import { NextRequest, NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";

// Retry Gemini API when temporary errors (503 / 429) occur.
async function generateWithRetry(
  ai: GoogleGenAI,
  prompt: string
) {
  const delays = [2000, 4000];

  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      return await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: prompt,
        config: {
          responseMimeType: "application/json",
        },
      });
    } catch (error) {
      console.error(
        `Gemini attempt ${attempt + 1} failed:`,
        error
      );

      if (attempt === 2) {
        throw error;
      }

      // Retry only temporary server/rate-limit errors.
      const errorMessage =
        error instanceof Error ? error.message : String(error);

      const isTemporaryError =
        errorMessage.includes("503") ||
        errorMessage.includes("429") ||
        errorMessage.includes("UNAVAILABLE") ||
        errorMessage.includes("RESOURCE_EXHAUSTED");

      if (!isTemporaryError) {
        throw error;
      }

      await new Promise((resolve) =>
        setTimeout(resolve, delays[attempt])
      );
    }
  }

  throw new Error("Gemini generation failed after retries.");
}

export async function POST(request: NextRequest) {
  try {
    // 1. Check API key
    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
      return NextResponse.json(
        {
          success: false,
          message: "Gemini API key is missing.",
        },
        { status: 500 }
      );
    }

    // 2. Read request body
    const body = await request.json();

    const {
      examName,
      subject,
      totalMarks,
      duration,
      difficulty,
      questionCount,
      questionTypes,
      selectedTopics,
    } = body;

    // 3. Validate required fields
    if (
      !examName ||
      !subject ||
      !totalMarks ||
      !duration ||
      !questionCount ||
      !Array.isArray(questionTypes) ||
      questionTypes.length === 0 ||
      !Array.isArray(selectedTopics) ||
      selectedTopics.length === 0
    ) {
      return NextResponse.json(
        {
          success: false,
          message:
            "Please provide complete exam configuration and selected topics.",
        },
        { status: 400 }
      );
    }

    // 4. Validate numeric fields
    if (
      !Number.isInteger(totalMarks) ||
      !Number.isInteger(questionCount) ||
      totalMarks < 1 ||
      questionCount < 1 ||
      questionCount > 100 ||
      !Number.isInteger(duration) ||
      duration < 1
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid exam configuration.",
        },
        { status: 400 }
      );
    }

    // 5. Validate question types
    const allowedTypes = [
      "MCQ",
      "Short Answer",
      "Long Answer",
      "True/False",
    ];

    if (
      !questionTypes.every(
        (type: string) => allowedTypes.includes(type)
      )
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid question type selected.",
        },
        { status: 400 }
      );
    }

    // 6. Initialize Gemini
    const ai = new GoogleGenAI({ apiKey });

    // 7. Prepare prompt
    const prompt = `
You are an expert academic question paper generator.

Create a question paper using ONLY the supplied topics and their information.

EXAM DETAILS:
Exam Name: ${examName}
Subject: ${subject}
Total Marks: ${totalMarks}
Duration: ${duration} hours
Difficulty: ${difficulty}
Number of Questions: ${questionCount}
Allowed Question Types: ${questionTypes.join(", ")}

SELECTED TOPICS:
${JSON.stringify(selectedTopics, null, 2)}

IMPORTANT RULES:
1. Generate exactly ${questionCount} questions.
2. The sum of all question marks must equal ${totalMarks}.
3. Use only the allowed question types.
4. Follow the requested difficulty level.
5. Do not invent facts outside the supplied topics.
6. MCQs must have exactly four options and one correct answer.
7. True/False questions must have a clear correct answer.
8. Short and Long Answer questions must have model answers.
9. Give every question a unique question number.
10. Distribute questions across selected topics.
11. If a question type cannot reasonably be used, use another allowed type.
12. Return valid JSON only. No Markdown.

Return this JSON structure:

{
  "examName": "",
  "subject": "",
  "totalMarks": ${totalMarks},
  "duration": "${duration} hours",
  "difficulty": "${difficulty}",
  "instructions": [],
  "questions": [
    {
      "questionNumber": 1,
      "topic": "",
      "type": "MCQ",
      "question": "",
      "options": ["A", "B", "C", "D"],
      "correctAnswer": "",
      "modelAnswer": "",
      "marks": 1
    }
  ]
}
`;

    // 8. Generate paper with retry
    const response = await generateWithRetry(ai, prompt);

    const responseText = response.text;

    if (!responseText) {
      throw new Error("Gemini returned an empty response.");
    }

    // 9. Parse Gemini JSON response
    let paper;

    try {
      paper = JSON.parse(responseText);
    } catch {
      console.error("Invalid Gemini JSON:", responseText);

      throw new Error(
        "Gemini returned invalid JSON. Please generate again."
      );
    }

    // 10. Validate generated questions
    if (
      !paper ||
      !Array.isArray(paper.questions) ||
      paper.questions.length !== questionCount
    ) {
      throw new Error(
        "Gemini returned an incorrect number of questions. Please generate again."
      );
    }

    // 11. Validate marks
    // Automatically correct question marks to match total marks.
const questionMarks = paper.questions.map(
  (question: { marks?: number }) =>
    Math.max(1, Math.floor(Number(question.marks) || 1))
);

let calculatedMarks = questionMarks.reduce(
  (sum: number, marks: number) => sum + marks,
  0
);

// If marks are less than expected, distribute extra marks.
if (calculatedMarks < totalMarks) {
  let remainingMarks = totalMarks - calculatedMarks;
  let index = 0;

  while (remainingMarks > 0) {
    questionMarks[index] += 1;
    remainingMarks--;
    index = (index + 1) % questionMarks.length;
  }
}

// If marks are greater than expected, reduce marks carefully.
if (calculatedMarks > totalMarks) {
  let extraMarks = calculatedMarks - totalMarks;
  let index = 0;

  while (extraMarks > 0) {
    if (questionMarks[index] > 1) {
      questionMarks[index] -= 1;
      extraMarks--;
    }

    index = (index + 1) % questionMarks.length;

    if (questionMarks.every((marks: number) => marks === 1)) {
      throw new Error(
        "Cannot distribute the requested total marks across these questions."
      );
    }
  }
}

// Update marks in generated questions.
paper.questions.forEach(
  (question: { marks?: number }, index: number) => {
    question.marks = questionMarks[index];
  }
);

calculatedMarks = questionMarks.reduce(
  (sum: number, marks: number) => sum + marks,
  0
);

console.log("Final question paper marks:", calculatedMarks);

    // 12. Return successful response
    return NextResponse.json({
      success: true,
      message: "Question paper generated successfully!",
      data: paper,
    });

  } catch (error) {
    console.error("QUESTION PAPER GENERATION ERROR:", error);

    const message =
      error instanceof Error
        ? error.message
        : "Unable to generate question paper.";

    return NextResponse.json(
      {
        success: false,
        message,
      },
      { status: 500 }
    );
  }
}

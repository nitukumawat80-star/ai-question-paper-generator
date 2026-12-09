
import { NextRequest, NextResponse } from "next/server";
import { extractText } from "unpdf";

const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10 MB
const MAX_TEXT_LENGTH = 60000;

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get("file");

    // Check whether file exists
    if (!(file instanceof File)) {
      return NextResponse.json(
        {
          success: false,
          message: "PDF file not received.",
        },
        { status: 400 }
      );
    }

    // Validate PDF format
    if (
      file.type !== "application/pdf" &&
      !file.name.toLowerCase().endsWith(".pdf")
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "Please upload a valid PDF file.",
        },
        { status: 400 }
      );
    }

    // Validate file size
    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        {
          success: false,
          message: "PDF size must be less than 10 MB.",
        },
        { status: 413 }
      );
    }

    if (file.size === 0) {
      return NextResponse.json(
        {
          success: false,
          message: "Uploaded PDF is empty.",
        },
        { status: 400 }
      );
    }

    // Convert uploaded file into binary data
    const arrayBuffer = await file.arrayBuffer();
    const pdfData = new Uint8Array(arrayBuffer);

    // Extract actual PDF text
    const { totalPages, text } = await extractText(pdfData, {
      mergePages: true,
    });

    const extractedText = text.trim();

    // Check extracted text
    if (extractedText.length < 50) {
      return NextResponse.json(
        {
          success: false,
          message:
            "Very little text found in PDF. It may be a scanned PDF or image-based document.",
        },
        { status: 422 }
      );
    }

    // Gemini API currently accepts up to 60000 characters
    if (extractedText.length > MAX_TEXT_LENGTH) {
      return NextResponse.json(
        {
          success: false,
          message:
            "Extracted text is too large. Please upload a smaller PDF.",
        },
        { status: 413 }
      );
    }

    console.log("PDF extraction successful!");
    console.log("File:", file.name);
    console.log("Pages:", totalPages);
    console.log("Characters:", extractedText.length);

    return NextResponse.json({
      success: true,
      message: "PDF text extracted successfully!",
      data: {
        fileName: file.name,
        fileSize: file.size,
        extractedText,
        totalPages,
        totalCharacters: extractedText.length,
      },
    });
  } catch (error) {
    console.error("PDF EXTRACTION ERROR:", error);

    return NextResponse.json(
      {
        success: false,
        message:
          "Unable to process PDF. Please check your file.",
      },
      { status: 500 }
    );
  }
}

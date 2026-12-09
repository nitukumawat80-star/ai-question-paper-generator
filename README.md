# 🤖 AI Question Paper Generator

An AI-powered web application that automatically generates structured question papers from uploaded study materials using **Google Gemini AI**.

Upload a PDF, extract its content, identify important topics using AI, select the topics you want, and generate a question paper according to your exam configuration.

## 🚀 Project Overview

The AI Question Paper Generator simplifies the process of creating examination papers. Instead of manually reading study materials and preparing questions, users can upload their PDF documents and use AI to generate a structured question paper.

## ✨ Features

- **PDF Upload:** Upload study material in PDF format.
- **Text Extraction:** Extract text from uploaded PDF documents.
- **AI Topic Extraction:** Use Google Gemini AI to identify important topics from study material.
- **Topic Selection:** Select or deselect topics according to your requirements.
- **Exam Configuration:** Configure question paper generation settings.
- **AI Question Generation:** Automatically generate questions using Google Gemini AI.
- **Marks Distribution:** Generate questions with configured marks and total marks.
- **Structured Output:** Display generated questions in an organized question-paper format.
- **Error Handling:** Handle API errors and temporary AI service availability issues.
- **Interactive Dashboard:** User-friendly interface for managing the question-paper generation workflow.

## 🛠️ Technologies Used

| Technology | Purpose |
|---|---|
| Next.js | Frontend and backend framework |
| React.js | User interface |
| TypeScript | Type-safe development |
| Tailwind CSS | Styling and responsive UI |
| Google Gemini API | AI topic extraction and question generation |
| unpdf | PDF text extraction |
| Lucide React | Icons |
| Node.js | JavaScript runtime |

## ⚙️ How It Works

1. **Upload PDF:** The user uploads study material.
2. **Extract Text:** The application extracts text from the PDF.
3. **Extract Topics:** Gemini AI analyzes the extracted content and identifies important topics.
4. **Select Topics:** The user selects the topics for the examination.
5. **Configure Exam:** The user provides the required exam configuration.
6. **Generate Paper:** Gemini AI generates questions based on the selected topics and configuration.
7. **View Results:** The generated question paper is displayed in the application.

## 📂 Project Structure

```text
ai-question-paper-generator/
│
├── public/
│
├── src/
│   └── app/
│       ├── api/
│       │   ├── upload/
│       │   │   └── route.ts
│       │   ├── extract-topics/
│       │   │   └── route.ts
│       │   └── generate-paper/
│       │       └── route.ts
│       │
│       ├── types/
│       ├── page.tsx
│       ├── layout.tsx
│       └── globals.css
│
├── .env.local
├── .gitignore
├── package.json
├── package-lock.json
└── README.md
```

## 💻 Installation and Setup

### 1. Clone the Repository

```bash
git clone https://github.com/nitukumawat80-star/ai-question-paper-generator.git
```

### 2. Navigate to Project Folder

```bash
cd ai-question-paper-generator
```

### 3. Install Dependencies

```bash
npm install
```

### 4. Configure Gemini API Key

Create a `.env.local` file in the root directory.

Add your Google Gemini API key:

```env
GEMINI_API_KEY=your_gemini_api_key
```

Get your API key from [Google AI Studio](https://aistudio.google.com/).

**Important:** Never upload `.env.local` or expose your API key publicly.

### 5. Run the Development Server

```bash
npm run dev
```

Open your browser:

```text
http://localhost:3000
```

## 🔌 API Routes

| API Endpoint | Method | Purpose |
|---|---|---|
| `/api/upload` | POST | Upload PDF and extract text |
| `/api/extract-topics` | POST | Extract important topics using Gemini AI |
| `/api/generate-paper` | POST | Generate a question paper using Gemini AI |

## 🔐 Environment Variables

| Variable | Description |
|---|---|
| `GEMINI_API_KEY` | Google Gemini API key |

## 🎯 Project Objectives

- Automate question paper preparation.
- Reduce manual effort for teachers and students.
- Use Generative AI for educational content generation.
- Generate questions from user-provided study material.
- Make examination preparation easier and faster.

## 🔮 Future Enhancements

- Download generated question papers as PDF.
- Support multiple document formats.
- Add user authentication and personal dashboards.
- Save and manage previously generated papers.
- Add difficulty-level selection.
- Add more question formats and customizable templates.
- Improve question quality and validation.

## 👨‍💻 Developer

**Nitesh Kumawat**

B.Tech – Computer Science Engineering (Artificial Intelligence and Machine Learning)

GitHub: [@nitukumawat80-star](https://github.com/nitukumawat80-star)

## 📜 License

This project is developed for educational and learning purposes.

---

⭐ If you find this project useful, consider giving it a star on GitHub!

"use client";

import { useRef, useState } from "react";
import {
  LayoutDashboard,
  FileText,
  Upload,
  Plus,
  BookOpen,
  Settings,
  HelpCircle,
  Search,
  Bell,
  ChevronDown,
  Clock,
  FileCheck,
  Sparkles,
  Menu,
  X,
  CheckCircle,
  AlertCircle,
  ArrowLeft,
} from "lucide-react";

const menuItems = [
  { name: "Dashboard", icon: LayoutDashboard },
  { name: "My Documents", icon: FileText },
  { name: "Question Papers", icon: BookOpen },
  { name: "Question Bank", icon: FileCheck },
];

export default function Dashboard() {
  const [active, setActive] = useState("Dashboard");
  const [mobileMenu, setMobileMenu] = useState(false);

  const [fileName, setFileName] = useState("");
  const [uploading, setUploading] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);

  const [uploadMessage, setUploadMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  const [pdfInfo, setPdfInfo] = useState<{
    totalPages: number;
    totalCharacters: number;
  } | null>(null);

  const [extractedTopics, setExtractedTopics] = useState<any>(null);
  const [selectedTopics, setSelectedTopics] = useState<string[]>([]);

  // Exam Configuration
  const [examName, setExamName] = useState("Mid-Term Examination");
  const [examSubject, setExamSubject] = useState("");
  const [totalMarks, setTotalMarks] = useState(50);
  const [duration, setDuration] = useState(2);
  const [difficulty, setDifficulty] = useState("Medium");
  const [questionCount, setQuestionCount] = useState(20);

  const [questionTypes, setQuestionTypes] = useState<string[]>([
    "MCQ",
    "Short Answer",
  ]);

  const [configMessage, setConfigMessage] = useState("");
  const [configSaved, setConfigSaved] = useState(false);

  // Question Paper Generation
  const [generatingPaper, setGeneratingPaper] = useState(false);
  const [generatedPaper, setGeneratedPaper] = useState<any>(null);
  const [generationMessage, setGenerationMessage] = useState("");

  const fileInput = useRef<HTMLInputElement>(null);

  // Safe API response reader
  async function readApiResponse(response: Response) {
    const responseText = await response.text();

    console.log("API STATUS:", response.status);
    console.log("API RESPONSE:", responseText);

    try {
      return JSON.parse(responseText);
    } catch {
      console.error("API returned non-JSON response:", responseText);

      throw new Error(
        `Server returned HTML instead of JSON. HTTP Status: ${response.status}. Check VS Code terminal.`
      );
    }
  }

  // PDF Upload and AI Topic Extraction
  async function handleFileUpload(file: File) {
    if (!file.name.toLowerCase().endsWith(".pdf")) {
      setErrorMessage("Please select a PDF file.");
      return;
    }

    setFileName(file.name);
    setUploading(true);
    setAiLoading(false);

    setUploadMessage("Uploading PDF...");
    setErrorMessage("");

    setPdfInfo(null);
    setExtractedTopics(null);
    setSelectedTopics([]);

    setConfigMessage("");
    setConfigSaved(false);
    setGeneratedPaper(null);
    setGenerationMessage("");

    try {
      // STEP 1: Upload PDF
      const formData = new FormData();
      formData.append("file", file);

      const response = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });

      const result = await readApiResponse(response);

      if (!response.ok || !result.success) {
        throw new Error(result.message || "PDF upload failed.");
      }

      if (!result.data?.extractedText) {
        throw new Error("PDF text extraction returned empty data.");
      }

      setPdfInfo({
        totalPages: result.data.totalPages,
        totalCharacters: result.data.totalCharacters,
      });

      setUploadMessage("PDF extracted successfully!");

      // STEP 2: Gemini Topic Extraction
      setUploading(false);
      setAiLoading(true);

      setUploadMessage("Gemini AI is analyzing your PDF...");

      const aiResponse = await fetch("/api/extract-topics", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          text: result.data.extractedText,
        }),
      });

      const aiResult = await readApiResponse(aiResponse);

      if (!aiResponse.ok || !aiResult.success) {
        throw new Error(
          aiResult.message || "Gemini AI processing failed."
        );
      }

      const chapters = Array.isArray(aiResult.data?.chapters)
        ? aiResult.data.chapters
        : [];

      if (chapters.length === 0) {
        throw new Error(
          "Gemini returned no chapters. Please check your PDF."
        );
      }

      setExtractedTopics(aiResult.data);

      setExamSubject(aiResult.data.subject || "");
      setConfigMessage("");
      setConfigSaved(false);

      const allTopics = chapters.flatMap(
        (chapter: any, chapterIndex: number) =>
          (Array.isArray(chapter.topics) ? chapter.topics : []).map(
            (_topic: any, topicIndex: number) =>
              `${chapterIndex}-${topicIndex}`
          )
      );

      setSelectedTopics(allTopics);

      setUploadMessage(
        `Success! ${chapters.length} chapters and ${allTopics.length} topics extracted.`
      );
    } catch (error) {
      console.error("UPLOAD / AI ERROR:", error);

      const message =
        error instanceof Error
          ? error.message
          : "Something went wrong.";

      setErrorMessage(message);
      setUploadMessage("Processing failed.");
    } finally {
      setUploading(false);
      setAiLoading(false);
    }
  }

  // Select or deselect all topics
  function toggleAllTopics(selectAll: boolean) {
    if (!extractedTopics?.chapters) return;

    if (selectAll) {
      const allTopics = extractedTopics.chapters.flatMap(
        (chapter: any, chapterIndex: number) =>
          (chapter.topics || []).map(
            (_topic: any, topicIndex: number) =>
              `${chapterIndex}-${topicIndex}`
          )
      );

      setSelectedTopics(allTopics);
    } else {
      setSelectedTopics([]);
    }

    setConfigSaved(false);
  }

  // Select or deselect individual question types
  function toggleQuestionType(type: string) {
    setQuestionTypes((previous) =>
      previous.includes(type)
        ? previous.filter((item) => item !== type)
        : [...previous, type]
    );

    setConfigSaved(false);
  }

  // Save Exam Configuration
  function saveExamConfiguration() {
    setConfigMessage("");
    setConfigSaved(false);
    setGenerationMessage("");

    if (selectedTopics.length === 0) {
      setConfigMessage("Please select at least one topic.");
      return;
    }

    if (!examName.trim()) {
      setConfigMessage("Please enter an exam name.");
      return;
    }

    if (!examSubject.trim()) {
      setConfigMessage("Please enter a subject name.");
      return;
    }

    if (
      !Number.isInteger(totalMarks) ||
      totalMarks <= 0 ||
      !Number.isInteger(duration) ||
      duration <= 0 ||
      !Number.isInteger(questionCount) ||
      questionCount <= 0 ||
      questionCount > 100
    ) {
      setConfigMessage(
        "Enter valid marks, duration and question count. Maximum 100 questions."
      );
      return;
    }

    if (questionTypes.length === 0) {
      setConfigMessage("Please select at least one question type.");
      return;
    }

    setConfigSaved(true);
    setConfigMessage("Exam configuration saved successfully!");
  }

  // Get selected topic names
  function getSelectedTopicNames() {
    if (!extractedTopics?.chapters) return [];

    return extractedTopics.chapters.flatMap(
      (chapter: any, chapterIndex: number) =>
        (chapter.topics || [])
          .filter((_topic: any, topicIndex: number) =>
            selectedTopics.includes(`${chapterIndex}-${topicIndex}`)
          )
          .map((topic: any) => topic.name)
    );
  }

  // Generate Question Paper using Gemini
  async function generateQuestionPaper() {
    if (!configSaved) {
      setGenerationMessage(
        "Please save exam configuration first."
      );
      return;
    }

    if (!extractedTopics?.chapters || selectedTopics.length === 0) {
      setGenerationMessage("Please select topics first.");
      return;
    }

    setGeneratingPaper(true);
    setGenerationMessage("");
    setGeneratedPaper(null);

    try {
      // Get complete selected topic information
      const selectedTopicData = extractedTopics.chapters.flatMap(
        (chapter: any, chapterIndex: number) =>
          (chapter.topics || [])
            .filter((_topic: any, topicIndex: number) =>
              selectedTopics.includes(`${chapterIndex}-${topicIndex}`)
            )
            .map((topic: any) => ({
              chapterName: chapter.chapterName,
              chapterNumber: chapter.chapterNumber,
              name: topic.name,
              subtopics: topic.subtopics || [],
              keyConcepts: topic.keyConcepts || [],
              formulas: topic.formulas || [],
            }))
      );

      // Match backend accepted question type names
      const normalizedQuestionTypes = questionTypes.map((type) =>
        type === "True / False" ? "True/False" : type
      );

      const response = await fetch("/api/generate-paper", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          examName,
          subject: examSubject,
          totalMarks,
          duration,
          difficulty,
          questionCount,
          questionTypes: normalizedQuestionTypes,
          selectedTopics: selectedTopicData,
        }),
      });

      const result = await readApiResponse(response);

      if (!response.ok || !result.success) {
  console.error("GENERATION API STATUS:", response.status);
  console.error("GENERATION API RESPONSE:", result);

  alert(
    `Generation Error: ${
      result.message || "Unknown error"
    }`
  );

  throw new Error(
    result.message || "Question paper generation failed."
  );
}
      if (
        !result.data ||
        !Array.isArray(result.data.questions) ||
        result.data.questions.length === 0
      ) {
        throw new Error("Generated question paper is empty or invalid.");
      }

      setGeneratedPaper(result.data);
      setGenerationMessage("Question paper generated successfully!");
      setActive("Generated Paper");
    } catch (error) {
      console.error("QUESTION GENERATION ERROR:", error);

      setGenerationMessage(
        error instanceof Error
          ? error.message
          : "Unable to generate question paper."
      );
    } finally {
      setGeneratingPaper(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#f6f7fb] text-slate-800">
      <div className="flex min-h-screen">

        {/* Sidebar */}
        <aside
          className={`fixed inset-y-0 left-0 z-30 w-64 border-r border-slate-200 bg-white p-6 transition-transform lg:static lg:translate-x-0 ${
            mobileMenu ? "translate-x-0" : "-translate-x-full"
          }`}
        >
          <div className="mb-10 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600 text-white">
                <BookOpen size={22} />
              </div>

              <div>
                <h1 className="text-lg font-bold text-slate-900">
                  PaperGen AI
                </h1>
                <p className="text-xs text-slate-500">
                  Smart Exam Creator
                </p>
              </div>
            </div>

            <button
              className="lg:hidden"
              onClick={() => setMobileMenu(false)}
            >
              <X size={20} />
            </button>
          </div>

          <p className="mb-4 text-xs font-semibold uppercase tracking-wider text-slate-400">
            Workspace
          </p>

          <nav className="space-y-2">
            {menuItems.map((item) => {
              const Icon = item.icon;

              return (
                <button
                  key={item.name}
                  onClick={() => {
                    setActive(item.name);
                    setMobileMenu(false);
                  }}
                  className={`flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium transition ${
                    active === item.name
                      ? "bg-indigo-50 text-indigo-700"
                      : "text-slate-500 hover:bg-slate-50"
                  }`}
                >
                  <Icon size={19} />
                  {item.name}
                </button>
              );
            })}
          </nav>

          <div className="mt-10">
            <p className="mb-4 text-xs font-semibold uppercase tracking-wider text-slate-400">
              Preferences
            </p>

            <button
              onClick={() => setActive("Settings")}
              className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm text-slate-500 hover:bg-slate-50"
            >
              <Settings size={19} />
              Settings
            </button>

            <button
              onClick={() => setActive("Help & Support")}
              className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm text-slate-500 hover:bg-slate-50"
            >
              <HelpCircle size={19} />
              Help & Support
            </button>
          </div>

          <div className="mt-16 rounded-2xl bg-indigo-600 p-5 text-white">
            <Sparkles size={23} />

            <h3 className="mt-3 font-semibold">
              AI Paper Generator
            </h3>

            <p className="mt-2 text-xs leading-5 text-indigo-100">
              Create smart question papers from your study material.
            </p>

            <button
              onClick={() => fileInput.current?.click()}
              className="mt-4 w-full rounded-lg bg-white py-2 text-sm font-semibold text-indigo-700"
            >
              Get Started
            </button>
          </div>
        </aside>

        {/* Main Content */}
        <main className="min-w-0 flex-1">

          {/* Header */}
          <header className="flex h-20 items-center justify-between border-b border-slate-200 bg-white px-5 md:px-8">
            <div className="flex items-center gap-3">
              <button
                className="lg:hidden"
                onClick={() => setMobileMenu(true)}
              >
                <Menu />
              </button>

              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  {active}
                </h2>

                <p className="hidden text-xs text-slate-500 sm:block">
                  Welcome back! Manage your exam papers here.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <button className="hidden rounded-xl border border-slate-200 p-2.5 text-slate-500 sm:block">
                <Search size={19} />
              </button>

              <button className="relative rounded-xl border border-slate-200 p-2.5 text-slate-500">
                <Bell size={19} />
                <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-red-500" />
              </button>

              <div className="flex items-center gap-2 border-l border-slate-200 pl-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-full bg-indigo-100 font-bold text-indigo-700">
                  N
                </div>

                <div className="hidden sm:block">
                  <p className="text-sm font-semibold">
                    Student User
                  </p>
                  <p className="text-xs text-slate-500">
                    Free Plan
                  </p>
                </div>

                <ChevronDown size={16} className="hidden sm:block" />
              </div>
            </div>
          </header>

          <div className="mx-auto max-w-7xl space-y-7 p-5 md:p-8">

            {/* Dashboard */}
            {active === "Dashboard" && (
              <>
                <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                  <div>
                    <h1 className="text-2xl font-bold text-slate-900">
                      Welcome to PaperGen AI 👋
                    </h1>

                    <p className="mt-2 text-sm text-slate-500">
                      Generate intelligent question papers in minutes.
                    </p>
                  </div>

                  <button
                    onClick={() => fileInput.current?.click()}
                    disabled={uploading || aiLoading}
                    className="flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-100 hover:bg-indigo-700 disabled:opacity-50"
                  >
                    <Plus size={19} />
                    Create New Paper
                  </button>
                </section>

                {/* Statistics */}
                <section className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
                  {[
                    {
                      title: "Total Documents",
                      value: pdfInfo ? "1" : "0",
                      icon: FileText,
                      color: "bg-blue-50 text-blue-600",
                    },
                    {
                      title: "Papers Generated",
                      value: generatedPaper ? "1" : "0",
                      icon: FileCheck,
                      color: "bg-purple-50 text-purple-600",
                    },
                    {
                      title: "Questions Created",
                      value: generatedPaper
                        ? String(generatedPaper.questions?.length || 0)
                        : "0",
                      icon: BookOpen,
                      color: "bg-emerald-50 text-emerald-600",
                    },
                    {
                      title: "Time Saved",
                      value: generatedPaper ? "1 hr" : "0 hrs",
                      icon: Clock,
                      color: "bg-orange-50 text-orange-600",
                    },
                  ].map((stat) => {
                    const Icon = stat.icon;

                    return (
                      <div
                        key={stat.title}
                        className="rounded-2xl border border-slate-200 bg-white p-5"
                      >
                        <div className="flex items-center justify-between">
                          <p className="text-sm text-slate-500">
                            {stat.title}
                          </p>

                          <div className={`rounded-xl p-3 ${stat.color}`}>
                            <Icon size={21} />
                          </div>
                        </div>

                        <h3 className="mt-4 text-3xl font-bold text-slate-900">
                          {stat.value}
                        </h3>

                        <p className="mt-1 text-xs text-slate-400">
                          Your activity overview
                        </p>
                      </div>
                    );
                  })}
                </section>

                {/* Upload Section */}
                <section className="grid grid-cols-1 gap-6 xl:grid-cols-3">
                  <div className="rounded-2xl border border-slate-200 bg-white p-6 xl:col-span-2">
                    <div className="flex items-center gap-3">
                      <div className="rounded-xl bg-indigo-50 p-3 text-indigo-600">
                        <Upload size={23} />
                      </div>

                      <div>
                        <h2 className="font-bold text-slate-900">
                          Upload Study Material
                        </h2>
                        <p className="text-xs text-slate-500">
                          Upload your PDF to get started with AI.
                        </p>
                      </div>
                    </div>

                    <button
                      onClick={() => fileInput.current?.click()}
                      disabled={uploading || aiLoading}
                      className="mt-6 flex w-full flex-col items-center justify-center rounded-2xl border-2 border-dashed border-indigo-200 bg-indigo-50/40 px-5 py-10 text-center transition hover:border-indigo-500 hover:bg-indigo-50 disabled:opacity-50"
                    >
                      <div className="rounded-full bg-white p-4 text-indigo-600 shadow-sm">
                        <Upload size={27} />
                      </div>

                      <p className="mt-4 font-semibold text-slate-800">
                        Click to upload your PDF
                      </p>

                      <p className="mt-2 text-xs text-slate-500">
                        Textbooks, syllabus, notes and study materials
                      </p>

                      <span className="mt-4 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white">
                        Browse Files
                      </span>
                    </button>

                    <p className="mt-4 text-center text-xs text-slate-400">
                      PDF files only • Maximum upload size 10 MB
                    </p>

                    {fileName && (
                      <div className="mt-4 flex items-center justify-between gap-3 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-700">
                        <span className="flex min-w-0 items-center gap-2">
                          <FileText size={18} className="shrink-0" />
                          <span className="truncate">{fileName}</span>
                        </span>
                        <span className="shrink-0">Selected</span>
                      </div>
                    )}
                  </div>

                  {/* Quick Actions */}
                  <div className="rounded-2xl border border-slate-200 bg-white p-6">
                    <h2 className="font-bold text-slate-900">
                      Quick Actions
                    </h2>

                    <p className="mt-1 text-xs text-slate-500">
                      Get started with your work
                    </p>

                    <div className="mt-6 space-y-3">
                      <button
                        onClick={() => fileInput.current?.click()}
                        className="flex w-full items-center gap-3 rounded-xl border border-slate-200 p-4 text-left hover:border-indigo-300 hover:bg-indigo-50"
                      >
                        <Upload className="text-indigo-600" size={21} />
                        <div>
                          <p className="text-sm font-semibold">
                            Upload Document
                          </p>
                          <p className="text-xs text-slate-400">
                            Add study material
                          </p>
                        </div>
                      </button>

                      <button
                        onClick={() => setActive("Question Papers")}
                        className="flex w-full items-center gap-3 rounded-xl border border-slate-200 p-4 text-left hover:border-indigo-300 hover:bg-indigo-50"
                      >
                        <BookOpen className="text-purple-600" size={21} />
                        <div>
                          <p className="text-sm font-semibold">
                            View Papers
                          </p>
                          <p className="text-xs text-slate-400">
                            Manage your papers
                          </p>
                        </div>
                      </button>

                      <button
                        onClick={() => setActive("Settings")}
                        className="flex w-full items-center gap-3 rounded-xl border border-slate-200 p-4 text-left hover:border-indigo-300 hover:bg-indigo-50"
                      >
                        <Settings className="text-emerald-600" size={21} />
                        <div>
                          <p className="text-sm font-semibold">
                            Settings
                          </p>
                          <p className="text-xs text-slate-400">
                            Manage preferences
                          </p>
                        </div>
                      </button>
                    </div>
                  </div>
                </section>
              </>
            )}

            {/* Shared File Input */}
            <input
              ref={fileInput}
              type="file"
              accept="application/pdf,.pdf"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];

                if (file) {
                  setActive("Dashboard");
                  handleFileUpload(file);
                }

                e.target.value = "";
              }}
            />

            {/* Upload Status */}
            {(uploadMessage || errorMessage) && (
              <div
                className={`rounded-xl border p-4 text-sm ${
                  errorMessage
                    ? "border-red-200 bg-red-50 text-red-700"
                    : "border-slate-200 bg-white text-slate-700"
                }`}
              >
                <div className="flex items-center gap-2">
                  {errorMessage ? (
                    <AlertCircle size={18} />
                  ) : uploading || aiLoading ? (
                    <Sparkles size={18} />
                  ) : (
                    <CheckCircle size={18} />
                  )}

                  <span>{errorMessage || uploadMessage}</span>
                </div>
              </div>
            )}

            {/* Upload Loading */}
            {(uploading || aiLoading) && (
              <div className="rounded-xl bg-indigo-50 p-5 text-indigo-700">
                <Sparkles className="mb-2" />

                <p className="font-semibold">
                  {aiLoading
                    ? "Gemini AI is analyzing your PDF..."
                    : "Uploading and extracting PDF..."}
                </p>

                <p className="text-sm">
                  Please wait while we process your document.
                </p>
              </div>
            )}

            {/* PDF Information */}
            {pdfInfo && (
              <section className="rounded-2xl border border-slate-200 bg-white p-6">
                <h2 className="font-bold text-slate-900">
                  PDF Information
                </h2>

                <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="rounded-xl bg-blue-50 p-4">
                    <p className="text-sm text-slate-500">
                      Total Pages
                    </p>

                    <h3 className="mt-2 text-2xl font-bold text-blue-700">
                      {pdfInfo.totalPages}
                    </h3>
                  </div>

                  <div className="rounded-xl bg-purple-50 p-4">
                    <p className="text-sm text-slate-500">
                      Extracted Characters
                    </p>

                    <h3 className="mt-2 text-2xl font-bold text-purple-700">
                      {pdfInfo.totalCharacters}
                    </h3>
                  </div>
                </div>
              </section>
            )}

            {/* AI Extracted Topics */}
            {extractedTopics && (
              <section className="rounded-2xl border border-slate-200 bg-white p-6">
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                  <div className="flex items-center gap-3">
                    <Sparkles className="text-indigo-600" size={24} />

                    <div>
                      <h2 className="font-bold text-slate-900">
                        AI Extracted Chapters & Topics
                      </h2>

                      <p className="text-sm text-slate-500">
                        Subject: {extractedTopics.subject || "Not identified"}
                      </p>
                    </div>
                  </div>

                  <span className="rounded-lg bg-indigo-50 px-3 py-2 text-sm font-semibold text-indigo-700">
                    {selectedTopics.length} Topics Selected
                  </span>
                </div>

                <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
                  <p className="text-sm font-semibold text-slate-700">
                    Select topics for your question paper
                  </p>

                  <div className="flex gap-2">
                    <button
                      onClick={() => toggleAllTopics(true)}
                      className="rounded-lg bg-indigo-600 px-3 py-2 text-xs font-semibold text-white"
                    >
                      Select All
                    </button>

                    <button
                      onClick={() => toggleAllTopics(false)}
                      className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600"
                    >
                      Deselect All
                    </button>
                  </div>
                </div>

                <div className="mt-5 space-y-5">
                  {extractedTopics.chapters.map(
                    (chapter: any, chapterIndex: number) => (
                      <div
                        key={chapterIndex}
                        className="rounded-xl border border-slate-200 p-4"
                      >
                        <h3 className="font-bold text-indigo-700">
                          Chapter {chapter.chapterNumber}: {chapter.chapterName}
                        </h3>

                        <div className="mt-4 space-y-3">
                          {(chapter.topics || []).map(
                            (topic: any, topicIndex: number) => {
                              const topicId = `${chapterIndex}-${topicIndex}`;

                              return (
                                <div
                                  key={topicId}
                                  className="rounded-lg bg-slate-50 p-3"
                                >
                                  <label className="flex cursor-pointer items-center gap-3">
                                    <input
                                      type="checkbox"
                                      checked={selectedTopics.includes(topicId)}
                                      onChange={(e) => {
                                        setSelectedTopics((previous) =>
                                          e.target.checked
                                            ? [...previous, topicId]
                                            : previous.filter(
                                                (id) => id !== topicId
                                              )
                                        );

                                        setConfigSaved(false);
                                        setGeneratedPaper(null);
                                      }}
                                      className="h-4 w-4 accent-indigo-600"
                                    />

                                    <span className="font-medium text-slate-700">
                                      {topic.name}
                                    </span>
                                  </label>

                                  {topic.subtopics?.length > 0 && (
                                    <p className="ml-7 mt-2 text-xs text-slate-500">
                                      Subtopics: {topic.subtopics.join(", ")}
                                    </p>
                                  )}

                                  {topic.keyConcepts?.length > 0 && (
                                    <p className="ml-7 mt-1 text-xs text-slate-500">
                                      Key Concepts: {topic.keyConcepts.join(", ")}
                                    </p>
                                  )}
                                </div>
                              );
                            }
                          )}
                        </div>
                      </div>
                    )
                  )}
                </div>

                <div className="mt-6 border-t border-slate-100 pt-5">
                  <button
                    disabled={selectedTopics.length === 0}
                    onClick={() => {
                      setConfigMessage("");
                      setConfigSaved(false);
                      setActive("Exam Configuration");
                    }}
                    className="w-full rounded-xl bg-indigo-600 px-5 py-3 font-semibold text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Continue to Exam Configuration ({selectedTopics.length} Topics)
                  </button>
                </div>
              </section>
            )}

            {/* Exam Configuration */}
            {active === "Exam Configuration" && (
              <section className="rounded-2xl border border-slate-200 bg-white p-6">
                <div className="mb-6 flex items-center gap-3">
                  <div className="rounded-xl bg-indigo-50 p-3 text-indigo-600">
                    <Settings size={23} />
                  </div>

                  <div>
                    <h2 className="text-xl font-bold text-slate-900">
                      Exam Configuration
                    </h2>

                    <p className="text-sm text-slate-500">
                      Customize your question paper settings.
                    </p>
                  </div>
                </div>

                {!extractedTopics ? (
                  <div className="rounded-xl bg-amber-50 p-4 text-sm text-amber-700">
                    Please upload a PDF and extract topics first.
                  </div>
                ) : (
                  <>
                    <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                      <div>
                        <label className="mb-2 block text-sm font-semibold">
                          Exam Name
                        </label>

                        <input
                          value={examName}
                          onChange={(e) => {
                            setExamName(e.target.value);
                            setConfigSaved(false);
                          }}
                          className="w-full rounded-xl border border-slate-200 p-3 outline-none focus:border-indigo-500"
                          placeholder="Enter exam name"
                        />
                      </div>

                      <div>
                        <label className="mb-2 block text-sm font-semibold">
                          Subject
                        </label>

                        <input
                          value={examSubject}
                          onChange={(e) => {
                            setExamSubject(e.target.value);
                            setConfigSaved(false);
                          }}
                          className="w-full rounded-xl border border-slate-200 p-3 outline-none focus:border-indigo-500"
                          placeholder="Enter subject"
                        />
                      </div>

                      <div>
                        <label className="mb-2 block text-sm font-semibold">
                          Total Marks
                        </label>

                        <input
                          type="number"
                          min="1"
                          value={totalMarks}
                          onChange={(e) => {
                            setTotalMarks(Number(e.target.value));
                            setConfigSaved(false);
                          }}
                          className="w-full rounded-xl border border-slate-200 p-3 outline-none focus:border-indigo-500"
                        />
                      </div>

                      <div>
                        <label className="mb-2 block text-sm font-semibold">
                          Duration (Hours)
                        </label>

                        <input
                          type="number"
                          min="1"
                          value={duration}
                          onChange={(e) => {
                            setDuration(Number(e.target.value));
                            setConfigSaved(false);
                          }}
                          className="w-full rounded-xl border border-slate-200 p-3 outline-none focus:border-indigo-500"
                        />
                      </div>

                      <div>
                        <label className="mb-2 block text-sm font-semibold">
                          Number of Questions
                        </label>

                        <input
                          type="number"
                          min="1"
                          max="100"
                          value={questionCount}
                          onChange={(e) => {
                            setQuestionCount(Number(e.target.value));
                            setConfigSaved(false);
                          }}
                          className="w-full rounded-xl border border-slate-200 p-3 outline-none focus:border-indigo-500"
                        />
                      </div>

                      <div>
                        <label className="mb-2 block text-sm font-semibold">
                          Difficulty Level
                        </label>

                        <select
                          value={difficulty}
                          onChange={(e) => {
                            setDifficulty(e.target.value);
                            setConfigSaved(false);
                          }}
                          className="w-full rounded-xl border border-slate-200 bg-white p-3 outline-none focus:border-indigo-500"
                        >
                          <option value="Easy">Easy</option>
                          <option value="Medium">Medium</option>
                          <option value="Hard">Hard</option>
                          <option value="Mixed">Mixed</option>
                        </select>
                      </div>
                    </div>

                    {/* Question Types */}
                    <div className="mt-6">
                      <h3 className="mb-3 text-sm font-semibold text-slate-800">
                        Question Types
                      </h3>

                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        {[
                          "MCQ",
                          "Short Answer",
                          "Long Answer",
                          "True / False",
                        ].map((type) => (
                          <label
                            key={type}
                            className="flex cursor-pointer items-center gap-3 rounded-xl border border-slate-200 p-4 hover:bg-indigo-50"
                          >
                            <input
                              type="checkbox"
                              checked={questionTypes.includes(type)}
                              onChange={() => toggleQuestionType(type)}
                              className="h-4 w-4 accent-indigo-600"
                            />

                            <span className="text-sm font-medium">
                              {type}
                            </span>
                          </label>
                        ))}
                      </div>
                    </div>

                    {/* Selected Topics Summary */}
                    <div className="mt-6 rounded-xl bg-indigo-50 p-4">
                      <h3 className="font-semibold text-indigo-900">
                        Selected Topics
                      </h3>

                      <p className="mt-1 text-sm text-indigo-700">
                        {selectedTopics.length} topics selected for this question paper.
                      </p>

                      <ul className="mt-3 list-inside list-disc space-y-1 text-sm text-indigo-800">
                        {getSelectedTopicNames().map(
                          (topic: string, index: number) => (
                            <li key={index}>{topic}</li>
                          )
                        )}
                      </ul>
                    </div>

                    {/* Configuration Message */}
                    {configMessage && (
                      <div
                        className={`mt-4 flex items-center gap-2 rounded-xl p-3 text-sm ${
                          configSaved
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-red-50 text-red-700"
                        }`}
                      >
                        {configSaved ? (
                          <CheckCircle size={18} />
                        ) : (
                          <AlertCircle size={18} />
                        )}

                        {configMessage}
                      </div>
                    )}

                    {/* Generation Message */}
                    {generationMessage && (
                      <div className="mt-4 flex items-center gap-2 rounded-xl bg-indigo-50 p-3 text-sm text-indigo-700">
                        {generatingPaper ? (
                          <Sparkles size={18} />
                        ) : (
                          <AlertCircle size={18} />
                        )}
                        {generationMessage}
                      </div>
                    )}

                    {/* Buttons */}
                    <div className="mt-6 flex flex-col gap-3 sm:flex-row">
                      <button
                        onClick={() => setActive("Dashboard")}
                        className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 px-5 py-3 font-semibold text-slate-600 hover:bg-slate-50"
                      >
                        <ArrowLeft size={18} />
                        Back to Dashboard
                      </button>

                      <button
                        onClick={saveExamConfiguration}
                        className="flex-1 rounded-xl bg-indigo-600 px-5 py-3 font-semibold text-white hover:bg-indigo-700"
                      >
                        Save Exam Configuration
                      </button>

                      {configSaved && (
                        <button
                          onClick={generateQuestionPaper}
                          disabled={generatingPaper}
                          className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 font-semibold text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          <Sparkles size={18} />
                          {generatingPaper
                            ? "Generating..."
                            : "Generate Question Paper"}
                        </button>
                      )}
                    </div>
                  </>
                )}
              </section>
            )}

            {/* Generated Paper Preview */}
            {active === "Generated Paper" && (
              <section className="space-y-6">
                {!generatedPaper ? (
                  <div className="rounded-2xl bg-white p-8 text-center">
                    <p className="text-slate-600">
                      No question paper generated yet.
                    </p>

                    <button
                      onClick={() => setActive("Exam Configuration")}
                      className="mt-4 rounded-xl bg-indigo-600 px-5 py-3 text-white"
                    >
                      Back to Configuration
                    </button>
                  </div>
                ) : (
                  <>
                    {/* Paper Header */}
                    <div className="rounded-2xl border border-slate-200 bg-white p-6">
                      <div className="flex flex-col justify-between gap-4 sm:flex-row">
                        <div>
                          <h2 className="text-2xl font-bold text-slate-900">
                            {generatedPaper.examName}
                          </h2>

                          <p className="mt-2 text-slate-500">
                            Subject: {generatedPaper.subject}
                          </p>
                        </div>

                        <div className="rounded-xl bg-emerald-50 px-4 py-3 text-emerald-700">
                          <CheckCircle size={20} />

                          <p className="mt-1 text-sm font-semibold">
                            Paper Generated
                          </p>
                        </div>
                      </div>

                      <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
                        {[
                          ["Total Marks", generatedPaper.totalMarks],
                          ["Questions", generatedPaper.questions.length],
                          ["Duration", generatedPaper.duration],
                          ["Difficulty", generatedPaper.difficulty],
                        ].map(([label, value]) => (
                          <div
                            key={String(label)}
                            className="rounded-xl bg-slate-50 p-4"
                          >
                            <p className="text-xs text-slate-500">
                              {label}
                            </p>

                            <p className="mt-2 font-bold text-slate-900">
                              {value}
                            </p>
                          </div>
                        ))}
                      </div>

                      {generatedPaper.instructions?.length > 0 && (
                        <div className="mt-6 rounded-xl bg-indigo-50 p-4">
                          <h3 className="font-bold text-indigo-900">
                            Instructions
                          </h3>

                          <ul className="mt-2 list-inside list-disc text-sm text-indigo-800">
                            {generatedPaper.instructions.map(
                              (instruction: string, index: number) => (
                                <li key={index}>{instruction}</li>
                              )
                            )}
                          </ul>
                        </div>
                      )}
                    </div>

                    {/* Questions */}
                    <div className="rounded-2xl border border-slate-200 bg-white p-6">
                      <h2 className="mb-5 text-xl font-bold text-slate-900">
                        Generated Questions
                      </h2>

                      <div className="space-y-5">
                        {generatedPaper.questions.map(
                          (question: any, index: number) => (
                            <div
                              key={question.questionNumber || index}
                              className="rounded-xl border border-slate-200 p-5"
                            >
                              <div className="flex flex-wrap justify-between gap-2">
                                <span className="font-bold text-indigo-700">
                                  Question {question.questionNumber || index + 1}
                                </span>

                                <span className="text-sm text-slate-500">
                                  {question.type} | {question.marks} Marks
                                </span>
                              </div>

                              <p className="mt-3 font-medium text-slate-800">
                                {question.question}
                              </p>

                              {question.topic && (
                                <p className="mt-2 text-xs text-slate-500">
                                  Topic: {question.topic}
                                </p>
                              )}

                              {question.options?.length > 0 && (
                                <div className="mt-3 grid gap-2 sm:grid-cols-2">
                                  {question.options.map(
                                    (option: string, optionIndex: number) => (
                                      <p
                                        key={optionIndex}
                                        className="rounded-lg bg-slate-50 p-3 text-sm text-slate-700"
                                      >
                                        {String.fromCharCode(65 + optionIndex)}. {option}
                                      </p>
                                    )
                                  )}
                                </div>
                              )}
                            </div>
                          )
                        )}
                      </div>
                    </div>

                    {/* Answer Key */}
                    <div className="rounded-2xl border border-slate-200 bg-white p-6">
                      <h2 className="mb-4 text-xl font-bold text-slate-900">
                        Answer Key & Model Answers
                      </h2>

                      <div className="space-y-4">
                        {generatedPaper.questions.map(
                          (question: any, index: number) => (
                            <div
                              key={index}
                              className="border-b border-slate-100 pb-4"
                            >
                              <p className="font-semibold text-slate-800">
                                Q{question.questionNumber || index + 1}. Answer
                              </p>

                              <p className="mt-2 text-sm text-emerald-700">
                                {question.correctAnswer ||
                                  question.modelAnswer ||
                                  "Not provided"}
                              </p>
                            </div>
                          )
                        )}
                      </div>
                    </div>

                    {/* Navigation */}
                    <div className="flex flex-col gap-3 sm:flex-row">
                      <button
                        onClick={() => setActive("Exam Configuration")}
                        className="rounded-xl border border-slate-200 px-5 py-3 font-semibold text-slate-700 hover:bg-slate-50"
                      >
                        <ArrowLeft size={17} className="mr-2 inline" />
                        Back to Configuration
                      </button>

                      <button
                        onClick={() => window.print()}
                        className="rounded-xl bg-indigo-600 px-5 py-3 font-semibold text-white hover:bg-indigo-700"
                      >
                        Print Question Paper
                      </button>
                    </div>
                  </>
                )}
              </section>
            )}

            {/* Other Sidebar Pages */}
            {[
              "My Documents",
              "Question Papers",
              "Question Bank",
              "Settings",
              "Help & Support",
            ].includes(active) && (
              <section className="rounded-2xl border border-slate-200 bg-white p-8 text-center">
                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-indigo-50 text-indigo-600">
                  <FileText size={30} />
                </div>

                <h2 className="mt-4 text-xl font-bold text-slate-900">
                  {active}
                </h2>

                <p className="mt-2 text-sm text-slate-500">
                  This section will be available in a future development step.
                </p>

                <button
                  onClick={() => setActive("Dashboard")}
                  className="mt-5 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white"
                >
                  Back to Dashboard
                </button>
              </section>
            )}

            {/* Recent Papers */}
            {active === "Dashboard" && (
              <section className="rounded-2xl border border-slate-200 bg-white p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="font-bold text-slate-900">
                      Recent Question Papers
                    </h2>

                    <p className="mt-1 text-xs text-slate-500">
                      Your recently created papers
                    </p>
                  </div>

                  <button
                    onClick={() => setActive("Question Papers")}
                    className="text-sm font-semibold text-indigo-600"
                  >
                    View All
                  </button>
                </div>

                {generatedPaper ? (
                  <div className="mt-5 flex flex-col justify-between gap-3 rounded-xl border border-slate-200 p-4 sm:flex-row sm:items-center">
                    <div>
                      <p className="font-semibold text-slate-800">
                        {generatedPaper.examName}
                      </p>

                      <p className="mt-1 text-xs text-slate-500">
                        {generatedPaper.subject} • {generatedPaper.totalMarks} Marks
                      </p>
                    </div>

                    <button
                      onClick={() => setActive("Generated Paper")}
                      className="rounded-lg bg-indigo-50 px-4 py-2 text-sm font-semibold text-indigo-700"
                    >
                      View Paper
                    </button>
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center py-12 text-center">
                    <div className="rounded-full bg-slate-100 p-5 text-slate-400">
                      <FileText size={30} />
                    </div>

                    <h3 className="mt-4 font-semibold text-slate-700">
                      No papers generated yet
                    </h3>

                    <p className="mt-2 text-sm text-slate-400">
                      Upload your study material and create your first paper.
                    </p>

                    <button
                      onClick={() => fileInput.current?.click()}
                      className="mt-4 flex items-center gap-2 rounded-lg bg-indigo-50 px-4 py-2 text-sm font-semibold text-indigo-700"
                    >
                      <Plus size={17} />
                      Create First Paper
                    </button>
                  </div>
                )}
              </section>
            )}

            <footer className="pb-4 text-center text-xs text-slate-400">
              © 2026 PaperGen AI. Smart Question Paper Generator.
            </footer>
          </div>
        </main>
      </div>
    </div>
  );
}

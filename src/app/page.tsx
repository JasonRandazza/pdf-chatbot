"use client";

import { useCallback, useState, useRef, useEffect } from "react";
import { useDropzone } from "react-dropzone";
import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport } from "ai";
import { 
  Loader2, 
  Upload, 
  User, 
  Bot, 
  Send, 
  FileText, 
  Sparkles,
  ChevronRight,
  MessageSquare,
  Github as GithubIcon,
  Mail
} from "lucide-react";

export default function Home() {
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const scrollRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to bottom on new messages
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, []);

  const onDrop = useCallback(async (acceptedFiles: File[]) => {
    const file = acceptedFiles[0];
    if (!file || file.type !== "application/pdf") {
      return;
    }

    setIsUploading(true);
    setUploadProgress(10);
    
    try {
      const formData = new FormData();
      formData.set("file", file);

      setUploadProgress(30);
      const response = await fetch("/api/addData", {
        method: "POST",
        body: formData,
      });

      setUploadProgress(80);
      const body = await response.json();

      if (body.success) {
        setUploadProgress(100);
        setTimeout(() => {
          setIsUploading(false);
          setUploadProgress(0);
        }, 500);
      } else {
        throw new Error(body.error);
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "An unknown error occurred";
      console.error("Upload error:", error);
      alert("Error: " + errorMessage);
      setIsUploading(false);
      setUploadProgress(0);
    }
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    multiple: false,
    accept: { "application/pdf": [".pdf"] },
  });

  const [chatInput, setChatInput] = useState("");
  const { messages, sendMessage, status } = useChat({
    transport: new DefaultChatTransport({ api: "/api/chat" }),
    onFinish: () => {
      if (scrollRef.current) {
        scrollRef.current.scrollTo({
          top: scrollRef.current.scrollHeight,
          behavior: "smooth",
        });
      }
    }
  });

  const isLoading = status === "streaming" || status === "submitted";

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setChatInput(e.target.value);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim() || isLoading) return;
    
    const currentInput = chatInput;
    setChatInput(""); // Clear early for better UX
    
    if (currentInput.trim()) {
      try {
        await sendMessage({ text: currentInput });
      } catch (error) {
        console.error("Failed to send message:", error);
        setChatInput(currentInput); // Restore on error
      }
    }
  };

  return (
    <main className="flex min-h-screen flex-col bg-[#0a0a0c] text-slate-200">
      {/* Background Orbs */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] rounded-full bg-blue-600/10 blur-[120px]" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] rounded-full bg-indigo-600/10 blur-[120px]" />
      </div>

      <div className="relative z-10 flex flex-col items-center w-full max-w-5xl mx-auto px-4 py-8 md:py-12 flex-1 gap-8">
        {/* Header */}
        <header className="w-full flex justify-between items-center mb-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 shadow-lg shadow-blue-500/20">
              <FileText className="text-white h-6 w-6" />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight text-white flex items-center gap-2">
                DocAI <span className="text-[10px] font-mono bg-white/10 px-1.5 py-0.5 rounded text-blue-400">v2.0</span>
              </h1>
              <p className="text-xs text-slate-500 font-medium">Conversational Vector Intelligence</p>
            </div>
          </div>
          <div className="hidden sm:flex items-center gap-4">
            <a href="#" className="text-slate-400 hover:text-white transition-colors">
              <GithubIcon className="h-5 w-5" />
            </a>
          </div>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 w-full flex-1 min-h-0">
          {/* Left Sidebar: Upload & Info */}
          <aside className="lg:col-span-4 flex flex-col gap-6">
            <div className="p-6 rounded-3xl bg-slate-900/40 border border-white/5 backdrop-blur-xl shadow-2xl">
              <h2 className="text-sm font-semibold text-slate-400 mb-4 uppercase tracking-wider">Document Source</h2>
              
              <div
                {...getRootProps()}
                className={`relative group border-2 border-dashed rounded-2xl p-8 text-center transition-all cursor-pointer ${
                  isDragActive 
                    ? "border-blue-500 bg-blue-500/10 scale-[1.02]" 
                    : "border-slate-800 hover:border-slate-700 bg-slate-950/50"
                }`}
              >
                <input {...getInputProps()} />
                {isUploading ? (
                  <div className="flex flex-col items-center gap-4">
                    <div className="relative h-16 w-16">
                      <Loader2 className="h-16 w-16 animate-spin text-blue-500" />
                      <div className="absolute inset-0 flex items-center justify-center text-[10px] font-bold">
                        {uploadProgress}%
                      </div>
                    </div>
                    <div className="space-y-1">
                      <p className="text-sm font-semibold text-blue-400">Processing...</p>
                      <p className="text-[10px] text-slate-500">Splitting & Indexing</p>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col items-center gap-4 group">
                    <div className="p-4 rounded-2xl bg-slate-900 border border-white/5 transition-transform group-hover:scale-110 group-hover:border-blue-500/30">
                      <Upload className={`h-6 w-6 ${isDragActive ? "text-blue-400" : "text-slate-500"}`} />
                    </div>
                    <div className="space-y-1">
                      <p className="text-sm font-semibold text-slate-300">
                        {isDragActive ? "Drop PDF now" : "Drop your PDF"}
                      </p>
                      <p className="text-[10px] text-slate-500">Maximum size: 10MB</p>
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="p-6 rounded-3xl bg-gradient-to-br from-blue-600/20 to-indigo-600/20 border border-blue-500/20 backdrop-blur-xl hidden lg:block">
              <div className="flex items-center gap-2 mb-3">
                <Sparkles className="h-4 w-4 text-blue-400" />
                <h3 className="text-sm font-bold text-white uppercase tracking-tight">Capabilities</h3>
              </div>
              <ul className="space-y-3 text-xs text-slate-300 font-medium">
                <li className="flex items-start gap-2">
                  <ChevronRight className="h-3 w-3 mt-0.5 text-blue-500" />
                  <span>Semantic document retrieval</span>
                </li>
                <li className="flex items-start gap-2">
                  <ChevronRight className="h-3 w-3 mt-0.5 text-blue-500" />
                  <span>Conversational context memory</span>
                </li>
                <li className="flex items-start gap-2">
                  <ChevronRight className="h-3 w-3 mt-0.5 text-blue-500" />
                  <span>Source-based grounding</span>
                </li>
              </ul>
            </div>
          </aside>

          {/* Right Section: Chat Interface */}
          <section className="lg:col-span-8 flex flex-col bg-slate-900/40 border border-white/5 rounded-3xl overflow-hidden shadow-2xl backdrop-blur-xl h-[600px] lg:h-[700px]">
            {/* Messages Area */}
            <div 
              ref={scrollRef}
              className="flex-1 overflow-y-auto p-6 md:p-8 space-y-6 scrollbar-thin scrollbar-thumb-slate-800 scrollbar-track-transparent"
            >
              {messages.length === 0 && (
                <div className="h-full flex flex-col items-center justify-center text-center opacity-40 py-12">
                  <div className="p-6 rounded-full bg-slate-950 border border-white/5 mb-6 animate-pulse">
                    <MessageSquare size={40} className="text-slate-500" />
                  </div>
                  <h3 className="text-lg font-bold text-white mb-2">No active session</h3>
                  <p className="max-w-[240px] text-sm font-medium">
                    Upload a document and start asking questions to begin the analysis.
                  </p>
                </div>
              )}

              {messages.map((m) => (
                <div
                  key={m.id}
                  className={`flex gap-4 animate-in fade-in slide-in-from-bottom-2 duration-300 ${m.role === "user" ? "flex-row-reverse" : "flex-row"}`}
                >
                  <div className={`flex-shrink-0 h-9 w-9 rounded-xl flex items-center justify-center shadow-lg transition-transform hover:scale-110 ${
                    m.role === "user" 
                      ? "bg-gradient-to-br from-blue-500 to-indigo-600 ring-2 ring-white/10" 
                      : "bg-slate-800 ring-2 ring-white/5"
                  }`}>
                    {m.role === "user" ? <User size={18} className="text-white" /> : <Bot size={18} className="text-white" />}
                  </div>
                  <div className={`group relative max-w-[85%] px-5 py-3.5 rounded-2xl shadow-xl transition-all ${
                    m.role === "user" 
                      ? "bg-blue-600/90 text-white rounded-tr-none" 
                      : "bg-slate-800/80 text-slate-100 rounded-tl-none border border-white/5 backdrop-blur-md"
                  }`}>
                    <div className="text-sm leading-relaxed whitespace-pre-wrap">
                      {m.parts.map((part, i) => {
                        if (part.type === "text") {
                          return <span key={i}>{part.text}</span>;
                        }
                        return null;
                      })}
                    </div>
                  </div>
                </div>
              ))}

              {isLoading && messages[messages.length - 1]?.role !== "assistant" && (
                <div className="flex gap-4 animate-pulse">
                  <div className="flex-shrink-0 h-9 w-9 rounded-xl bg-slate-800" />
                  <div className="bg-slate-800/80 border border-white/5 px-6 py-4 rounded-2xl rounded-tl-none flex items-center gap-2">
                    <div className="h-1.5 w-1.5 bg-blue-500 rounded-full animate-bounce [animation-delay:-0.3s]" />
                    <div className="h-1.5 w-1.5 bg-blue-500 rounded-full animate-bounce [animation-delay:-0.15s]" />
                    <div className="h-1.5 w-1.5 bg-blue-500 rounded-full animate-bounce" />
                  </div>
                </div>
              )}
            </div>

            {/* Input Bar */}
            <div className="p-6 bg-slate-950/40 border-t border-white/5 backdrop-blur-md">
              <form 
                onSubmit={handleSubmit}
                className="flex items-center gap-3"
              >
                <input
                  className="flex-1 bg-slate-900/50 border border-slate-700/50 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition-all placeholder:text-slate-600"
                  value={chatInput}
                  placeholder="Ask a question about your documents..."
                  onChange={handleInputChange}
                  disabled={isLoading}
                />
                <button
                  disabled={isLoading || !chatInput.trim()}
                  type="submit"
                  className="bg-blue-600 hover:bg-blue-500 disabled:bg-slate-900 disabled:text-slate-700 text-white p-3 rounded-xl transition-all shadow-lg active:scale-95"
                >
                  <Send size={20} className={isLoading ? "animate-pulse" : ""} />
                </button>
              </form>
              <p className="text-[10px] text-center mt-4 text-slate-600 font-medium">
                AI can make mistakes. Consider checking important information.
              </p>
            </div>
          </section>
        </div>
      </div>
    </main>
  );
}

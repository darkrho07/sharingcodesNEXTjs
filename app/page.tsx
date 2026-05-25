"use client";

import React, { useState, useEffect, useMemo } from "react";
import { 
  Search, 
  Plus, 
  Copy, 
  Check, 
  Code2, 
  User, 
  Calendar, 
  X, 
  Trash2, 
  FileCode, 
  CornerDownRight, 
  Info, 
  ExternalLink,
  BookOpen,
  ArrowRight
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

interface IPost {
  _id?: string;
  id?: string;
  title: string;
  author: string;
  language: string;
  code: string;
  description: string;
  createdAt: string;
}

// Map languages to aesthetic tag styling colors & common file extensions
const LANGUAGE_META: Record<string, { bg: string; text: string; ext: string }> = {
  Python: { bg: "rgba(192, 193, 255, 0.1)", text: "#c0c1ff", ext: "py" },
  Java: { bg: "rgba(137, 206, 255, 0.1)", text: "#89ceff", ext: "java" },
  C: { bg: "rgba(221, 183, 255, 0.1)", text: "#ddb7ff", ext: "c" },
  "C++": { bg: "rgba(221, 183, 255, 0.1)", text: "#ddb7ff", ext: "cpp" },
  JavaScript: { bg: "rgba(253, 230, 138, 0.1)", text: "#fde047", ext: "js" },
  HTML: { bg: "rgba(244, 63, 94, 0.1)", text: "#f43f5e", ext: "html" },
  CSS: { bg: "rgba(56, 189, 248, 0.1)", text: "#38bdf8", ext: "css" },
  SQL: { bg: "rgba(52, 211, 153, 0.1)", text: "#34d399", ext: "sql" },
  Other: { bg: "rgba(156, 163, 175, 0.1)", text: "#9ca3af", ext: "txt" }
};

const LANGUAGES = ["Python", "Java", "C", "C++", "JavaScript", "HTML", "CSS", "SQL", "Other"];

export default function ComputerPracticalCodesApp() {
  // Page States
  const [posts, setPosts] = useState<IPost[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorState, setErrorState] = useState<string | null>(null);
  const [isMongoFallback, setIsMongoFallback] = useState<boolean>(false);

  // Filters & Search
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [selectedLanguage, setSelectedLanguage] = useState<string>("All");

  // Selection for Detail Modal
  const [selectedPost, setSelectedPost] = useState<IPost | null>(null);

  // New Post Modal State
  const [isNewPostOpen, setIsNewPostOpen] = useState<boolean>(false);
  const [newTitle, setNewTitle] = useState<string>("");
  const [newAuthor, setNewAuthor] = useState<string>("");
  const [newLanguage, setNewLanguage] = useState<string>("Python");
  const [newCode, setNewCode] = useState<string>("");
  const [newDescription, setNewDescription] = useState<string>("");
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  // Toast status
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [toastType, setToastType] = useState<"success" | "error" | "info">("success");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Helper to show dynamic notification toasts
  const showToast = React.useCallback((message: string, type: "success" | "error" | "info" = "success") => {
    setToastType(type);
    setToastMessage(message);
    setTimeout(() => {
      setToastMessage(null);
    }, 4000);
  }, []);

  // Local storage for author name utility memory
  useEffect(() => {
    if (typeof window !== "undefined") {
      const savedAuthor = localStorage.getItem("preferred_author_name");
      if (savedAuthor) {
        setTimeout(() => {
          setNewAuthor(savedAuthor);
        }, 0);
      }
    }
  }, []);

  // Fetch all snippets on load
  const fetchPosts = React.useCallback(async () => {
    setIsLoading(true);
    setErrorState(null);
    try {
      const res = await fetch("/api/posts");
      const result = await res.json();
      if (result.success) {
        setPosts(result.data || []);
        setIsMongoFallback(!!result.isMongoFallback);
      } else {
        throw new Error(result.error || "Unknown server response");
      }
    } catch (err: any) {
      console.error(err);
      setErrorState(err.message || "Failed to establish a network handshake with the storage service.");
      showToast("Could not load latest codes, running offline index", "error");
    } finally {
      setIsLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    // Offset trigger to prevent synchronous effect path warning state
    const timer = setTimeout(() => {
      fetchPosts();
    }, 0);
    return () => clearTimeout(timer);
  }, [fetchPosts]);

  // Copy code utility
  const handleCopyCode = (e: React.MouseEvent, code: string, id: string) => {
    e.stopPropagation();
    navigator.clipboard.writeText(code);
    setCopiedId(id);
    showToast("Code copied to clipboard!", "success");
    setTimeout(() => {
      setCopiedId(null);
    }, 2000);
  };

  // Create new post action
  const handleSubmitNewPost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newAuthor.trim() || !newCode.trim()) {
      showToast("Please fill in all required fields", "error");
      return;
    }

    setIsSubmitting(true);
    try {
      // Remember preferred author name to save typing next time
      localStorage.setItem("preferred_author_name", newAuthor.trim());

      const res = await fetch("/api/posts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: newTitle.trim(),
          author: newAuthor.trim(),
          language: newLanguage,
          code: newCode,
          description: newDescription.trim()
        })
      });

      const responseData = await res.json();

      if (responseData.success) {
        showToast("Practical code published successfully!", "success");
        // Clear forms (excluding author for convenience)
        setNewTitle("");
        setNewCode("");
        setNewDescription("");
        setIsNewPostOpen(false);
        // Soft reload lists
        fetchPosts();
      } else {
        throw new Error(responseData.error || "Failed submission");
      }
    } catch (err: any) {
      showToast(err.message || "Something went wrong saving your post.", "error");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Delete post action
  const handleDeletePost = async (id: string) => {
    if (!confirm("Are you sure you want to delete this practical post?")) return;
    
    try {
      const res = await fetch(`/api/posts/${id}`, {
        method: "DELETE"
      });
      const responseData = await res.json();
      if (responseData.success) {
        showToast("Snippet removed successfully", "info");
        setSelectedPost(null);
        fetchPosts();
      } else {
        throw new Error(responseData.error || "Error during deletion");
      }
    } catch (err: any) {
      showToast(err.message || "Failed to delete post", "error");
    }
  };

  // Instant filtering and searching computed client-side
  const filteredPosts = useMemo(() => {
    return posts.filter((post) => {
      const matchesSearch = 
        post.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        post.author.toLowerCase().includes(searchQuery.toLowerCase()) ||
        post.description.toLowerCase().includes(searchQuery.toLowerCase());
      
      const matchesLang = selectedLanguage === "All" || post.language === selectedLanguage;
      
      return matchesSearch && matchesLang;
    });
  }, [posts, searchQuery, selectedLanguage]);

  // Highlight elements logic safely (No dangerous inline scripts, properly escapes markdown elements)
  const processHighlightedCode = (code: string, language: string) => {
    if (!code) return "";
    let clean = code
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");

    const langName = language.toLowerCase();

    // Single-pass regex to match:
    // Group 1: Comments (// text, /* block */, # text)
    // Group 2: Strings ("" or '')
    // Group 3: Keywords
    // Group 4: Builtin/Types
    const highlightRegex = /(\/\/.*|\/\*[\s\S]*?\*\/|#.*)|("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')|\b(def|class|if|else|elif|while|for|in|return|import|from|as|try|except|and|or|not|None|True|False|public|private|protected|static|void|int|double|float|char|boolean|String|package|new|include|struct|std|cout|cin|printf|scanf|const|let|var|function)\b|\b(print|len|range|str|list|dict|set|JFrame|JButton|Integer|Double|vector|map|console|log)\b/g;

    clean = clean.replace(highlightRegex, (match, comment, str, keyword, builtin) => {
      if (comment) {
        return `<span class="text-slate-500 italic">${comment}</span>`;
      }
      if (str) {
        return `<span class="text-emerald-400">${str}</span>`;
      }
      if (keyword) {
        return `<span class="text-[#ddb7ff] font-medium">${keyword}</span>`;
      }
      if (builtin) {
        return `<span class="text-[#89ceff]">${builtin}</span>`;
      }
      return match;
    });

    if (["c", "c++", "cpp"].includes(langName)) {
      clean = clean.replace(/(&lt;\w+&gt;)/g, '<span class="text-[#c0c1ff]">$1</span>');
    }

    return <code className="font-mono text-xs md:text-sm text-balance" dangerouslySetInnerHTML={{ __html: clean }} />;
  };

  return (
    <div className="flex flex-col h-screen w-full bg-[#0f172a] text-slate-200 font-sans overflow-hidden border-8 border-[#1e293b] selection:bg-blue-500/30">
      
      {/* Sleek Top Navigation Bar */}
      <nav id="navbar" className="h-16 px-6 flex items-center justify-between bg-slate-900/50 backdrop-blur-md border-b border-white/10 shrink-0 z-40">
        <div className="flex items-center gap-3 cursor-pointer select-none" onClick={() => { setSelectedLanguage("All"); setSearchQuery(""); }}>
          <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-purple-600 rounded-lg flex items-center justify-center">
            <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4" />
            </svg>
          </div>
          <span className="text-lg font-bold bg-clip-text text-transparent bg-gradient-to-r from-blue-400 to-purple-400">
            Computer Practical Codes
          </span>
        </div>
        
        {/* Navigation Middle - Search Input Box */}
        <div className="flex-1 max-w-md mx-8 hidden md:block">
          <div className="relative">
            <input 
              type="text" 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search snippets (e.g. Bubble Sort, Linked List)..." 
              className="w-full bg-slate-800/50 border border-white/10 rounded-full py-2 px-4 pl-10 pr-8 text-sm text-slate-200 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-transparent transition-all"
            />
            <svg className="w-4 h-4 absolute left-3.5 top-3 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            {searchQuery && (
              <button onClick={() => setSearchQuery("")} className="absolute right-3.5 top-2 text-slate-400 hover:text-white transition-colors">
                <X size={16} />
              </button>
            )}
          </div>
        </div>

        {/* Action Hub */}
        <div className="flex items-center gap-4">
          <button 
            id="new-post-btn"
            onClick={() => setIsNewPostOpen(true)}
            className="flex items-center gap-2 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-500 hover:to-purple-500 text-white px-4 py-2 rounded-lg text-sm font-semibold transition-all active:scale-95"
          >
            <Plus size={16} />
            <span>New Post</span>
          </button>
          <div className="w-8 h-8 rounded-full bg-slate-700 border border-white/20 flex items-center justify-center text-slate-300 font-semibold text-xs select-none" title={newAuthor || "Student Profile"}>
            {newAuthor ? newAuthor.charAt(0).toUpperCase() : "S"}
          </div>
        </div>
      </nav>

      {/* Main Core Layout Grid (Sidebar + Main Content Viewport) */}
      <div className="flex flex-1 overflow-hidden">
        
        {/* Left Sidebar Frame Panel */}
        <aside className="w-64 bg-slate-900/30 border-r border-white/5 p-6 flex flex-col gap-6 shrink-0 hidden md:flex">
          <div className="flex flex-col flex-1 overflow-y-auto no-scrollbar">
            <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-4">Languages</h3>
            <div className="space-y-1">
              <button 
                onClick={() => setSelectedLanguage("All")}
                className={`w-full text-left px-3 py-2 rounded-md text-sm font-medium border transition-all flex items-center justify-between ${
                  selectedLanguage === "All"
                    ? "bg-blue-500/10 text-blue-400 border-blue-500/20" 
                    : "bg-transparent text-slate-400 border-transparent hover:bg-white/5"
                }`}
              >
                <span>All Languages</span>
                <span className="text-xs opacity-60">({posts.length})</span>
              </button>
              {LANGUAGES.map((lang) => {
                const langCount = posts.filter(p => p.language === lang).length;
                return (
                  <button 
                    key={lang}
                    onClick={() => setSelectedLanguage(lang)}
                    className={`w-full text-left px-3 py-2 rounded-md text-sm font-medium border transition-colors flex items-center justify-between ${
                      selectedLanguage === lang
                        ? "bg-blue-500/10 text-blue-400 border-blue-500/20" 
                        : "bg-transparent text-slate-400 border-transparent hover:bg-white/5"
                    }`}
                  >
                    <span>{lang}</span>
                    <span className="text-xs opacity-55">{langCount}</span>
                  </button>
                );
              })}
            </div>
          </div>
          
          <div className="mt-auto pt-4 border-t border-white/5 shrink-0">
            <div className="p-4 rounded-xl bg-gradient-to-br from-slate-800 to-slate-900 border border-white/10">
              <p className="text-xs text-slate-400 mb-2 font-medium">Community Stats</p>
              <div className="flex justify-between text-sm">
                <span className="text-slate-400">Active Students</span>
                <span className="text-blue-400 font-bold">1.2k</span>
              </div>
              <div className="flex justify-between text-sm mt-1">
                <span className="text-slate-400">Total Snippets</span>
                <span className="text-purple-400 font-bold">{posts.length}</span>
              </div>
            </div>
          </div>
        </aside>

        {/* Main Feed Content Area */}
        <main className="flex-1 p-8 overflow-y-auto bg-grid-white/[0.02] flex flex-col">
          
          {/* Mobile search bar input holder details */}
          <div className="relative mb-6 md:hidden w-full max-w-md shrink-0">
            <input 
              type="text" 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search practicals..." 
              className="w-full bg-slate-800/50 border border-white/10 rounded-full py-2.5 px-4 pl-10 text-sm text-slate-200 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/50"
            />
            <svg className="w-4 h-4 absolute left-3.5 top-3.5 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            {searchQuery && (
              <button onClick={() => setSearchQuery("")} className="absolute right-3.5 top-2.5 text-slate-400 hover:text-white">
                <X size={16} />
              </button>
            )}
          </div>

          {/* Database offline indicator info */}
          {isMongoFallback && (
            <div className="mb-6 p-3 bg-blue-500/10 border border-blue-500/20 text-blue-300 text-xs rounded-xl flex items-center gap-2 shrink-0">
              <Info size={14} className="shrink-0" />
              <span>No <code>MONGO_URI</code> set. Currently persisting dynamically in server memory file fallback wrappers.</span>
            </div>
          )}

          {/* Intro header content block */}
          <header className="mb-8 flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4 shrink-0">
            <div>
              <h1 className="text-3xl font-bold text-white tracking-tight">Recent Practical Codes</h1>
              <p className="text-slate-400 mt-1">Shared by your classmates in CS Batch 2026</p>
            </div>
            <div className="flex gap-2 text-xs">
              <span className="px-3 py-1.5 bg-slate-800 rounded-full border border-white/10 text-slate-300">Trending</span>
              <span className="px-3 py-1.5 bg-slate-800 rounded-full border border-white/10 text-slate-300">Most Copied</span>
            </div>
          </header>

          {/* Mobile Pills Language row */}
          <div className="flex md:hidden flex-wrap gap-1.5 mb-6 bg-slate-900/40 p-2.5 rounded-xl border border-white/5 shrink-0 overflow-x-auto no-scrollbar">
            <button 
              onClick={() => setSelectedLanguage("All")}
              className={`px-3 py-1 rounded-md text-xs font-semibold whitespace-nowrap transition-all ${
                selectedLanguage === "All" 
                  ? "bg-blue-500/20 text-blue-400 border border-blue-500/30" 
                  : "bg-transparent text-slate-400 border-transparent hover:bg-white/5"
              }`}
            >
              All ({posts.length})
            </button>
            {LANGUAGES.map((lang) => {
              const count = posts.filter(p => p.language === lang).length;
              return (
                <button 
                  key={lang}
                  onClick={() => setSelectedLanguage(lang)}
                  className={`px-3 py-1 rounded-md text-xs font-semibold whitespace-nowrap transition-all ${
                    selectedLanguage === lang 
                      ? "bg-blue-500/20 text-blue-400 border border-blue-500/30" 
                      : "bg-transparent text-slate-400 border-transparent hover:bg-white/5"
                  }`}
                >
                  {lang} ({count})
                </button>
              );
            })}
          </div>

          {/* Error Message Section */}
          {errorState && (
            <div className="bg-red-500/10 rounded-2xl p-6 border border-red-500/20 max-w-lg mx-auto text-center my-6 space-y-4 shrink-0">
              <div className="w-12 h-12 bg-red-500/20 rounded-full flex items-center justify-center mx-auto text-red-400">
                <X size={24} />
              </div>
              <h3 className="font-semibold text-white">Handshake Timeout</h3>
              <p className="text-slate-400 text-sm">{errorState}</p>
              <button 
                onClick={fetchPosts} 
                className="bg-slate-800 border border-white/10 px-4 py-2 rounded-lg text-xs hover:bg-white/10 text-slate-200 transition-colors"
              >
                Retry Connection
              </button>
            </div>
          )}

          {/* Practical Codes Feed Posts Grid Area */}
          {!errorState && (
            <div className="flex-1" id="posts-container">
              {isLoading ? (
                <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
                  {Array.from({ length: 4 }).map((_, idx) => (
                    <div key={idx} className="bg-slate-800/20 border border-white/10 rounded-2xl p-5 h-64 flex flex-col justify-between animate-pulse">
                      <div className="space-y-4">
                        <div className="h-6 bg-slate-800 rounded w-2/3"></div>
                        <div className="h-4 bg-slate-800 rounded w-1/2"></div>
                        <div className="h-24 bg-slate-900/55 rounded-lg"></div>
                      </div>
                      <div className="h-8 bg-slate-800 rounded w-1/4"></div>
                    </div>
                  ))}
                </div>
              ) : filteredPosts.length > 0 ? (
                <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
                  {filteredPosts.map((post) => {
                    const lineCount = post.code.split("\n").length;
                    return (
                      <div 
                        key={post._id || post.id}
                        id={`snippet-${post._id || post.id}`}
                        className="bg-slate-800/40 border border-white/10 rounded-2xl p-5 flex flex-col gap-4 backdrop-blur-sm hover:border-white/20 transition-all group relative"
                      >
                        <div className="flex justify-between items-start gap-4">
                          <div className="min-w-0 flex-1">
                            <h2 
                              onClick={() => setSelectedPost(post)}
                              className="text-lg font-semibold text-white leading-tight cursor-pointer hover:text-blue-400 transition-colors truncate"
                            >
                              {post.title}
                            </h2>
                            <div className="flex items-center gap-2 mt-1 text-xs text-slate-400 flex-wrap">
                              <span className="font-medium text-blue-400 uppercase tracking-tighter">{post.language}</span>
                              <span>•</span>
                              <span className="truncate">By {post.author}</span>
                              <span>•</span>
                              <span>{post.createdAt ? new Date(post.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric" }) : "Today"}</span>
                            </div>
                          </div>

                          <button 
                            onClick={(e) => handleCopyCode(e, post.code, post._id || post.id || "")}
                            className={`p-2 rounded-lg transition-colors border ${
                              copiedId === (post._id || post.id) 
                                ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-400" 
                                : "hover:bg-white/10 border-transparent text-slate-400"
                            }`}
                            title="Copy complete snippet"
                          >
                            {copiedId === (post._id || post.id) ? (
                              <Check size={18} />
                            ) : (
                              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 5H6a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2v-1M8 5a2 2 0 002 2h2a2 2 0 002-2M8 5a2 2 0 012-2h2a2 2 0 012 2m0 0h2a2 2 0 012 2v3m2 4H10m0 0l3-3m-3 3l3 3" />
                              </svg>
                            )}
                          </button>
                        </div>

                        {post.description && (
                          <p onClick={() => setSelectedPost(post)} className="text-slate-400 text-sm cursor-pointer line-clamp-2 leading-relaxed">
                            {post.description}
                          </p>
                        )}

                        {/* Snippet Code Ambient Frame */}
                        <div 
                          onClick={() => setSelectedPost(post)}
                          className="bg-slate-900 rounded-xl p-4 font-mono text-xs text-blue-300 border border-white/5 overflow-hidden h-36 relative cursor-pointer select-none"
                        >
                          <div className="absolute left-0 top-0 w-8 h-full bg-slate-900/80 border-r border-white/5 flex flex-col items-center pt-4 text-slate-600 select-none">
                            {Array.from({ length: Math.min(lineCount, 5) }).map((_, i) => (
                              <span key={i}>{i + 1}</span>
                            ))}
                          </div>
                          <div className="pl-8 overflow-hidden max-h-full">
                            <pre className="text-xs leading-relaxed">
                              {processHighlightedCode(post.code.split("\n").slice(0, 5).join("\n"), post.language)}
                              {lineCount > 5 && (
                                <span className="text-slate-500 block italic mt-1 font-mono text-[10px]">
                                  {"// ... "}{lineCount - 5}{" lines hidden. Click to view full."}
                                </span>
                              )}
                            </pre>
                          </div>
                          <div className="absolute bottom-0 inset-x-0 h-10 bg-gradient-to-t from-slate-900 to-transparent pointer-events-none" />
                        </div>

                        {/* Interactive action badges */}
                        <div className="flex gap-3 mt-auto">
                          <button 
                            onClick={() => setSelectedPost(post)}
                            className="flex-1 py-2 rounded-lg bg-white/5 hover:bg-white/10 text-sm font-medium transition-all text-slate-300 active:scale-[0.98]"
                          >
                            View Details
                          </button>
                          <button 
                            onClick={(e) => handleCopyCode(e, post.code, post._id || post.id || "")}
                            className="flex-1 py-2 rounded-lg bg-blue-600/20 hover:bg-blue-600/30 text-blue-400 text-xs font-semibold border border-blue-500/30 transition-all active:scale-[0.98]"
                          >
                            {copiedId === (post._id || post.id) ? "Copied!" : "Copy Full Code"}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div id="empty-state" className="py-16 flex flex-col items-center justify-center text-center space-y-4 bg-slate-800/20 border-2 border-dashed border-white/10 rounded-2xl max-w-xl mx-auto w-full">
                  <div className="w-16 h-16 bg-slate-900 rounded-full flex items-center justify-center border border-white/10 text-slate-400">
                    <svg className="w-8 h-8 text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4" />
                    </svg>
                  </div>
                  <h3 className="text-lg font-sans font-bold text-white">No Practical Codes Found</h3>
                  <p className="text-slate-400 text-sm max-w-sm font-sans">
                    We couldn&apos;t locate any submissions matching &quot;{selectedLanguage !== "All" ? `${selectedLanguage} + ` : ""}{searchQuery || "your keywords"}&quot;. Try resetting filters or upload yours!
                  </p>

                  <div className="flex gap-3">
                    <button 
                      onClick={() => { setSelectedLanguage("All"); setSearchQuery(""); }}
                      className="px-4 py-2 rounded-lg bg-slate-800 border border-white/10 text-slate-300 text-xs hover:text-white transition-colors"
                    >
                      Clear Filters
                    </button>
                    <button 
                      onClick={() => setIsNewPostOpen(true)}
                      className="px-4 py-2 rounded-lg bg-gradient-to-r from-blue-600 to-purple-600 text-white text-xs font-semibold hover:opacity-95 transition-all"
                    >
                      Share New Code
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Exam Season highlight interactive helper banner */}
          <div className="mt-8 p-6 bg-purple-600/10 border border-purple-500/20 rounded-2xl flex flex-col md:flex-row items-stretch md:items-center gap-6 shrink-0">
            <div className="p-3 bg-purple-500/20 rounded-xl max-w-max">
              <svg className="w-8 h-8 text-purple-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 10V3L4 14h7v7l9-11h-7z" />
              </svg>
            </div>
            <div className="flex-grow">
              <h4 className="text-white font-bold">Exam Season is Here!</h4>
              <p className="text-slate-400 text-sm mt-1">The most searched practical for this week is &quot;Socket Programming in Java&quot;. Check out the latest student uploads.</p>
            </div>
            <button 
              onClick={() => {
                setSelectedLanguage("Java");
                setSearchQuery("Socket");
                showToast("Applied Java Socket Programming Filter", "info");
              }}
              className="px-5 py-2 bg-purple-600 hover:bg-purple-500 text-white text-sm font-semibold rounded-lg shrink-0 transition-all select-none active:scale-95 text-center"
            >
              Browse Exam Set
            </button>
          </div>

        </main>
      </div>

      {/* Sleek Minimalist Footer Bar */}
      <footer className="h-10 bg-slate-950 border-t border-white/5 px-6 flex items-center justify-between text-[10px] text-slate-500 uppercase tracking-widest shrink-0 select-none">
        <span>Computer Practical Codes &copy; {new Date().getFullYear()}</span>
        <div className="flex gap-4">
          <span className="flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" /> 
            {isMongoFallback ? "Static Client Sandbox" : "MongoDB Secured Online"}
          </span>
          <span className="hidden sm:inline">Node.js Applet Production</span>
        </div>
      </footer>

      {/* Interactive Detail View Modal Code Portal block */}
      <AnimatePresence>
        {selectedPost && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            {/* Backdrop */}
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelectedPost(null)}
              className="absolute inset-0 bg-slate-950/80 backdrop-blur-sm"
            />
            
            {/* Modal Block container */}
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 15 }}
              className="relative bg-slate-900 border border-white/10 w-full max-w-4xl max-h-[85vh] rounded-2xl flex flex-col shadow-2xl overflow-hidden text-slate-200"
            >
              {/* Header */}
              <div className="p-6 bg-slate-950/40 border-b border-white/5 flex justify-between items-start gap-4">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 mb-1 flex-wrap">
                    <span className="px-2.5 py-0.5 rounded-md text-[10px] font-mono font-bold bg-blue-600/20 text-blue-400 border border-blue-500/20">
                      {selectedPost.language}
                    </span>
                    <span className="text-[10px] text-slate-500 font-mono">
                      index.{(LANGUAGE_META[selectedPost.language] || LANGUAGE_META.Other).ext}
                    </span>
                  </div>
                  <h3 className="text-xl font-bold font-sans text-white truncate pr-4">
                    {selectedPost.title}
                  </h3>
                </div>
                
                <button 
                  onClick={() => setSelectedPost(null)}
                  className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition-colors cursor-pointer"
                >
                  <X size={18} />
                </button>
              </div>

              {/* Scrollable Modal area */}
              <div className="p-6 overflow-y-auto space-y-6 flex-grow">
                
                {/* Meta details dashboard */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-slate-950/40 p-4 rounded-xl border border-white/5">
                  <div className="space-y-1">
                    <span className="text-[10px] font-mono text-slate-500 uppercase tracking-wider block">Contributor</span>
                    <div className="flex items-center gap-2">
                      <div className="w-7 h-7 rounded-full bg-blue-500/10 flex items-center justify-center border border-blue-500/20">
                        <User size={13} className="text-blue-400" />
                      </div>
                      <span className="text-slate-300 text-sm font-medium">{selectedPost.author}</span>
                    </div>
                  </div>
                  <div className="space-y-1">
                    <span className="text-[10px] font-mono text-slate-500 uppercase tracking-wider block">Submission stamp</span>
                    <div className="flex items-center gap-2">
                      <div className="w-7 h-7 rounded-full bg-purple-500/10 flex items-center justify-center border border-purple-500/20">
                        <Calendar size={13} className="text-purple-400" />
                      </div>
                      <span className="text-slate-300 text-sm font-medium">
                        {new Date(selectedPost.createdAt).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", year: "numeric" })}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Optional context notes description */}
                {selectedPost.description && (
                  <div className="space-y-2">
                    <span className="text-[10px] font-mono text-slate-400 uppercase tracking-wider block">Program Details</span>
                    <p className="text-slate-300 text-sm leading-relaxed p-3.5 rounded-lg bg-slate-950/20 border border-white/5">
                      {selectedPost.description}
                    </p>
                  </div>
                )}

                {/* Code visual block structure */}
                <div className="space-y-2">
                  <div className="flex justify-between items-center bg-slate-950/50 px-4 py-2 rounded-t-xl border-x border-t border-white/5">
                    <span className="text-xs text-slate-400 font-mono">Workspace Snippet Code</span>
                    <div className="flex items-center gap-3">
                      <button 
                        onClick={(e) => handleCopyCode(e, selectedPost.code, "modal")}
                        className={`flex items-center gap-1 font-mono text-xs px-2.5 py-1.5 rounded-md border transition-colors ${
                          copiedId === "modal" ? "border-emerald-500/30 text-emerald-400 bg-emerald-500/10" : "border-white/10 text-slate-300 hover:text-white bg-slate-800"
                        }`}
                      >
                        {copiedId === "modal" ? <Check size={12} /> : <Copy size={12} />}
                        <span>{copiedId === "modal" ? "Copied" : "Copy Complete Code"}</span>
                      </button>
                    </div>
                  </div>

                  <div className="bg-slate-950 border border-white/5 rounded-b-xl p-4 overflow-x-auto relative max-h-[40vh] scrollbar">
                    <div className="flex gap-4 font-mono select-none">
                      <div className="hidden sm:flex flex-col text-right text-slate-600 border-r border-white/5 pr-3 select-none text-xs">
                        {selectedPost.code.split("\n").map((_, i) => (
                          <div key={i}>{i + 1}</div>
                        ))}
                      </div>
                      <pre className="text-xs flex-grow leading-relaxed overflow-x-auto select-all">
                        {processHighlightedCode(selectedPost.code, selectedPost.language)}
                      </pre>
                    </div>
                  </div>
                </div>

              </div>

              {/* Modal footer toolbar and Deletion capability option */}
              <div className="p-6 bg-slate-950/40 border-t border-white/5 flex justify-between items-center shrink-0">
                <button 
                  onClick={() => handleDeletePost(selectedPost._id || selectedPost.id || "")}
                  className="flex items-center gap-1.5 text-slate-500 hover:text-red-400 font-mono text-xs cursor-pointer transition-colors"
                >
                  <Trash2 size={13} />
                  <span>Request Deletion</span>
                </button>
                <button 
                  onClick={() => setSelectedPost(null)}
                  className="bg-blue-600 hover:bg-blue-500 text-white font-sans text-xs font-semibold px-4 py-2 rounded-lg cursor-pointer transition-all active:scale-95"
                >
                  Done Viewing
                </button>
              </div>

            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Share New Practical Modal Overlay Block */}
      <AnimatePresence>
        {isNewPostOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsNewPostOpen(false)}
              className="absolute inset-0 bg-slate-950/80 backdrop-blur-sm"
            />

            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 15 }}
              className="relative bg-slate-900 border border-white/10 w-full max-w-2xl rounded-2xl p-6 md:p-8 shadow-2xl overflow-hidden text-slate-200"
            >
              <div className="flex justify-between items-start mb-6">
                <div>
                  <h3 className="text-xl font-bold font-sans text-white">Share Practical Solution</h3>
                  <p className="text-slate-400 text-xs mt-1 font-sans">Publish computer script solutions to synchronize worksheets with classmates.</p>
                </div>
                <button 
                  onClick={() => setIsNewPostOpen(false)}
                  className="text-slate-400 hover:text-white cursor-pointer transition-colors"
                >
                  <X size={20} />
                </button>
              </div>

              <form onSubmit={handleSubmitNewPost} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="block text-xs font-mono text-slate-300 font-medium pl-1">
                      Practical Title <span className="text-red-400">*</span>
                    </label>
                    <input 
                      type="text"
                      required
                      placeholder="e.g. Binary Search Tree Nodes"
                      value={newTitle}
                      onChange={(e) => setNewTitle(e.target.value)}
                      className="w-full bg-slate-950 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500/40 transition-all"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="block text-xs font-mono text-slate-300 font-medium pl-1">
                      Programming Language <span className="text-red-400">*</span>
                    </label>
                    <select 
                      value={newLanguage}
                      onChange={(e) => setNewLanguage(e.target.value)}
                      className="w-full bg-slate-950 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500/40 cursor-pointer"
                    >
                      {LANGUAGES.map((lang) => (
                        <option key={lang} value={lang} className="bg-[#171f33] text-white">
                          {lang}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="block text-xs font-mono text-slate-300 font-medium pl-1">
                      Author Name / Handle <span className="text-red-400">*</span>
                    </label>
                    <input 
                      type="text"
                      required
                      placeholder="e.g. Rahul Sharma"
                      value={newAuthor}
                      onChange={(e) => setNewAuthor(e.target.value)}
                      className="w-full bg-slate-950 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500/40 transition-all"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="block text-xs font-mono text-slate-300 font-medium pl-1">
                      Notes / Instructions <span className="text-slate-500">(Optional)</span>
                    </label>
                    <input 
                      type="text"
                      placeholder="e.g. Press 1 to insert and 2 to traverse"
                      value={newDescription}
                      onChange={(e) => setNewDescription(e.target.value)}
                      className="w-full bg-slate-950 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500/40 transition-all"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <div className="flex justify-between items-center px-1">
                    <label className="block text-xs font-mono text-slate-300 font-medium">
                      Code Snippet Source <span className="text-red-400">*</span>
                    </label>
                    <span className="text-[10px] text-slate-500 font-mono">
                      {newCode.length} chars • {newCode.split("\n").filter(Boolean).length} lines
                    </span>
                  </div>
                  <textarea 
                    value={newCode}
                    onChange={(e) => setNewCode(e.target.value)}
                    required
                    rows={7}
                    placeholder="Paste your code practical scripts here..."
                    className="w-full bg-slate-950 border border-white/10 rounded-xl px-4 py-3 text-xs font-mono text-[#89ceff] leading-relaxed placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500/40 transition-all resize-none"
                  />
                </div>

                <div className="pt-2 flex justify-end gap-3">
                  <button 
                    type="button"
                    onClick={() => setIsNewPostOpen(false)}
                    className="px-5 py-2.5 rounded-xl border border-white/10 text-slate-300 text-xs font-semibold hover:border-slate-400 transition-all active:scale-95 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button 
                    type="submit"
                    disabled={isSubmitting}
                    className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-505 hover:to-purple-550 text-white text-xs font-bold shadow-lg shadow-blue-500/20 active:scale-95 transition-all cursor-pointer inline-flex items-center gap-2"
                  >
                    {isSubmitting ? (
                      <>
                        <div className="w-4 h-4 rounded-full border-2 border-slate-300/35 border-t-white animate-spin"></div>
                        <span>Uploading...</span>
                      </>
                    ) : (
                      <span>Publish Code</span>
                    )}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Velvet Toast Notifications */}
      <AnimatePresence>
        {toastMessage && (
          <motion.div 
            initial={{ opacity: 0, y: 30, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 15, scale: 0.95 }}
            className={`fixed bottom-6 right-6 z-50 flex items-center gap-3 px-5 py-3.5 rounded-xl border shadow-2xl ${
              toastType === "error" 
                ? "bg-red-950/90 border-red-500/20 text-red-200" 
                : toastType === "info" 
                  ? "bg-slate-900/95 border-blue-500/30 text-blue-200"
                  : "bg-slate-900/95 border-emerald-500/20 text-emerald-200"
            }`}
          >
            {toastType === "error" ? (
              <div className="w-5 h-5 rounded-full bg-red-500/10 flex items-center justify-center text-red-400">
                <X size={12} strokeWidth={3} />
              </div>
            ) : toastType === "info" ? (
              <Info size={16} className="text-blue-400 animate-bounce" />
            ) : (
              <div className="w-5 h-5 rounded-full bg-emerald-500/10 flex items-center justify-center text-emerald-400">
                <Check size={12} strokeWidth={3} />
              </div>
            )}
            <span className="text-xs font-sans font-medium text-slate-100">{toastMessage}</span>
          </motion.div>
        )}
      </AnimatePresence>

    </div>
  );
}

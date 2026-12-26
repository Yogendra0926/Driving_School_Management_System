"use client";

import { useState, useEffect, useRef } from "react";
import { useQuery } from "@tanstack/react-query";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import {
  BookOpen,
  CalendarDays,
  CarFront,
  Check,
  ChevronDown,
  ChevronUp,
  Clock,
  Copy,
  FileText,
  History,
  MessageSquarePlus,
  RotateCcw,
  Send,
  ShieldCheck,
  Sparkles,
  Trash2,
  Wallet,
} from "lucide-react";
import {
  clearAiHistory,
  fetchAiHistory,
  fetchAiSuggestions,
  sendAiMessage,
} from "@/services/schoolService";
import { errorText } from "@/services/api";
import { queryClient } from "@/lib/queryClient";
import { toast } from "@/utils/modalHelpers";
import { Btn, Button } from "@/components/ui/Button";

const MAX_INPUT_LEN = 1000;
const COLLAPSE_THRESHOLD = 950;

const WELCOME_CATEGORIES = [
  {
    category: "Driving Courses",
    icon: CarFront,
    match: "courses",
    fallback: "Which driving courses are available?",
  },
  {
    category: "Book a Lesson",
    icon: CalendarDays,
    match: "book",
    fallback: "How can I book a lesson?",
  },
  {
    category: "Fees and Payments",
    icon: Wallet,
    match: "cost",
    fallback: "How much does the Car Learner course cost?",
  },
  {
    category: "Driving Licence",
    icon: ShieldCheck,
    match: "licence",
    fallback: "How long is a learner's licence valid?",
  },
  {
    category: "Cancellation Policy",
    icon: Clock,
    match: "cancel",
    fallback: "What is the cancellation policy?",
  },
  {
    category: "Documents Required",
    icon: FileText,
    match: "documents",
    fallback: "What documents are required?",
  },
];

function safeHref(url) {
  if (!url) return "";
  try {
    const parsed = new URL(url, "https://drivora.local");
    if (["http:", "https:", "mailto:"].includes(parsed.protocol)) {
      return url;
    }
  } catch {
    return "";
  }
  return "";
}

function normalizeMarkdown(text = "") {
  if (typeof text !== "string") return "";
  return text
    .replace(/\r\n/g, "\n")
    .replace(/\\n/g, "\n")
    .replace(/<br\s*\/?>/gi, " ")
    .trim();
}

function stripInlineSourceNotes(text = "", hasCitations = false) {
  if (!hasCitations || !text) return text;
  // Remove redundant inline "(Source: Problem statement, page X)" or trailing "Source: Problem statement, page X."
  // when dedicated Sources & References chips already display those citations below.
  return text
    .replace(/\s*\*?\(Source:\s*Problem statement[^)]*\)\*?/gi, "")
    .replace(/\n*\s*Source:\s*Problem statement[^\n]*\.?\s*$/gi, "")
    .replace(/[ \t]+\n/g, "\n")
    .trim();
}

const markdownComponents = {
  a: ({ href, children, ...props }) => {
    const safe = safeHref(href);
    if (!safe) return <span>{children}</span>;
    return (
      <a href={safe} target="_blank" rel="noopener noreferrer" {...props}>
        {children}
      </a>
    );
  },
  table: ({ children, ...props }) => (
    <div className="ai-md-table-wrap">
      <table {...props}>{children}</table>
    </div>
  ),
  img: ({ alt }) => <span>{alt || ""}</span>,
};

function SourcesSection({ citations = [] }) {
  const [expanded, setExpanded] = useState(false);
  if (!citations.length) return null;

  // Deduplicate by page + section while preserving order
  const unique = [];
  const seen = new Set();
  for (const c of citations) {
    const key = `${c.page}-${c.section || ""}`;
    if (!seen.has(key)) {
      seen.add(key);
      unique.push(c);
    }
  }

  return (
    <div className="ai-sources-box">
      <div className="ai-sources-header">
        <span className="ai-sources-title">
          <BookOpen size={12} />
          <span>Sources &amp; References</span>
        </span>
        {unique.length > 1 && (
          <button
            type="button"
            className="ai-sources-toggle"
            onClick={() => setExpanded((v) => !v)}
          >
            <span>{expanded ? "Hide details" : `${unique.length} references`}</span>
            {expanded ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
          </button>
        )}
      </div>
      <div className="ai-sources-chips">
        {unique.map((c, idx) => (
          <span
            key={idx}
            className="ai-source-chip"
            title={c.section ? `${c.section} — Problem statement, page ${c.page}` : `Problem statement, page ${c.page}`}
          >
            <FileText size={11} />
            <span>
              Page {c.page}
              {c.section ? ` · ${c.section}` : ""}
            </span>
          </span>
        ))}
      </div>
      {expanded && (
        <ul className="ai-sources-excerpts">
          {unique.map((c, idx) => (
            <li key={idx}>
              <strong>Page {c.page}:</strong> {c.excerpt || c.section || "Problem statement reference"}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function AIAssistantPanel({ compact = false, newChatTrigger = 0 }) {
  const [conversationId, setConversationId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [isNewChat, setIsNewChat] = useState(false);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [loadingPhase, setLoadingPhase] = useState("Searching knowledge base...");
  const [clearing, setClearing] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);
  const [lastError, setLastError] = useState("");
  const [lastPrompt, setLastPrompt] = useState("");
  const [copiedId, setCopiedId] = useState(null);
  const [expandedMsgs, setExpandedMsgs] = useState({});
  const endRef = useRef(null);
  const textareaRef = useRef(null);

  const suggestionsQuery = useQuery({
    queryKey: ["ai-suggestions"],
    queryFn: fetchAiSuggestions,
    staleTime: 300000,
  });

  const historyQuery = useQuery({
    queryKey: ["ai-history", conversationId],
    queryFn: () => fetchAiHistory(conversationId),
  });

  const isOnline = suggestionsQuery.isSuccess && !suggestionsQuery.isError;

  useEffect(() => {
    if (newChatTrigger > 0) {
      setConversationId(null);
      setMessages([]);
      setIsNewChat(true);
      setLastError("");
      setConfirmClear(false);
    }
  }, [newChatTrigger]);

  useEffect(() => {
    if (!historyQuery.data) return;
    if (conversationId) {
      setMessages(historyQuery.data.messages || []);
    } else if (
      !isNewChat &&
      (historyQuery.data.conversations || []).length > 0 &&
      messages.length === 0
    ) {
      const latest = historyQuery.data.conversations[0];
      setConversationId(latest.id);
    }
  }, [historyQuery.data, conversationId, isNewChat, messages.length]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, sending]);

  useEffect(() => {
    if (!sending) {
      setLoadingPhase("Searching knowledge base...");
      return;
    }
    const timer = setTimeout(() => {
      setLoadingPhase("Preparing your answer...");
    }, 1400);
    return () => clearTimeout(timer);
  }, [sending]);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 136)}px`;
  }, [input]);

  async function ask(text, { isRetry = false } = {}) {
    const clean = (text || "").trim();
    if (!clean || sending) return;
    setLastError("");
    setLastPrompt(clean);
    setIsNewChat(false);
    setConfirmClear(false);
    setInput("");
    if (!isRetry) {
      const optimistic = {
        id: `temp-${Date.now()}`,
        role: "user",
        content: clean,
        citations: [],
      };
      setMessages((prev) => [...prev, optimistic]);
    }
    setSending(true);
    try {
      const res = await sendAiMessage({
        message: clean,
        conversation_id: conversationId,
      });
      setConversationId(res.conversation_id);
      setMessages((prev) => [
        ...prev,
        {
          id: res.message_id,
          role: "assistant",
          content: res.answer,
          citations: res.citations || [],
          source: res.source,
        },
      ]);
      queryClient.invalidateQueries({ queryKey: ["ai-history"] });
    } catch (err) {
      setLastError(errorText(err));
    } finally {
      setSending(false);
    }
  }

  async function handleClear() {
    if (clearing) return;
    const deletedId = conversationId;
    setClearing(true);
    try {
      await clearAiHistory(deletedId);
      setConversationId(null);
      setMessages([]);
      setIsNewChat(true);
      setLastError("");
      setConfirmClear(false);
      if (deletedId) {
        queryClient.removeQueries({ queryKey: ["ai-history", deletedId] });
      }
      queryClient.invalidateQueries({ queryKey: ["ai-history", null] });
      toast("Conversation cleared");
    } catch (err) {
      toast(errorText(err));
    } finally {
      setClearing(false);
    }
  }

  function startNew() {
    setConversationId(null);
    setMessages([]);
    setIsNewChat(true);
    setLastError("");
    setConfirmClear(false);
  }

  async function copyText(id, content) {
    try {
      await navigator.clipboard.writeText(content);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1500);
    } catch {
      toast("Could not copy text");
    }
  }

  function handleKeyDown(e) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      if (input.trim() && !sending) {
        ask(input);
      }
    }
  }

  const suggestions = suggestionsQuery.data?.suggestions || [];
  const conversations = historyQuery.data?.conversations || [];

  const categoryCards = WELCOME_CATEGORIES.map((cat) => {
    const matched = suggestions.find((s) =>
      s.toLowerCase().includes(cat.match),
    );
    return { ...cat, question: matched || cat.fallback };
  });

  return (
    <div
      className={
        compact
          ? "flex flex-1 flex-col min-h-0"
          : "grid grid-cols-1 gap-4 lg:grid-cols-[270px_minmax(0,1fr)]"
      }
    >
      {!compact && (
        <aside className="panel flex flex-col gap-3 max-h-[700px] p-3.5">
          <Button onClick={startNew} className="w-full justify-center">
            <MessageSquarePlus size={16} /> New conversation
          </Button>
          <div className="flex-1 overflow-y-auto space-y-1 pr-0.5">
            <div className="flex items-center gap-1.5 px-2 py-1 text-[11px] font-semibold uppercase tracking-wider text-[var(--muted)]">
              <History size={12} />
              <span>Conversations</span>
            </div>
            {!conversations.length ? (
              <div className="rounded-xl border border-dashed border-[var(--line)] p-4 text-center text-xs text-[var(--muted)]">
                No conversations yet. Start asking about Drivora courses or rules.
              </div>
            ) : (
              conversations.map((c) => {
                const active = c.id === conversationId;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => {
                      setIsNewChat(false);
                      setConfirmClear(false);
                      setConversationId(c.id);
                    }}
                    title={c.title}
                    className={`w-full rounded-xl px-3 py-2.5 text-left text-xs font-medium truncate transition-colors ${
                      active
                        ? "bg-[var(--soft)] text-[var(--blue)] font-semibold border border-[var(--blue)]/20"
                        : "text-[var(--ink)] hover:bg-[var(--bg)] border border-transparent"
                    }`}
                  >
                    {c.title}
                  </button>
                );
              })
            )}
          </div>
          {conversations.length > 0 && (
            <div className="pt-2 border-t border-[var(--line)]">
              {confirmClear ? (
                <div className="space-y-2 rounded-xl border border-red-200 bg-red-50/70 p-2.5 dark:border-red-900/50 dark:bg-red-950/30">
                  <p className="m-0 text-[11px] font-medium text-red-700 dark:text-red-300">
                    {conversationId ? "Delete this conversation?" : "Clear all conversations?"}
                  </p>
                  <div className="flex gap-1.5">
                    <Btn
                      variant="danger"
                      onClick={handleClear}
                      disabled={clearing}
                      className="flex-1 !min-h-[30px] !py-1 !text-xs"
                    >
                      {clearing ? "Deleting…" : "Confirm"}
                    </Btn>
                    <Btn
                      onClick={() => setConfirmClear(false)}
                      disabled={clearing}
                      className="flex-1 !min-h-[30px] !py-1 !text-xs"
                    >
                      Cancel
                    </Btn>
                  </div>
                </div>
              ) : (
                <Btn
                  variant="danger"
                  onClick={() => setConfirmClear(true)}
                  disabled={clearing}
                  className="w-full"
                >
                  <Trash2 size={14} /> Clear conversation
                </Btn>
              )}
            </div>
          )}
        </aside>
      )}

      <section
        className={
          compact
            ? "flex flex-1 flex-col min-h-0"
            : "panel flex flex-col h-[700px] max-h-[80vh] p-0 overflow-hidden"
        }
      >
        {!compact && (
          <div className="between border-b border-[var(--line)] px-5 py-3.5 bg-[var(--paper)]">
            <div className="flex items-center gap-3">
              <span className="ai-header-avatar">
                <Sparkles size={18} />
              </span>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="m-0 text-sm font-bold text-[var(--ink)]">
                    Drivora AI Assistant
                  </h3>
                  <span
                    className={`ai-status-pill ${isOnline ? "online" : "offline"}`}
                    title={isOnline ? "AI service online" : "Checking service status"}
                  >
                    <span className="ai-status-dot" />
                    <span>{isOnline ? "Online" : "Connecting"}</span>
                  </span>
                </div>
                <small className="text-[12px] text-[var(--muted)]">
                  Your intelligent driving school assistant
                </small>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Btn onClick={startNew} title="Start a new conversation">
                <MessageSquarePlus size={14} />
                <span className="hidden sm:inline">New chat</span>
              </Btn>
              {messages.length > 0 && (
                confirmClear ? (
                  <div className="flex items-center gap-1.5">
                    <Btn variant="danger" onClick={handleClear} disabled={clearing}>
                      {clearing ? "Clearing…" : "Confirm"}
                    </Btn>
                    <Btn onClick={() => setConfirmClear(false)} disabled={clearing}>
                      Cancel
                    </Btn>
                  </div>
                ) : (
                  <Btn
                    onClick={() => setConfirmClear(true)}
                    disabled={clearing}
                    title="Clear current conversation"
                  >
                    <Trash2 size={14} />
                    <span className="hidden sm:inline">Clear</span>
                  </Btn>
                )
              )}
            </div>
          </div>
        )}

        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-5">
          {messages.length === 0 ? (
            <div className="space-y-5 py-4 max-w-2xl mx-auto">
              <div className="text-center space-y-2">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--soft)] text-[var(--blue)] border border-[var(--line)]">
                  <Sparkles size={23} />
                </div>
                <h2 className="m-0 text-xl font-bold text-[var(--ink)]">
                  How can I help you today?
                </h2>
                <p className="m-0 text-xs text-[var(--muted)] max-w-md mx-auto">
                  Ask anything about Drivora courses, fees, lesson booking, cancellation
                  rules, documents, or driving licence workflows.
                </p>
              </div>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {categoryCards.map(({ category, icon: Icon, question }) => (
                  <button
                    key={category}
                    type="button"
                    onClick={() => ask(question)}
                    className="ai-welcome-card"
                  >
                    <span className="ai-welcome-icon">
                      <Icon size={16} />
                    </span>
                    <span className="min-w-0">
                      <span className="block text-[11px] font-bold uppercase tracking-wide text-[var(--blue)]">
                        {category}
                      </span>
                      <span className="block text-xs font-medium text-[var(--ink)] truncate">
                        {question}
                      </span>
                    </span>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            messages.map((m, idx) => {
              const isUser = m.role === "user";
              const rawContent = normalizeMarkdown(m.content || "");
              const isLong = !isUser && rawContent.length > COLLAPSE_THRESHOLD;
              const isExpanded = Boolean(expandedMsgs[m.id]);
              const displayContent = stripInlineSourceNotes(
                rawContent,
                !isUser && (m.citations?.length || 0) > 0,
              );
              const prevUserMsg =
                !isUser && idx > 0 && messages[idx - 1]?.role === "user"
                  ? messages[idx - 1].content
                  : null;

              return (
                <div
                  key={m.id}
                  className={`flex items-start gap-2.5 ${
                    isUser ? "justify-end" : "justify-start"
                  }`}
                >
                  {!isUser && (
                    <span className="ai-msg-avatar" aria-hidden="true">
                      <Sparkles size={15} />
                    </span>
                  )}
                  <div
                    className={`min-w-0 max-w-[90%] sm:max-w-[84%] rounded-2xl px-4 py-3 space-y-2.5 ${
                      isUser
                        ? "bg-[var(--blue)] text-white text-[14.5px] leading-relaxed rounded-br-sm"
                        : "bg-[var(--bg)] border border-[var(--line)] text-[var(--ink)] rounded-tl-sm"
                    }`}
                  >
                    {isUser ? (
                      <div className="whitespace-pre-wrap break-words">{m.content}</div>
                    ) : (
                      <>
                        <div
                          className={`ai-markdown ${
                            isLong && !isExpanded ? "ai-markdown-collapsed" : ""
                          }`}
                        >
                          <ReactMarkdown
                            remarkPlugins={[remarkGfm]}
                            components={markdownComponents}
                          >
                            {displayContent}
                          </ReactMarkdown>
                        </div>

                        {isLong && (
                          <button
                            type="button"
                            className="ai-expand-btn"
                            onClick={() =>
                              setExpandedMsgs((prev) => ({
                                ...prev,
                                [m.id]: !prev[m.id],
                              }))
                            }
                          >
                            {isExpanded ? (
                              <>
                                <ChevronUp size={13} /> Show less
                              </>
                            ) : (
                              <>
                                <ChevronDown size={13} /> Show full response
                              </>
                            )}
                          </button>
                        )}

                        <SourcesSection citations={m.citations} />

                        <div className="ai-msg-footer">
                          <span
                            className="ai-powered-label"
                            title={m.source || "Gemini RAG"}
                          >
                            Powered by Gemini · RAG
                          </span>
                          <div className="flex items-center gap-1">
                            {prevUserMsg && (
                              <button
                                type="button"
                                onClick={() => ask(prevUserMsg, { isRetry: true })}
                                disabled={sending}
                                title="Regenerate response"
                                aria-label="Regenerate response"
                                className="ai-action-btn"
                              >
                                <RotateCcw size={13} />
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => copyText(m.id, m.content)}
                              title={copiedId === m.id ? "Copied!" : "Copy response"}
                              aria-label="Copy response"
                              className="ai-action-btn"
                            >
                              {copiedId === m.id ? (
                                <Check size={13} className="text-[var(--green)]" />
                              ) : (
                                <Copy size={13} />
                              )}
                            </button>
                          </div>
                        </div>
                      </>
                    )}
                  </div>
                </div>
              );
            })
          )}

          {sending && (
            <div className="flex items-start gap-2.5 justify-start">
              <span className="ai-msg-avatar" aria-hidden="true">
                <Sparkles size={15} />
              </span>
              <div className="ai-typing-bubble" role="status" aria-live="polite">
                <span className="ai-typing-dots" aria-hidden="true">
                  <span />
                  <span />
                  <span />
                </span>
                <span>{loadingPhase}</span>
              </div>
            </div>
          )}

          {lastError && (
            <div role="alert" className="flex items-center justify-between gap-3 text-xs">
              <span>{lastError}</span>
              {lastPrompt && (
                <Btn onClick={() => ask(lastPrompt, { isRetry: true })}>
                  <RotateCcw size={13} /> Retry
                </Btn>
              )}
            </div>
          )}
          <div ref={endRef} />
        </div>

        <div className="border-t border-[var(--line)] bg-[var(--paper)] p-3 sm:px-4 sm:py-3">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              ask(input);
            }}
            className="ai-input-shell"
          >
            <textarea
              ref={textareaRef}
              rows={1}
              value={input}
              maxLength={MAX_INPUT_LEN}
              placeholder="Ask about courses, fees, cancellation policy, licence rules…"
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              disabled={sending}
              aria-label="Message Drivora AI Assistant"
              className="ai-textarea"
            />
            <div className="flex items-center gap-2 self-end">
              {input.length >= 700 && (
                <span className="text-[11px] tabular-nums text-[var(--muted)]">
                  {input.length}/{MAX_INPUT_LEN}
                </span>
              )}
              <button
                type="submit"
                disabled={sending || !input.trim()}
                aria-label="Send message"
                title="Send (Enter)"
                className="ai-send-btn"
              >
                <Send size={15} />
              </button>
            </div>
          </form>
          <p className="m-0 mt-1.5 text-center text-[11px] text-[var(--muted)]">
            Drivora AI provides answers based on the driving school knowledge base.
          </p>
        </div>
      </section>
    </div>
  );
}

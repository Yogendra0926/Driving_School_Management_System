"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { MessageSquarePlus, Sparkles, X } from "lucide-react";

const AIAssistantPanel = dynamic(
  () =>
    import("@/components/dashboard/AIAssistantPanel").then(
      (mod) => mod.AIAssistantPanel,
    ),
  {
    ssr: false,
    loading: () => (
      <div className="flex flex-1 items-center justify-center p-6 text-xs text-[var(--muted)]">
        Loading AI Assistant…
      </div>
    ),
  },
);

export function FloatingAIChat() {
  const [open, setOpen] = useState(false);
  const [newChatTrigger, setNewChatTrigger] = useState(0);

  return (
    <div className="fixed bottom-4 right-4 sm:bottom-5 sm:right-5 z-40">
      {open ? (
        <div
          className="fixed inset-3 sm:inset-auto sm:relative flex flex-col sm:w-[420px] md:w-[450px] sm:h-[600px] sm:max-h-[82vh] rounded-2xl border border-[var(--line)] bg-[var(--paper)] shadow-xl overflow-hidden"
          role="dialog"
          aria-label="Drivora AI Assistant"
        >
          <div className="flex items-center justify-between border-b border-[var(--line)] bg-[var(--paper)] px-4 py-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="ai-header-avatar !w-8 !h-8">
                <Sparkles size={15} />
              </span>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-sm text-[var(--ink)] truncate">
                    Drivora AI Assistant
                  </span>
                  <span className="ai-status-pill online">
                    <span className="ai-status-dot" />
                    <span>Online</span>
                  </span>
                </div>
                <span className="block text-[11px] text-[var(--muted)] truncate">
                  Your intelligent driving school assistant
                </span>
              </div>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => setNewChatTrigger((n) => n + 1)}
                title="New conversation"
                aria-label="New conversation"
                className="rounded-lg p-1.5 text-[var(--muted)] hover:bg-[var(--soft)] hover:text-[var(--blue)]"
              >
                <MessageSquarePlus size={17} />
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                title="Close AI Assistant"
                aria-label="Close AI Assistant"
                className="rounded-lg p-1.5 text-[var(--muted)] hover:bg-[var(--soft)] hover:text-[var(--ink)]"
              >
                <X size={18} />
              </button>
            </div>
          </div>
          <AIAssistantPanel compact newChatTrigger={newChatTrigger} />
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Open Drivora AI Assistant"
          className="flex items-center gap-2 rounded-full bg-[var(--blue)] px-4 py-3 text-sm font-semibold text-white shadow-lg hover:scale-[1.03] transition-transform"
        >
          <Sparkles size={18} />
          <span className="hidden sm:inline">AI Assistant</span>
        </button>
      )}
    </div>
  );
}

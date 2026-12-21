"use client";

import { useState } from "react";

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
  prompt: string;
}

export const flowstateFaqs: FaqItem[] = [
  {
    id: "draft-before-send",
    question: "How does AI save my email before sending?",
    answer:
      "When you ask Flowstate to write or send an email, it first saves a real draft in Gmail via gws CLI and shows it in Inbox → Needs Review before anything goes out.",
    prompt: "Draft an email to maya@northstar.example about Q4 renewal seats",
  },
  {
    id: "complete-and-send",
    question: "How does the saved email get sent once complete?",
    answer:
      "In Review First mode, edit or approve the draft in Inbox and click Approve & Send Reply. In Full Autopilot (Settings), the agent saves the draft first and sends it via gws CLI as soon as it finishes.",
    prompt: "Summarize my 4 unread client emails",
  },
  {
    id: "gws-connection",
    question: "How is Gmail connected without MCP?",
    answer:
      "Flowstate uses the Google Workspace CLI (gws) authenticated locally via OAuth2 (~/.config/gws/credentials.enc), so drafts and sends run directly on the server without an MCP server or Docker.",
    prompt: "Check my Gmail draft workflow status",
  },
  {
    id: "ai-api-key",
    question: "Do I need a Gemini or OpenAI key?",
    answer:
      "Basic email drafting works out of the box with the built-in template parser. Adding GEMINI_API_KEY or OPENAI_API_KEY in .env enables full AI-written subjects, replies, and workspace summaries.",
    prompt: "Why did Friday revenue jump 18.6%?",
  },
];

/** Clean chatbot robot-bubble SVG icon in currentColor. */
export function ChatbotIcon({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M12 3v3" />
      <circle cx="12" cy="2.5" r="1" fill="currentColor" stroke="none" />
      <rect x="4" y="6" width="16" height="12" rx="4" />
      <path d="M8 18v3l3.5-3" />
      <circle cx="9.25" cy="11.5" r="1" fill="currentColor" stroke="none" />
      <circle cx="14.75" cy="11.5" r="1" fill="currentColor" stroke="none" />
      <path d="M9.5 14.5c.8.7 1.6 1 2.5 1s1.7-.3 2.5-1" />
    </svg>
  );
}

export function FaqAccordion({
  compact = false,
  onAskAi,
}: {
  compact?: boolean;
  onAskAi?: (prompt: string) => void;
}) {
  const [openId, setOpenId] = useState<string | null>(flowstateFaqs[0].id);

  return (
    <div className="space-y-2">
      {flowstateFaqs.map((item) => {
        const isOpen = openId === item.id;
        return (
          <div
            key={item.id}
            className="rounded-xl border border-[#e4e7e6] bg-white transition hover:border-[#cde2da]"
          >
            <button
              type="button"
              onClick={() => setOpenId(isOpen ? null : item.id)}
              aria-expanded={isOpen}
              className={`flex w-full items-center justify-between gap-2 text-left ${
                compact ? "px-3 py-2.5" : "px-3.5 py-3"
              }`}
            >
              <span className="text-xs font-semibold text-[#0a0a0a]">{item.question}</span>
              <span className="shrink-0 text-xs font-bold text-[#267d61]">
                {isOpen ? "−" : "+"}
              </span>
            </button>
            {isOpen && (
              <div className="border-t border-[#eff1f0] px-3 pb-3 pt-2 text-xs leading-relaxed text-[#565b59]">
                <p>{item.answer}</p>
                {onAskAi && (
                  <button
                    type="button"
                    onClick={() => onAskAi(item.prompt)}
                    className="mt-2 inline-flex items-center gap-1 text-[11px] font-semibold text-[#267d61] hover:underline"
                  >
                    Try in AI Chatbot →
                  </button>
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

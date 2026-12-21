"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { FormEvent, useEffect, useState } from "react";
import { ChatbotIcon, FaqAccordion } from "./chatbot-shared";

interface WidgetMessage {
  id: string;
  role: "agent" | "user";
  text: string;
  source?: string;
  draftSaved?: boolean;
  draftStatus?: "Needs Review" | "Auto-Replied";
}

interface GwsStatusInfo {
  installed: boolean;
  authenticated: boolean;
  account?: string;
  message: string;
}

const initialWidgetMessages: WidgetMessage[] = [
  {
    id: "w-1",
    role: "agent",
    text: "Hi! Ask a question, browse FAQs, or ask me to draft an email — I save every draft via gws CLI before sending.",
    source: "Flowstate AI · gws CLI",
  },
];

const defaultTools = {
  Gmail: true,
  Calendar: true,
  Drive: true,
  Sheets: true,
  Analytics: true,
};

export function ChatbotWidget() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<"chat" | "faq">("faq");
  const [messages, setMessages] = useState<WidgetMessage[]>(initialWidgetMessages);
  const [input, setInput] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [gwsStatus, setGwsStatus] = useState<GwsStatusInfo | null>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/integrations")
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { gwsStatus?: GwsStatusInfo } | null) => {
        if (active && data?.gwsStatus) {
          setGwsStatus(data.gwsStatus);
        }
      })
      .catch(() => undefined);

    return () => {
      active = false;
    };
  }, []);

  // Full-screen AI Agent view already displays the chat and right-side FAQ card.
  if (pathname === "/workspace/agent") {
    return null;
  }

  async function sendPrompt(text: string) {
    const trimmed = text.trim();
    if (!trimmed || submitting) return;

    setTab("chat");
    setOpen(true);
    setMessages((prev) => [
      ...prev,
      {
        id: `w-${prev.length + 1}-u`,
        role: "user",
        text: trimmed,
      },
    ]);
    setInput("");
    setSubmitting(true);

    try {
      const res = await fetch("/api/agent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt: trimmed, tools: defaultTools }),
      });

      const data = (await res.json()) as {
        reply?: string;
        source?: string;
        error?: string;
        gwsStatus?: GwsStatusInfo;
        savedDraft?: { status?: "Needs Review" | "Auto-Replied" } | null;
      };

      if (data.gwsStatus) {
        setGwsStatus(data.gwsStatus);
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `w-${prev.length + 1}-a`,
          role: "agent",
          text: data.reply || data.error || "Could not process prompt.",
          source: data.source || "gws CLI",
          draftSaved: Boolean(data.savedDraft),
          draftStatus: data.savedDraft?.status,
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `w-${prev.length + 1}-err`,
          role: "agent",
          text: "Network error while contacting Flowstate AI.",
          source: "Error",
        },
      ]);
    } finally {
      setSubmitting(false);
    }
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    void sendPrompt(input);
  }

  const gwsReady = Boolean(gwsStatus?.installed && gwsStatus?.authenticated);

  return (
    <div className="fixed bottom-5 right-5 z-50 flex flex-col items-end gap-3">
      {open && (
        <section
          aria-label="Flowstate AI Chatbot and FAQ"
          className="flex h-[min(520px,calc(100vh-110px))] w-[min(390px,calc(100vw-24px))] flex-col overflow-hidden rounded-2xl border border-[#dce8e3] bg-white shadow-[0_18px_45px_rgba(10,10,10,0.16)]"
        >
          <header className="flex items-center justify-between gap-2 border-b border-[#eceeed] bg-[#f4f8f6] px-4 py-3">
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#267d61] text-white">
                <ChatbotIcon className="h-4.5 w-4.5" />
              </span>
              <div>
                <h2 className="text-xs font-bold text-[#0a0a0a]">Flowstate AI &amp; FAQ</h2>
                <p className="flex items-center gap-1.5 text-[11px] text-[#565b59]">
                  <span
                    className={`inline-block h-1.5 w-1.5 rounded-full ${
                      gwsReady ? "bg-[#267d61]" : "bg-[#6e7471]"
                    }`}
                  />
                  {gwsReady
                    ? `gws CLI (${gwsStatus?.account || "Connected"})`
                    : "Drafts saved locally"}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              <Link
                href="/workspace/agent"
                onClick={() => setOpen(false)}
                className="rounded-md border border-[#d5dbd8] bg-white px-2 py-1 text-[11px] font-semibold text-[#0a0a0a] transition hover:border-[#267d61] hover:text-[#267d61]"
              >
                Full ↗
              </Link>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close AI Chatbot"
                className="flex h-7 w-7 items-center justify-center rounded-md border border-[#d5dbd8] bg-white text-xs font-bold text-[#0a0a0a] transition hover:border-[#0a0a0a]"
              >
                ✕
              </button>
            </div>
          </header>

          <div className="flex gap-1.5 border-b border-[#eceeed] bg-white px-3 py-2">
            <button
              type="button"
              onClick={() => setTab("faq")}
              className={`flex-1 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                tab === "faq"
                  ? "bg-[#267d61] text-white"
                  : "bg-[#f2f5f4] text-[#0a0a0a] hover:bg-[#e3eee9]"
              }`}
            >
              FAQ
            </button>
            <button
              type="button"
              onClick={() => setTab("chat")}
              className={`flex-1 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                tab === "chat"
                  ? "bg-[#267d61] text-white"
                  : "bg-[#f2f5f4] text-[#0a0a0a] hover:bg-[#e3eee9]"
              }`}
            >
              AI Chatbot
            </button>
          </div>

          {tab === "faq" ? (
            <div className="flex-1 overflow-y-auto bg-[#f9fbfa] p-3">
              <p className="mb-2.5 text-[11px] font-medium text-[#565b59]">
                Quick answers about Flowstate &amp; Gmail drafting. Pick any item or switch to AI Chatbot.
              </p>
              <FaqAccordion compact onAskAi={(prompt) => void sendPrompt(prompt)} />
            </div>
          ) : (
            <div className="flex-1 space-y-2.5 overflow-y-auto p-3">
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
                >
                  <div
                    className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed ${
                      msg.role === "user"
                        ? "bg-[#0a0a0a] text-white"
                        : "border border-[#dce8e3] bg-[#f4f8f6] text-[#0a0a0a]"
                    }`}
                  >
                    <p>{msg.text}</p>
                    <div className="mt-1 flex flex-wrap items-center gap-2">
                      {msg.source && (
                        <span className="text-[10px] font-semibold text-[#267d61]">
                          {msg.source}
                        </span>
                      )}
                      {msg.draftSaved && (
                        <Link
                          href="/workspace/inbox"
                          onClick={() => setOpen(false)}
                          className="text-[10px] font-bold text-[#0a0a0a] underline decoration-[#267d61] underline-offset-2 hover:text-[#267d61]"
                        >
                          {msg.draftStatus === "Auto-Replied"
                            ? "View Sent in Inbox →"
                            : "Review & Send →"}
                        </Link>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          <form
            onSubmit={handleSubmit}
            className="flex items-center gap-2 border-t border-[#eceeed] bg-white p-2.5"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              disabled={submitting}
              placeholder="Ask AI or draft an email..."
              className="flex-1 rounded-xl border border-[#d5dbd8] bg-white px-3 py-2 text-xs text-[#0a0a0a] outline-none focus:border-[#267d61] disabled:opacity-60"
            />
            <button
              type="submit"
              disabled={submitting}
              className="ws-btn-teal !min-h-[34px] !px-3 !text-xs shrink-0 disabled:opacity-60"
            >
              {submitting ? "..." : "Send ↑"}
            </button>
          </form>
        </section>
      )}

      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label={open ? "Close AI Chatbot and FAQ" : "Open AI Chatbot and FAQ"}
        aria-expanded={open}
        className="group relative flex h-14 w-14 items-center justify-center rounded-full bg-[#267d61] text-white shadow-[0_10px_28px_rgba(38,125,97,0.38)] transition hover:scale-105 hover:bg-[#1b5e48]"
      >
        {open ? (
          <span className="text-lg font-bold leading-none">✕</span>
        ) : (
          <ChatbotIcon className="h-6 w-6" />
        )}
        {!open && (
          <span className="absolute -left-2 -top-1 rounded-full border border-white bg-[#0a0a0a] px-1.5 py-0.5 text-[9px] font-bold tracking-wide text-white">
            FAQ
          </span>
        )}
      </button>
    </div>
  );
}

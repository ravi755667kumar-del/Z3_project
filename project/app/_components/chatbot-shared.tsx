"use client";

import Image from "next/image";

export interface GwsStatusInfo {
  installed: boolean;
  authenticated: boolean;
  account?: string;
  message: string;
}

/** Renders the vector SVG chatbot logo created from the user's FAB artwork. */
export function ChatbotIcon({ className = "h-8 w-8" }: { className?: string }) {
  return (
    <Image
      src="/chatbot-logo.svg"
      alt=""
      width={124}
      height={120}
      unoptimized
      className={`object-contain select-none ${className}`}
    />
  );
}

/** Renders the animated three-dot typing indicator shown while the chatbot responds. */
export function TypingDots() {
  return (
    <span className="typing-dots" role="status" aria-label="Flowstate AI is typing">
      <span className="typing-dot" />
      <span className="typing-dot" />
      <span className="typing-dot" />
    </span>
  );
}

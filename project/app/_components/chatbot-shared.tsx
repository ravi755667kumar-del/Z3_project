"use client";

import Image from "next/image";

export interface GwsStatusInfo {
  installed: boolean;
  authenticated: boolean;
  account?: string;
  message: string;
}

/** Renders the optimized WebP chatbot logo for the floating FAB button. */
export function ChatbotIcon({ className = "h-8 w-8" }: { className?: string }) {
  return (
    <Image
      src="/chatbot-logo.webp"
      alt=""
      width={186}
      height={180}
      sizes="88px"
      loading="eager"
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

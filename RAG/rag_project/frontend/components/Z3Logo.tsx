import React from "react";

interface Z3LogoProps {
  variant?: "dark" | "light";
  showTagline?: boolean;
  className?: string;
}

export function Z3Logo({
  variant = "dark",
  showTagline = false,
  className = "",
}: Z3LogoProps) {
  const isLight = variant === "light";

  return (
    <span className={`inline-flex items-center gap-2.5 select-none ${className}`}>
      <svg
        width="34"
        height="34"
        viewBox="0 0 36 36"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect
          width="36"
          height="36"
          rx="9"
          fill={isLight ? "#FFFFFF" : "#0B1120"}
        />
        <rect
          x="0.75"
          y="0.75"
          width="34.5"
          height="34.5"
          rx="8.25"
          stroke={isLight ? "rgba(11,17,32,0.12)" : "rgba(255,255,255,0.14)"}
          strokeWidth="1.5"
        />
        {/* Crisp geometric Z */}
        <path
          d="M8.5 11.5H19L9.2 24.5H19.5"
          stroke={isLight ? "#0B1120" : "#FFFFFF"}
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* Precision cobalt 3 arc mark */}
        <path
          d="M21.5 12H26.4C27.5 12 28.2 12.8 28.2 13.8C28.2 15.1 27.1 16 25.8 16H23.6M25.8 16C27.3 16 28.4 17 28.4 18.4C28.4 19.7 27.4 20.6 26.1 20.6H21.5"
          stroke="#2563EB"
          strokeWidth="2.35"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="27.5" cy="24.2" r="1.8" fill="#2563EB" />
      </svg>

      <span className="flex flex-col leading-none">
        <span
          className={`flex items-baseline gap-0.5 text-[20px] font-extrabold tracking-[-0.04em] ${
            isLight ? "text-white" : "text-[#0b1120]"
          }`}
        >
          <span>Z</span>
          <span className="text-[#2563eb]">3</span>
        </span>
        {showTagline ? (
          <span
            className={`mt-0.5 font-mono text-[9px] font-medium uppercase tracking-[0.2em] ${
              isLight ? "text-slate-400" : "text-slate-500"
            }`}
          >
            RAG Labs
          </span>
        ) : null}
      </span>
    </span>
  );
}

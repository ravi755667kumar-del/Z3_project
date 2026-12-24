import type { Metadata } from "next";
import { Plus_Jakarta_Sans, JetBrains_Mono } from "next/font/google";
import "./globals.css";

const plusJakartaSans = Plus_Jakarta_Sans({
  variable: "--font-plus-jakarta",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
});

const jetBrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
});

export const metadata: Metadata = {
  title: "Z3 — Enterprise AI & RAG Engineering",
  description:
    "Z3 builds grounded retrieval-augmented generation (RAG) systems, enterprise knowledge platforms, and production AI software with verifiable precision.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${plusJakartaSans.variable} ${jetBrainsMono.variable} scroll-smooth antialiased`}
    >
      <body className="min-h-screen bg-[#fafbfc] font-sans text-[#0b1120] selection:bg-[#1d4ed8]/15 selection:text-[#1e3a8a]">
        {children}
      </body>
    </html>
  );
}

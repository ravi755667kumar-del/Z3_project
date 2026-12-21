import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { ChatbotWidget } from "./_components/ChatbotWidget";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Flowstate — AI Agents for Your Workday",
  description:
    "AI agents that connect Gmail, Google Meet, Drive, Sheets, and Calendar, with precision-built automation and data insights.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        {children}
        <ChatbotWidget />
      </body>
    </html>
  );
}

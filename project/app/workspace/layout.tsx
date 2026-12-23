import type { Metadata } from "next";
import { ChatbotWidget } from "../_components/ChatbotWidget";
import { WorkspaceShell } from "./_components/WorkspaceShell";

export const metadata: Metadata = {
  title: "Workspace — Flowstate AI",
  description:
    "Flowstate AI workspace connecting Overview, History, Inbox, Calendar, Meet, Docs, Drive, Analytics, Integrations, and Settings.",
};

export default function WorkspaceLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <WorkspaceShell>{children}</WorkspaceShell>
      <ChatbotWidget />
    </>
  );
}

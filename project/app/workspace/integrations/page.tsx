"use client";

import { useEffect, useState } from "react";
import { WorkspaceMark } from "../../_components/WorkspaceMark";

interface IntegrationItem {
  id: string;
  name: string;
  category: "Google Workspace" | "Business Stack";
  description: string;
  connected: boolean;
  googleKind?: string;
  badgeText?: string;
}

interface GwsStatusInfo {
  installed: boolean;
  authenticated: boolean;
  account?: string;
  message: string;
}

const initialIntegrations: IntegrationItem[] = [
  {
    id: "gmail",
    name: "Gmail (gws CLI)",
    category: "Google Workspace",
    description: "Save AI drafts first and send emails via Google Workspace CLI.",
    connected: false,
    googleKind: "gmail",
  },
  {
    id: "meet",
    name: "Google Meet",
    category: "Google Workspace",
    description: "Capture meeting summaries and sync follow-up action items.",
    connected: false,
    googleKind: "meet",
  },
  {
    id: "drive",
    name: "Google Drive",
    category: "Google Workspace",
    description: "Organize proposals, decks, and transcripts automatically.",
    connected: false,
    googleKind: "drive",
  },
  {
    id: "sheets",
    name: "Google Sheets",
    category: "Google Workspace",
    description: "Keep weekly performance and KPI spreadsheets continuously synced.",
    connected: false,
    googleKind: "sheets",
  },
  {
    id: "calendar",
    name: "Google Calendar",
    category: "Google Workspace",
    description: "Optimize meeting blocks and protect deep work time.",
    connected: false,
    googleKind: "calendar",
  },
  {
    id: "shopify",
    name: "Shopify",
    category: "Business Stack",
    description: "Stream order volume and storefront metrics into daily digests.",
    connected: true,
    badgeText: "S",
  },
  {
    id: "github",
    name: "GitHub",
    category: "Business Stack",
    description: "Track engineering sprint velocity and release notes.",
    connected: true,
    badgeText: "G",
  },
  {
    id: "slack",
    name: "Slack",
    category: "Business Stack",
    description: "Deliver crisp agent briefings directly to team channels.",
    connected: false,
    badgeText: "#",
  },
  {
    id: "zendesk",
    name: "Zendesk",
    category: "Business Stack",
    description: "Monitor customer escalations and response SLA signals.",
    connected: true,
    badgeText: "Z",
  },
];

export default function IntegrationsPage() {
  const [items, setItems] = useState(initialIntegrations);
  const [category, setCategory] = useState<"All" | "Google Workspace" | "Business Stack">("All");
  const [gwsStatus, setGwsStatus] = useState<GwsStatusInfo | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/integrations")
      .then((res) => (res.ok ? res.json() : null))
      .then(
        (
          data: {
            gwsStatus?: GwsStatusInfo;
            pausedIntegrations?: string[];
          } | null
        ) => {
          if (!active || !data) return;
          if (data.gwsStatus) setGwsStatus(data.gwsStatus);
          const paused = new Set(data.pausedIntegrations ?? []);
          const gwsReady = Boolean(
            data.gwsStatus?.installed && data.gwsStatus?.authenticated
          );
          setItems((prev) =>
            prev.map((item) => {
              if (item.category === "Google Workspace") {
                return { ...item, connected: gwsReady && !paused.has(item.id) };
              }
              return { ...item, connected: !paused.has(item.id) };
            })
          );
        }
      )
      .catch(() => undefined);

    return () => {
      active = false;
    };
  }, []);

  async function toggleConnection(item: IntegrationItem) {
    setNotice(null);
    if (
      item.category === "Google Workspace" &&
      !item.connected &&
      (!gwsStatus?.installed || !gwsStatus?.authenticated)
    ) {
      setNotice(
        gwsStatus?.message ||
          "Install gws (`npm install -g @googleworkspace/cli`) and run `gws auth login` in your terminal to connect Google Workspace."
      );
      return;
    }

    const nextConnected = !item.connected;
    setItems((prev) =>
      prev.map((entry) =>
        entry.id === item.id ? { ...entry, connected: nextConnected } : entry
      )
    );

    await fetch("/api/integrations", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: item.id, connected: nextConnected }),
    }).catch(() => undefined);
  }

  const visible = items.filter((item) =>
    category === "All" ? true : item.category === category
  );

  return (
    <div className="space-y-6">
      <div className="ws-card flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {(["All", "Google Workspace", "Business Stack"] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setCategory(tab)}
              className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
                category === tab
                  ? "bg-[#267d61] text-white"
                  : "bg-[#f2f5f4] text-[#0a0a0a] hover:bg-[#e3eee9]"
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {gwsStatus && (
            <span
              className={
                gwsStatus.installed && gwsStatus.authenticated
                  ? "ws-pill"
                  : "ws-pill ws-pill-dark"
              }
            >
              {gwsStatus.installed && gwsStatus.authenticated
                ? `gws CLI: ${gwsStatus.account || "Authenticated"}`
                : "gws CLI: Setup Needed"}
            </span>
          )}
          <span className="ws-pill">
            {items.filter((i) => i.connected).length} of {items.length} active
          </span>
        </div>
      </div>

      {notice && (
        <div className="ws-card border-[#dce8e3] bg-[#f4f8f6] text-xs font-medium text-[#0a0a0a]">
          {notice}
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {visible.map((item) => (
          <article key={item.id} className="ws-card flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#e4e7e6] bg-white p-2">
                  {item.googleKind ? (
                    <WorkspaceMark kind={item.googleKind} />
                  ) : (
                    <span className="text-sm font-bold text-[#0a0a0a]">{item.badgeText}</span>
                  )}
                </span>
                <span className={item.connected ? "ws-pill" : "ws-pill ws-pill-dark"}>
                  {item.connected ? "Connected" : "Disconnected"}
                </span>
              </div>
              <h2 className="mt-3 text-base font-bold text-[#0a0a0a]">{item.name}</h2>
              <p className="mt-1 text-xs leading-relaxed text-[#565b59]">{item.description}</p>
            </div>

            <button
              type="button"
              onClick={() => void toggleConnection(item)}
              className={`${item.connected ? "ws-btn-outline" : "ws-btn-teal"} mt-5 w-full`}
            >
              {item.connected ? "Pause Integration" : "Connect App"}
            </button>
          </article>
        ))}
      </div>
    </div>
  );
}

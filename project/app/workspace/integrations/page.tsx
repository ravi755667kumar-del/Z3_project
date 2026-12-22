"use client";

import { useEffect, useState } from "react";
import { WorkspaceMark } from "../../_components/WorkspaceMark";

interface IntegrationItem {
  id: string;
  name: string;
  description: string;
  connected: boolean;
  googleKind: string;
}

interface GwsStatusInfo {
  installed: boolean;
  authenticated: boolean;
  account?: string;
  services?: {
    gmail: boolean;
    calendar: boolean;
    docs: boolean;
    drive: boolean;
    meet: boolean;
  };
  message: string;
}

const initialIntegrations: IntegrationItem[] = [
  {
    id: "gmail",
    name: "Gmail (gws CLI)",
    description: "Save AI drafts first and send emails via Google Workspace CLI.",
    connected: false,
    googleKind: "gmail",
  },
  {
    id: "calendar",
    name: "Google Calendar (gws CLI)",
    description: "Read upcoming schedules and create Calendar events automatically.",
    connected: false,
    googleKind: "calendar",
  },
  {
    id: "meet",
    name: "Google Meet (gws CLI)",
    description: "Create instant Meet rooms and attach Meet links to Calendar events.",
    connected: false,
    googleKind: "meet",
  },
  {
    id: "docs",
    name: "Google Docs (gws CLI)",
    description: "Create and write meeting notes, briefs, and proposals in Google Docs.",
    connected: false,
    googleKind: "docs",
  },
  {
    id: "drive",
    name: "Google Drive",
    description: "Index and search Docs, proposals, and workspace files automatically.",
    connected: false,
    googleKind: "drive",
  },
  {
    id: "sheets",
    name: "Google Sheets",
    description: "Keep weekly performance and KPI spreadsheets continuously synced.",
    connected: false,
    googleKind: "sheets",
  },
];

function isServiceAuthorized(
  id: string,
  services?: GwsStatusInfo["services"]
): boolean {
  if (!services) return false;
  if (id === "gmail") return services.gmail;
  if (id === "calendar") return services.calendar;
  if (id === "meet") return services.meet;
  if (id === "docs") return services.docs;
  if (id === "drive") return services.drive;
  return false;
}

export default function IntegrationsPage() {
  const [items, setItems] = useState(initialIntegrations);
  const [gwsStatus, setGwsStatus] = useState<GwsStatusInfo | null>(null);
  const [loginCommand, setLoginCommand] = useState<string>("");
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/integrations")
      .then((res) => (res.ok ? res.json() : null))
      .then(
        (
          data: {
            gwsStatus?: GwsStatusInfo;
            loginCommand?: string;
            pausedIntegrations?: string[];
          } | null
        ) => {
          if (!active || !data) return;
          if (data.gwsStatus) setGwsStatus(data.gwsStatus);
          if (data.loginCommand) setLoginCommand(data.loginCommand);
          const paused = new Set(data.pausedIntegrations ?? []);
          const gwsAuthed = Boolean(
            data.gwsStatus?.installed && data.gwsStatus?.authenticated
          );
          setItems((prev) =>
            prev.map((item) => {
              const scoped = isServiceAuthorized(item.id, data.gwsStatus?.services);
              return { ...item, connected: gwsAuthed && scoped && !paused.has(item.id) };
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
      !item.connected &&
      (!gwsStatus?.installed ||
        !gwsStatus?.authenticated ||
        !isServiceAuthorized(item.id, gwsStatus?.services))
    ) {
      setNotice(
        `Authorize ${item.name} in gws CLI by running: ${
          loginCommand || "gws auth login"
        }`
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

  return (
    <div className="space-y-6">
      <div className="ws-card flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="ws-kicker">GOOGLE WORKSPACE</span>
          <h2 className="mt-1 text-base font-bold text-[#0a0a0a]">
            Connected Workspace Apps
          </h2>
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
          <code className="break-all">{notice}</code>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {items.map((item) => (
          <article key={item.id} className="ws-card flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#e4e7e6] bg-white p-2">
                  <WorkspaceMark kind={item.googleKind} />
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

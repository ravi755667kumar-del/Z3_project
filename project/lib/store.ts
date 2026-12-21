import { promises as fs } from "node:fs";
import path from "node:path";

export type AutonomyMode = "review" | "balanced" | "auto";
export type EmailStatus = "Needs Review" | "Auto-Replied";

export interface EmailThreadRecord {
  id: string;
  to: string;
  sender: string;
  subject: string;
  snippet: string;
  time: string;
  status: EmailStatus;
  draft: string;
  gmailDraftId?: string;
  gmailMessageId?: string;
  syncState: "gws-synced" | "local-only";
  createdAt: string;
  sentAt?: string;
}

export interface WorkspaceSettingsRecord {
  autonomy: AutonomyMode;
  dailyDigest: boolean;
  meetingNotes: boolean;
}

export interface FlowstateData {
  threads: EmailThreadRecord[];
  settings: WorkspaceSettingsRecord;
  pausedIntegrations: string[];
}

const DATA_FILE_PATH = path.join(process.cwd(), ".flowstate-data.json");

const defaultData: FlowstateData = {
  threads: [
    {
      id: "e1",
      to: "maya@northstar.example",
      sender: "Maya Lin · Northstar",
      subject: "Q4 Enterprise Renewal & Seat Expansion",
      snippet: "Can we add 12 seats before Friday and confirm annual billing terms?",
      time: "9:38 AM",
      status: "Needs Review",
      draft:
        "Hi Maya — happy to add 12 seats on your existing annual rate effective today. I've attached the updated order summary from Drive; let me know if you'd like me to finalize it before Friday.",
      syncState: "local-only",
      createdAt: "2026-12-20T04:08:00.000Z",
    },
    {
      id: "e2",
      to: "daniel@apexlabs.example",
      sender: "Daniel Brooks · Apex Labs",
      subject: "Kickoff Agenda for Thursday Sync",
      snippet: "Sharing our milestones for the automation rollout...",
      time: "9:12 AM",
      status: "Needs Review",
      draft:
        "Thanks Daniel! I've added these milestones to Thursday's Google Meet doc and confirmed everyone on Calendar. Looking forward to kicking off.",
      syncState: "local-only",
      createdAt: "2026-12-20T03:42:00.000Z",
    },
    {
      id: "e3",
      to: "hannah@ops.example",
      sender: "Hannah Chen · Ops",
      subject: "Weekly KPI Sheet Permissions",
      snippet: "Confirmed viewer access for the finance team.",
      time: "8:50 AM",
      status: "Auto-Replied",
      draft:
        "All set Hannah — viewer access is enabled on the Weekly Performance sheet and synced with the Monday digest.",
      syncState: "local-only",
      createdAt: "2026-12-20T03:20:00.000Z",
      sentAt: "2026-12-20T03:25:00.000Z",
    },
    {
      id: "e4",
      to: "lucas@design.example",
      sender: "Lucas Meyer · Design",
      subject: "Brand Assets Folder Link",
      snippet: "Where did the updated SVG marks move?",
      time: "Yesterday",
      status: "Auto-Replied",
      draft:
        "Hi Lucas, I shared the updated Google Drive folder ('Flowstate Brand / 2026') directly with your workspace email.",
      syncState: "local-only",
      createdAt: "2026-12-19T12:00:00.000Z",
      sentAt: "2026-12-19T12:05:00.000Z",
    },
  ],
  settings: {
    autonomy: "review",
    dailyDigest: true,
    meetingNotes: true,
  },
  pausedIntegrations: ["slack"],
};

let writeQueue: Promise<unknown> = Promise.resolve();

function cloneDefaults(): FlowstateData {
  return JSON.parse(JSON.stringify(defaultData)) as FlowstateData;
}

/** Reads persisted Flowstate drafts, settings, and integration pauses from disk. */
export async function readFlowstateData(): Promise<FlowstateData> {
  try {
    const raw = await fs.readFile(DATA_FILE_PATH, "utf8");
    const parsed = JSON.parse(raw) as Partial<FlowstateData>;
    const defaults = cloneDefaults();
    return {
      threads: Array.isArray(parsed.threads) ? parsed.threads : defaults.threads,
      settings: parsed.settings
        ? { ...defaults.settings, ...parsed.settings }
        : defaults.settings,
      pausedIntegrations: Array.isArray(parsed.pausedIntegrations)
        ? parsed.pausedIntegrations
        : defaults.pausedIntegrations,
    };
  } catch {
    return cloneDefaults();
  }
}

/** Serializes read-modify-write updates to `.flowstate-data.json`. */
export async function updateFlowstateData(
  updater: (current: FlowstateData) => FlowstateData | Promise<FlowstateData>
): Promise<FlowstateData> {
  const next = writeQueue.then(async () => {
    const current = await readFlowstateData();
    const updated = await updater(current);
    await fs.writeFile(DATA_FILE_PATH, JSON.stringify(updated, null, 2), "utf8");
    return updated;
  });

  writeQueue = next.catch(() => undefined);
  return next;
}

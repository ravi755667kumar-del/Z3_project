import { promises as fs } from "node:fs";
import path from "node:path";
import { getStorageMode, getSupabaseAdmin, type StorageMode } from "@/lib/supabase";

export type { StorageMode };
export { getStorageMode };

export type AutonomyMode = "review" | "balanced" | "auto";
export type EmailStatus = "Needs Review" | "Auto-Replied";
export type HistoryService =
  | "gmail"
  | "calendar"
  | "meet"
  | "docs"
  | "agent"
  | "settings";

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

export interface CalendarEventRecord {
  id: string;
  time: string;
  title: string;
  platform: string;
  notes: string;
  status: string;
  meetLink?: string;
  htmlLink?: string;
  startIso?: string;
  endIso?: string;
  attendees?: string[];
  booked?: boolean;
  bookedAt?: string;
  syncState: "gws-synced" | "local-only";
}

export interface DocRecord {
  id: string;
  name: string;
  folder: string;
  updated: string;
  summary: string;
  webViewLink?: string;
  syncState: "gws-synced" | "local-only";
}

export interface MeetSpaceRecord {
  id: string;
  meetingUri: string;
  meetingCode: string;
  createdAt: string;
}

export interface WorkspaceSettingsRecord {
  autonomy: AutonomyMode;
  dailyDigest: boolean;
  meetingNotes: boolean;
}

export interface ActivityHistoryRecord {
  id: string;
  service: HistoryService;
  action: string;
  title: string;
  detail: string;
  status: string;
  linkUrl?: string;
  metadata?: Record<string, unknown>;
  createdAt: string;
}

export interface FlowstateData {
  threads: EmailThreadRecord[];
  calendarEvents: CalendarEventRecord[];
  docs: DocRecord[];
  meetSpaces: MeetSpaceRecord[];
  activityHistory: ActivityHistoryRecord[];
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
  calendarEvents: [
    {
      id: "c1",
      time: "9:30 AM – 10:00 AM",
      title: "Design & Product Sync",
      platform: "Google Meet",
      notes: "Notes & 5 action items synced to Docs",
      status: "Completed",
      syncState: "local-only",
    },
    {
      id: "c2",
      time: "11:00 AM – 12:30 PM",
      title: "Deep Work · Q4 Automation Specs",
      platform: "Focus Block",
      notes: "Protected by Flowstate Calendar Agent",
      status: "In Progress",
      syncState: "local-only",
    },
    {
      id: "c3",
      time: "2:30 PM – 3:00 PM",
      title: "1:1 with Maya Lin",
      platform: "Google Meet",
      notes: "Prep brief attached automatically",
      status: "Upcoming",
      syncState: "local-only",
    },
  ],
  docs: [
    {
      id: "d1",
      name: "Q4 Enterprise Renewal Proposal",
      folder: "Proposals",
      updated: "2 mins ago",
      summary: "Updated pricing table for 12 additional Northstar seats.",
      syncState: "local-only",
    },
    {
      id: "d2",
      name: "Design & Product Sync — Meeting Notes",
      folder: "Meeting Notes",
      updated: "28 mins ago",
      summary: "Auto-captured transcript summary and 5 owner action items.",
      syncState: "local-only",
    },
    {
      id: "d3",
      name: "Weekly Revenue & Growth Report",
      folder: "Reports",
      updated: "1 hour ago",
      summary: "Exported Matplotlib charts showing +18.6% weekly growth.",
      syncState: "local-only",
    },
  ],
  meetSpaces: [],
  activityHistory: [],
  settings: {
    autonomy: "review",
    dailyDigest: true,
    meetingNotes: true,
  },
  pausedIntegrations: [],
};

let writeQueue: Promise<unknown> = Promise.resolve();

function cloneDefaults(): FlowstateData {
  return JSON.parse(JSON.stringify(defaultData)) as FlowstateData;
}

/* ---------- Snake-case DB row mappers ---------- */

interface ThreadRow {
  id: string;
  to_email: string;
  sender: string;
  subject: string;
  snippet: string;
  time_label: string;
  status: EmailStatus;
  draft: string;
  gmail_draft_id: string | null;
  gmail_message_id: string | null;
  sync_state: "gws-synced" | "local-only";
  created_at: string;
  sent_at: string | null;
}

interface CalendarRow {
  id: string;
  time_label: string;
  title: string;
  platform: string;
  notes: string;
  status: string;
  meet_link: string | null;
  html_link: string | null;
  start_iso: string | null;
  end_iso: string | null;
  attendees: string[] | null;
  booked: boolean | null;
  booked_at: string | null;
  sync_state: "gws-synced" | "local-only";
}

interface DocRow {
  id: string;
  name: string;
  folder: string;
  updated_label: string;
  summary: string;
  web_view_link: string | null;
  sync_state: "gws-synced" | "local-only";
}

interface MeetSpaceRow {
  id: string;
  meeting_uri: string;
  meeting_code: string;
  created_at: string;
}

interface SettingsRow {
  id: string;
  autonomy: AutonomyMode;
  daily_digest: boolean;
  meeting_notes: boolean;
  paused_integrations: string[] | null;
}

interface HistoryRow {
  id: string;
  service: HistoryService;
  action: string;
  title: string;
  detail: string;
  status: string;
  link_url: string | null;
  metadata: Record<string, unknown> | null;
  created_at: string;
}

function mapThreadFromRow(row: ThreadRow): EmailThreadRecord {
  return {
    id: row.id,
    to: row.to_email ?? "",
    sender: row.sender ?? "",
    subject: row.subject ?? "",
    snippet: row.snippet ?? "",
    time: row.time_label ?? "",
    status: row.status,
    draft: row.draft ?? "",
    gmailDraftId: row.gmail_draft_id ?? undefined,
    gmailMessageId: row.gmail_message_id ?? undefined,
    syncState: row.sync_state ?? "local-only",
    createdAt: row.created_at,
    sentAt: row.sent_at ?? undefined,
  };
}

function mapThreadToRow(item: EmailThreadRecord): ThreadRow {
  return {
    id: item.id,
    to_email: item.to ?? "",
    sender: item.sender ?? "",
    subject: item.subject ?? "",
    snippet: item.snippet ?? "",
    time_label: item.time ?? "",
    status: item.status,
    draft: item.draft ?? "",
    gmail_draft_id: item.gmailDraftId ?? null,
    gmail_message_id: item.gmailMessageId ?? null,
    sync_state: item.syncState,
    created_at: item.createdAt,
    sent_at: item.sentAt ?? null,
  };
}

function mapCalendarFromRow(row: CalendarRow): CalendarEventRecord {
  return {
    id: row.id,
    time: row.time_label ?? "",
    title: row.title ?? "",
    platform: row.platform ?? "",
    notes: row.notes ?? "",
    status: row.status ?? "Upcoming",
    meetLink: row.meet_link ?? undefined,
    htmlLink: row.html_link ?? undefined,
    startIso: row.start_iso ?? undefined,
    endIso: row.end_iso ?? undefined,
    attendees: row.attendees ?? [],
    booked: Boolean(row.booked),
    bookedAt: row.booked_at ?? undefined,
    syncState: row.sync_state ?? "local-only",
  };
}

function mapCalendarToRow(item: CalendarEventRecord): CalendarRow {
  return {
    id: item.id,
    time_label: item.time ?? "",
    title: item.title ?? "",
    platform: item.platform ?? "",
    notes: item.notes ?? "",
    status: item.status ?? "Upcoming",
    meet_link: item.meetLink ?? null,
    html_link: item.htmlLink ?? null,
    start_iso: item.startIso ?? null,
    end_iso: item.endIso ?? null,
    attendees: item.attendees ?? [],
    booked: Boolean(item.booked),
    booked_at: item.bookedAt ?? null,
    sync_state: item.syncState,
  };
}

function mapDocFromRow(row: DocRow): DocRecord {
  return {
    id: row.id,
    name: row.name ?? "",
    folder: row.folder ?? "Google Docs",
    updated: row.updated_label ?? "",
    summary: row.summary ?? "",
    webViewLink: row.web_view_link ?? undefined,
    syncState: row.sync_state ?? "local-only",
  };
}

function mapDocToRow(item: DocRecord): DocRow {
  return {
    id: item.id,
    name: item.name ?? "",
    folder: item.folder ?? "Google Docs",
    updated_label: item.updated ?? "",
    summary: item.summary ?? "",
    web_view_link: item.webViewLink ?? null,
    sync_state: item.syncState,
  };
}

function mapMeetFromRow(row: MeetSpaceRow): MeetSpaceRecord {
  return {
    id: row.id,
    meetingUri: row.meeting_uri,
    meetingCode: row.meeting_code ?? "",
    createdAt: row.created_at,
  };
}

function mapMeetToRow(item: MeetSpaceRecord): MeetSpaceRow {
  return {
    id: item.id,
    meeting_uri: item.meetingUri,
    meeting_code: item.meetingCode ?? "",
    created_at: item.createdAt,
  };
}

function mapHistoryFromRow(row: HistoryRow): ActivityHistoryRecord {
  return {
    id: row.id,
    service: row.service,
    action: row.action,
    title: row.title,
    detail: row.detail ?? "",
    status: row.status ?? "completed",
    linkUrl: row.link_url ?? undefined,
    metadata: row.metadata ?? {},
    createdAt: row.created_at,
  };
}

function mapHistoryToRow(item: ActivityHistoryRecord): HistoryRow {
  return {
    id: item.id,
    service: item.service,
    action: item.action,
    title: item.title,
    detail: item.detail ?? "",
    status: item.status ?? "completed",
    link_url: item.linkUrl ?? null,
    metadata: item.metadata ?? {},
    created_at: item.createdAt,
  };
}

/* ---------- Local JSON helpers ---------- */

async function readLocalData(): Promise<FlowstateData> {
  try {
    const raw = await fs.readFile(DATA_FILE_PATH, "utf8");
    const parsed = JSON.parse(raw) as Partial<FlowstateData>;
    const defaults = cloneDefaults();
    return {
      threads: Array.isArray(parsed.threads) ? parsed.threads : defaults.threads,
      calendarEvents: Array.isArray(parsed.calendarEvents)
        ? parsed.calendarEvents
        : defaults.calendarEvents,
      docs: Array.isArray(parsed.docs) ? parsed.docs : defaults.docs,
      meetSpaces: Array.isArray(parsed.meetSpaces)
        ? parsed.meetSpaces
        : defaults.meetSpaces,
      activityHistory: Array.isArray(parsed.activityHistory)
        ? parsed.activityHistory
        : defaults.activityHistory,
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

async function writeLocalData(updated: FlowstateData): Promise<void> {
  await fs.writeFile(DATA_FILE_PATH, JSON.stringify(updated, null, 2), "utf8");
}

/* ---------- Supabase helpers ---------- */

async function readSupabaseData(): Promise<FlowstateData | null> {
  const supabase = getSupabaseAdmin();
  if (!supabase) return null;

  try {
    const [threadsRes, calRes, docsRes, meetRes, histRes, settingsRes] =
      await Promise.all([
        supabase
          .from("email_threads")
          .select("*")
          .order("created_at", { ascending: false }),
        supabase
          .from("calendar_events")
          .select("*")
          .order("booked_at", { ascending: false, nullsFirst: false }),
        supabase.from("workspace_docs").select("*"),
        supabase
          .from("meet_spaces")
          .select("*")
          .order("created_at", { ascending: false }),
        supabase
          .from("activity_history")
          .select("*")
          .order("created_at", { ascending: false })
          .limit(200),
        supabase
          .from("workspace_settings")
          .select("*")
          .eq("id", "default")
          .maybeSingle(),
      ]);

    if (
      threadsRes.error ||
      calRes.error ||
      docsRes.error ||
      meetRes.error ||
      histRes.error ||
      settingsRes.error
    ) {
      console.error("Supabase read error:", {
        threads: threadsRes.error?.message,
        calendar: calRes.error?.message,
        docs: docsRes.error?.message,
        meet: meetRes.error?.message,
        history: histRes.error?.message,
        settings: settingsRes.error?.message,
      });
      return null;
    }

    const defaults = cloneDefaults();
    const settingsRow = settingsRes.data as SettingsRow | null;

    return {
      threads: (threadsRes.data as ThreadRow[] | null)?.map(mapThreadFromRow) ?? [],
      calendarEvents:
        (calRes.data as CalendarRow[] | null)?.map(mapCalendarFromRow) ?? [],
      docs: (docsRes.data as DocRow[] | null)?.map(mapDocFromRow) ?? [],
      meetSpaces:
        (meetRes.data as MeetSpaceRow[] | null)?.map(mapMeetFromRow) ?? [],
      activityHistory:
        (histRes.data as HistoryRow[] | null)?.map(mapHistoryFromRow) ?? [],
      settings: settingsRow
        ? {
            autonomy: settingsRow.autonomy,
            dailyDigest: settingsRow.daily_digest,
            meetingNotes: settingsRow.meeting_notes,
          }
        : defaults.settings,
      pausedIntegrations: settingsRow?.paused_integrations ?? defaults.pausedIntegrations,
    };
  } catch (err) {
    console.error("Supabase read failed:", err);
    return null;
  }
}

async function writeSupabaseData(
  prev: FlowstateData,
  next: FlowstateData
): Promise<boolean> {
  const supabase = getSupabaseAdmin();
  if (!supabase) return false;

  const ops: Array<PromiseLike<{ error: { message: string } | null }>> = [];

  if (JSON.stringify(prev.threads) !== JSON.stringify(next.threads) && next.threads.length > 0) {
    ops.push(
      supabase
        .from("email_threads")
        .upsert(next.threads.map(mapThreadToRow), { onConflict: "id" })
    );
  }
  if (
    JSON.stringify(prev.calendarEvents) !== JSON.stringify(next.calendarEvents) &&
    next.calendarEvents.length > 0
  ) {
    ops.push(
      supabase
        .from("calendar_events")
        .upsert(next.calendarEvents.map(mapCalendarToRow), { onConflict: "id" })
    );
  }
  if (JSON.stringify(prev.docs) !== JSON.stringify(next.docs) && next.docs.length > 0) {
    ops.push(
      supabase
        .from("workspace_docs")
        .upsert(next.docs.map(mapDocToRow), { onConflict: "id" })
    );
  }
  if (
    JSON.stringify(prev.meetSpaces) !== JSON.stringify(next.meetSpaces) &&
    next.meetSpaces.length > 0
  ) {
    ops.push(
      supabase
        .from("meet_spaces")
        .upsert(next.meetSpaces.map(mapMeetToRow), { onConflict: "id" })
    );
  }
  if (
    JSON.stringify(prev.activityHistory) !== JSON.stringify(next.activityHistory) &&
    next.activityHistory.length > 0
  ) {
    ops.push(
      supabase
        .from("activity_history")
        .upsert(next.activityHistory.map(mapHistoryToRow), { onConflict: "id" })
    );
  }
  if (
    JSON.stringify(prev.settings) !== JSON.stringify(next.settings) ||
    JSON.stringify(prev.pausedIntegrations) !== JSON.stringify(next.pausedIntegrations)
  ) {
    ops.push(
      supabase.from("workspace_settings").upsert(
        {
          id: "default",
          autonomy: next.settings.autonomy,
          daily_digest: next.settings.dailyDigest,
          meeting_notes: next.settings.meetingNotes,
          paused_integrations: next.pausedIntegrations,
        },
        { onConflict: "id" }
      )
    );
  }

  if (ops.length === 0) return true;

  try {
    const results = await Promise.all(ops);
    const failed = results.find((r) => r.error);
    if (failed?.error) {
      console.error("Supabase write error:", failed.error.message);
      return false;
    }
    return true;
  } catch (err) {
    console.error("Supabase write failed:", err);
    return false;
  }
}

/* ---------- Public Store API ---------- */

/** Reads Flowstate workspace state from Supabase when configured, else local JSON. */
export async function readFlowstateData(): Promise<FlowstateData> {
  if (getStorageMode() === "supabase") {
    const remote = await readSupabaseData();
    if (remote) return remote;
  }
  return readLocalData();
}

/** Serializes read-modify-write updates to Supabase (when configured) or local JSON. */
export async function updateFlowstateData(
  updater: (current: FlowstateData) => FlowstateData | Promise<FlowstateData>
): Promise<FlowstateData> {
  const next = writeQueue.then(async () => {
    const current = await readFlowstateData();
    const updated = await updater(current);
    if (getStorageMode() === "supabase") {
      const ok = await writeSupabaseData(current, updated);
      if (ok) return updated;
    }
    await writeLocalData(updated);
    return updated;
  });

  writeQueue = next.catch(() => undefined);
  return next;
}

export interface NewActivityInput {
  service: HistoryService;
  action: string;
  title: string;
  detail?: string;
  status?: string;
  linkUrl?: string;
  metadata?: Record<string, unknown>;
}

/** Appends a timestamped workspace history entry into Supabase (or local fallback). */
export async function recordActivityHistory(
  input: NewActivityInput
): Promise<ActivityHistoryRecord> {
  const now = new Date();
  const entry: ActivityHistoryRecord = {
    id: `hist-${now.getTime()}-${Math.random().toString(36).slice(2, 7)}`,
    service: input.service,
    action: input.action,
    title: input.title,
    detail: input.detail ?? "",
    status: input.status ?? "completed",
    linkUrl: input.linkUrl,
    metadata: input.metadata ?? {},
    createdAt: now.toISOString(),
  };

  const supabase = getSupabaseAdmin();
  if (supabase) {
    const { error } = await supabase
      .from("activity_history")
      .insert(mapHistoryToRow(entry));
    if (!error) return entry;
    console.error("Supabase activity_history insert error:", error.message);
  }

  await updateFlowstateData((current) => ({
    ...current,
    activityHistory: [entry, ...current.activityHistory].slice(0, 300),
  }));

  return entry;
}

function toLocalDateKey(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** Lists chronological activity history filtered by service, YYYY-MM-DD date, and keyword. */
export async function listActivityHistory(options?: {
  service?: "all" | HistoryService;
  date?: string;
  q?: string;
  limit?: number;
}): Promise<{
  items: ActivityHistoryRecord[];
  storageMode: StorageMode;
  error: string | null;
}> {
  const limit = Math.min(Math.max(options?.limit ?? 100, 1), 300);
  const service = options?.service && options.service !== "all" ? options.service : undefined;
  const dateFilter = options?.date?.trim() || "";
  const qLower = options?.q?.trim().toLowerCase() || "";

  let items: ActivityHistoryRecord[] = [];
  let storageMode: StorageMode = getStorageMode();
  let error: string | null = null;

  const supabase = getSupabaseAdmin();
  if (supabase) {
    let query = supabase
      .from("activity_history")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(limit);

    if (service) {
      query = query.eq("service", service);
    }
    if (dateFilter) {
      const target = new Date(`${dateFilter}T00:00:00.000Z`);
      if (!Number.isNaN(target.getTime())) {
        const minIso = new Date(target.getTime() - 24 * 60 * 60 * 1000).toISOString();
        const maxIso = new Date(target.getTime() + 48 * 60 * 60 * 1000).toISOString();
        query = query.gte("created_at", minIso).lte("created_at", maxIso);
      }
    }

    const res = await query;
    if (res.error) {
      error = `Supabase query error: ${res.error.message}`;
      storageMode = "local";
      const local = await readLocalData();
      items = local.activityHistory;
    } else {
      items = (res.data as HistoryRow[] | null)?.map(mapHistoryFromRow) ?? [];
    }
  } else {
    const local = await readLocalData();
    items = local.activityHistory;
  }

  const filtered = items
    .filter((item) => (!service ? true : item.service === service))
    .filter((item) => (!dateFilter ? true : toLocalDateKey(item.createdAt) === dateFilter))
    .filter((item) => {
      if (!qLower) return true;
      return (
        item.title.toLowerCase().includes(qLower) ||
        item.detail.toLowerCase().includes(qLower) ||
        item.action.toLowerCase().includes(qLower) ||
        item.service.toLowerCase().includes(qLower)
      );
    })
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, limit);

  return { items: filtered, storageMode, error };
}

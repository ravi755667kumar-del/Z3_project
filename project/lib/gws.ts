import { execFile } from "node:child_process";
import os from "node:os";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);

export type GwsErrorCode =
  | "CLI_NOT_INSTALLED"
  | "NOT_AUTHENTICATED"
  | "COMMAND_FAILED";

export class GwsError extends Error {
  code: GwsErrorCode;
  details?: string;

  constructor(code: GwsErrorCode, message: string, details?: string) {
    super(message);
    this.name = "GwsError";
    this.code = code;
    this.details = details;
  }
}

export interface GwsServiceFlags {
  gmail: boolean;
  gmailRead: boolean;
  calendar: boolean;
  docs: boolean;
  drive: boolean;
  meet: boolean;
}

export interface GwsAuthStatus {
  installed: boolean;
  authenticated: boolean;
  account?: string;
  scopes?: string[];
  services?: GwsServiceFlags;
  message: string;
}

export const GWS_FULL_LOGIN_COMMAND =
  "gws auth login --scopes https://www.googleapis.com/auth/gmail.compose,https://www.googleapis.com/auth/gmail.readonly,https://www.googleapis.com/auth/calendar,https://www.googleapis.com/auth/documents,https://www.googleapis.com/auth/drive.readonly,https://www.googleapis.com/auth/meetings.space.created";

export interface GmailDraftInput {
  to: string;
  subject: string;
  body: string;
  threadId?: string;
}

export interface GmailDraftResult {
  draftId: string;
  messageId?: string;
  threadId?: string;
}

export interface GmailSendResult {
  messageId?: string;
  threadId?: string;
}

export interface RemoteGmailDraft {
  draftId: string;
  messageId?: string;
  to: string;
  sender: string;
  subject: string;
  snippet: string;
  body: string;
  time: string;
}

function getGwsBin(): string {
  return process.env.GWS_CLI_BIN?.trim() || "gws";
}

function getGwsUserId(): string {
  return process.env.GWS_USER_ID?.trim() || "me";
}

function getGwsTimeoutMs(): number {
  const parsed = Number(process.env.GWS_TIMEOUT_MS);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 20000;
}

function buildGwsEnv(): NodeJS.ProcessEnv {
  const env: NodeJS.ProcessEnv = { ...process.env };
  const optionalKeys = [
    "GOOGLE_WORKSPACE_CLI_CLIENT_ID",
    "GOOGLE_WORKSPACE_CLI_CLIENT_SECRET",
    "GOOGLE_WORKSPACE_CLI_CREDENTIALS_FILE",
  ] as const;

  for (const key of optionalKeys) {
    if (!env[key]?.trim()) {
      delete env[key];
    }
  }
  return env;
}

function classifyGwsError(err: unknown): GwsError {
  if (err instanceof GwsError) return err;

  const execErr = err as {
    code?: string | number;
    message?: string;
    stderr?: string;
    stdout?: string;
  };
  const combined = `${execErr.message ?? ""} ${execErr.stderr ?? ""} ${execErr.stdout ?? ""}`;
  const lower = combined.toLowerCase();

  if (execErr.code === "ENOENT" || lower.includes("enoent") || lower.includes("not found")) {
    return new GwsError(
      "CLI_NOT_INSTALLED",
      "Google Workspace CLI (gws) is not installed. Run: npm install -g @googleworkspace/cli",
      combined.trim()
    );
  }

  if (
    lower.includes("auth login") ||
    lower.includes("not authenticated") ||
    lower.includes("unauthenticated") ||
    lower.includes("unauthorized") ||
    lower.includes("no credentials") ||
    lower.includes("invalid_grant") ||
    lower.includes("401")
  ) {
    return new GwsError(
      "NOT_AUTHENTICATED",
      "gws is not logged into Gmail yet. Run: gws auth login",
      combined.trim()
    );
  }

  return new GwsError(
    "COMMAND_FAILED",
    execErr.stderr?.trim() || execErr.message || "gws command failed",
    combined.trim()
  );
}

async function execGwsRaw(args: string[]): Promise<{ stdout: string; stderr: string }> {
  try {
    const result = await execFileAsync(getGwsBin(), args, {
      cwd: os.tmpdir(),
      timeout: getGwsTimeoutMs(),
      env: buildGwsEnv(),
      maxBuffer: 4 * 1024 * 1024,
    });
    return { stdout: result.stdout ?? "", stderr: result.stderr ?? "" };
  } catch (err) {
    throw classifyGwsError(err);
  }
}

function parseJsonOutput<T>(raw: string): T {
  const trimmed = raw.trim();
  try {
    return JSON.parse(trimmed) as T;
  } catch {
    // Some CLI invocations prepend status lines before the JSON payload.
    const startIdx = Math.min(
      ...[trimmed.indexOf("{"), trimmed.indexOf("[")].filter((idx) => idx >= 0)
    );
    if (Number.isFinite(startIdx) && startIdx >= 0) {
      return JSON.parse(trimmed.slice(startIdx)) as T;
    }
    throw new GwsError("COMMAND_FAILED", "Unexpected non-JSON output from gws CLI", trimmed);
  }
}

/** Runs a gws command and parses its JSON response. */
export async function runGwsJson<T>(args: string[]): Promise<T> {
  const { stdout } = await execGwsRaw(args);
  return parseJsonOutput<T>(stdout);
}

function sanitizeHeaderValue(value: string): string {
  return value.replace(/[\r\n]+/g, " ").trim();
}

function encodeSubjectHeader(subject: string): string {
  const clean = sanitizeHeaderValue(subject);
  if (/^[\x20-\x7E]*$/.test(clean)) {
    return clean;
  }
  const b64 = Buffer.from(clean, "utf8").toString("base64");
  return `=?UTF-8?B?${b64}?=`;
}

/** Encodes a plain-text RFC 2822 email as URL-safe base64 for Gmail API calls. */
export function encodeMimeMessage(input: {
  to: string;
  subject: string;
  body: string;
}): string {
  const lines = [
    `To: ${sanitizeHeaderValue(input.to)}`,
    `Subject: ${encodeSubjectHeader(input.subject)}`,
    "MIME-Version: 1.0",
    'Content-Type: text/plain; charset="UTF-8"',
    "",
    input.body.replace(/\r?\n/g, "\r\n"),
  ];
  return Buffer.from(lines.join("\r\n"), "utf8").toString("base64url");
}

function detectServiceFlags(scopes: string[]): GwsServiceFlags {
  const joined = scopes.join(" ").toLowerCase();
  return {
    gmail: joined.includes("gmail.") || joined.includes("mail.google.com"),
    gmailRead:
      joined.includes("gmail.readonly") ||
      joined.includes("gmail.modify") ||
      joined.includes("mail.google.com"),
    calendar: joined.includes("auth/calendar"),
    docs: joined.includes("auth/documents") || joined.includes("auth/drive"),
    drive: joined.includes("auth/drive"),
    meet: joined.includes("auth/meetings.") || joined.includes("auth/calendar"),
  };
}

/** Checks whether the gws CLI binary is installed and authenticated with Google Workspace. */
export async function getGwsAuthStatus(): Promise<GwsAuthStatus> {
  try {
    const { stdout } = await execGwsRaw(["auth", "status"]);
    try {
      const data = parseJsonOutput<{
        auth_method?: string;
        client_config?: string;
        client_config_exists?: boolean;
        encrypted_credentials_exists?: boolean;
        plain_credentials_exists?: boolean;
        token_cache_exists?: boolean;
        authenticated?: boolean;
        loggedIn?: boolean;
        email?: string;
        account?: string;
        user?: string;
        scopes?: string[];
      }>(stdout);

      const account = data.email ?? data.account ?? data.user;
      const scopes = Array.isArray(data.scopes) ? data.scopes : [];
      const hasStoredAuth =
        (typeof data.auth_method === "string" && data.auth_method !== "none") ||
        Boolean(data.encrypted_credentials_exists) ||
        Boolean(data.plain_credentials_exists) ||
        Boolean(data.token_cache_exists);
      const isAuthed = Boolean(
        data.authenticated ?? data.loggedIn ?? (hasStoredAuth || account)
      );

      const hasEnvClient = Boolean(
        process.env.GOOGLE_WORKSPACE_CLI_CLIENT_ID?.trim() &&
          process.env.GOOGLE_WORKSPACE_CLI_CLIENT_SECRET?.trim()
      );
      const needsClientSecret =
        !isAuthed && data.client_config_exists === false && !hasEnvClient;

      return {
        installed: true,
        authenticated: isAuthed,
        account,
        scopes,
        services: isAuthed ? detectServiceFlags(scopes) : undefined,
        message: isAuthed
          ? `Connected via gws CLI${account ? ` (${account})` : ""}`
          : needsClientSecret
            ? `gws CLI installed — add ${data.client_config || "~/.config/gws/client_secret.json"} and run \`gws auth login\`.`
            : "gws CLI installed — run `gws auth login` to connect Google Workspace.",
      };
    } catch {
      const lower = stdout.toLowerCase();
      const isAuthed =
        !lower.includes("not logged in") &&
        !lower.includes("not authenticated") &&
        (lower.includes("authenticated") || lower.includes("@"));
      return {
        installed: true,
        authenticated: isAuthed,
        message: isAuthed
          ? "Connected via gws CLI"
          : "gws CLI installed — run `gws auth login` to connect Google Workspace.",
      };
    }
  } catch (err) {
    const gwsErr = classifyGwsError(err);
    return {
      installed: gwsErr.code !== "CLI_NOT_INSTALLED",
      authenticated: false,
      message: gwsErr.message,
    };
  }
}

/** Saves an email in Gmail Drafts via `gws gmail users drafts create` without sending it. */
export async function createGmailDraft(input: GmailDraftInput): Promise<GmailDraftResult> {
  const raw = encodeMimeMessage({
    to: input.to,
    subject: input.subject,
    body: input.body,
  });

  const bodyJson: { message: { raw: string; threadId?: string } } = {
    message: {
      raw,
      ...(input.threadId ? { threadId: input.threadId } : {}),
    },
  };

  const paramsJson = JSON.stringify({ userId: getGwsUserId() });
  const data = await runGwsJson<{
    id?: string;
    message?: { id?: string; threadId?: string };
  }>([
    "gmail",
    "users",
    "drafts",
    "create",
    "--params",
    paramsJson,
    "--json",
    JSON.stringify(bodyJson),
  ]);

  if (!data.id) {
    throw new GwsError("COMMAND_FAILED", "gws did not return a Gmail draft id");
  }

  return {
    draftId: data.id,
    messageId: data.message?.id,
    threadId: data.message?.threadId,
  };
}

/** Sends an existing Gmail draft by id via `gws gmail users drafts send`. */
export async function sendGmailDraft(draftId: string): Promise<GmailSendResult> {
  const paramsJson = JSON.stringify({ userId: getGwsUserId() });
  const data = await runGwsJson<{ id?: string; threadId?: string }>([
    "gmail",
    "users",
    "drafts",
    "send",
    "--params",
    paramsJson,
    "--json",
    JSON.stringify({ id: draftId }),
  ]);

  return {
    messageId: data.id,
    threadId: data.threadId,
  };
}

interface GmailPayloadPart {
  mimeType?: string;
  body?: { data?: string };
  parts?: GmailPayloadPart[];
  headers?: Array<{ name?: string; value?: string }>;
}

function decodeBase64UrlText(data?: string): string {
  if (!data) return "";
  try {
    return Buffer.from(data, "base64url").toString("utf8").trim();
  } catch {
    return "";
  }
}

function extractPlainTextBody(part?: GmailPayloadPart): string {
  if (!part) return "";
  if (part.mimeType === "text/plain" && part.body?.data) {
    return decodeBase64UrlText(part.body.data);
  }
  if (part.parts) {
    for (const child of part.parts) {
      const found = extractPlainTextBody(child);
      if (found) return found;
    }
  }
  if (part.body?.data) {
    return decodeBase64UrlText(part.body.data);
  }
  return "";
}

function readHeader(
  headers: Array<{ name?: string; value?: string }> | undefined,
  target: string
): string {
  const lower = target.toLowerCase();
  return headers?.find((h) => h.name?.toLowerCase() === lower)?.value?.trim() ?? "";
}

/** Lists recent Gmail drafts via `gws` CLI; returns an empty list if gws is not connected. */
export async function listGmailDrafts(maxResults = 6): Promise<{
  status: GwsAuthStatus;
  drafts: RemoteGmailDraft[];
}> {
  const status = await getGwsAuthStatus();
  if (!status.installed || !status.authenticated) {
    return { status, drafts: [] };
  }

  try {
    const listData = await runGwsJson<{
      drafts?: Array<{ id?: string; message?: { id?: string } }>;
    }>([
      "gmail",
      "users",
      "drafts",
      "list",
      "--params",
      JSON.stringify({ userId: getGwsUserId(), maxResults }),
    ]);

    const refs = (listData.drafts ?? []).filter((d): d is { id: string } => Boolean(d.id));
    const settled = await Promise.allSettled(
      refs.slice(0, maxResults).map((ref) =>
        runGwsJson<{
          id?: string;
          message?: {
            id?: string;
            snippet?: string;
            payload?: GmailPayloadPart;
          };
        }>([
          "gmail",
          "users",
          "drafts",
          "get",
          "--params",
          JSON.stringify({ userId: getGwsUserId(), id: ref.id }),
        ])
      )
    );

    const drafts: RemoteGmailDraft[] = [];
    for (const item of settled) {
      if (item.status !== "fulfilled" || !item.value.id) continue;
      const msg = item.value.message;
      const headers = msg?.payload?.headers;
      const body = extractPlainTextBody(msg?.payload) || msg?.snippet || "";
      drafts.push({
        draftId: item.value.id,
        messageId: msg?.id,
        to: readHeader(headers, "To"),
        sender: readHeader(headers, "From") || status.account || "Gmail Draft",
        subject: readHeader(headers, "Subject") || "(No subject)",
        snippet: msg?.snippet || body.slice(0, 120),
        body,
        time: readHeader(headers, "Date") || "Gmail Draft",
      });
    }

    return { status, drafts };
  } catch (err) {
    const gwsErr = classifyGwsError(err);
    if (gwsErr.code === "CLI_NOT_INSTALLED" || gwsErr.code === "NOT_AUTHENTICATED") {
      return {
        status: {
          installed: gwsErr.code !== "CLI_NOT_INSTALLED",
          authenticated: false,
          message: gwsErr.message,
        },
        drafts: [],
      };
    }
    return { status, drafts: [] };
  }
}

export interface RemoteGmailHistoryItem {
  id: string;
  threadId?: string;
  from: string;
  to: string;
  subject: string;
  snippet: string;
  body: string;
  date: string;
  direction: "Sent" | "Received";
  labelIds: string[];
}

function formatMessageDate(rawDate: string, internalDate?: string): string {
  const parsed = rawDate
    ? new Date(rawDate)
    : internalDate
      ? new Date(Number(internalDate))
      : null;
  if (!parsed || Number.isNaN(parsed.getTime())) return rawDate || "Recent";
  return parsed.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

/** Lists recent sent and received Gmail messages via `gws gmail users messages`. */
export async function listGmailHistory(options?: {
  maxResults?: number;
  filter?: "all" | "sent" | "received";
  q?: string;
}): Promise<{
  status: GwsAuthStatus;
  items: RemoteGmailHistoryItem[];
  error?: string;
}> {
  const status = await getGwsAuthStatus();
  if (!status.installed || !status.authenticated) {
    return { status, items: [] };
  }
  if (status.services && !status.services.gmailRead) {
    return {
      status,
      items: [],
      error: `Gmail read scope (gmail.readonly) is not authorized yet. Run: ${GWS_FULL_LOGIN_COMMAND}`,
    };
  }

  const maxResults = Math.min(Math.max(options?.maxResults ?? 12, 1), 25);
  const params: Record<string, unknown> = {
    userId: getGwsUserId(),
    maxResults,
  };
  if (options?.filter === "sent") {
    params.labelIds = ["SENT"];
  } else if (options?.filter === "received") {
    params.labelIds = ["INBOX"];
  }
  if (options?.q?.trim()) {
    params.q = options.q.trim();
  }

  try {
    const listData = await runGwsJson<{
      messages?: Array<{ id?: string; threadId?: string }>;
    }>([
      "gmail",
      "users",
      "messages",
      "list",
      "--params",
      JSON.stringify(params),
    ]);

    const refs = (listData.messages ?? []).filter((m): m is { id: string; threadId?: string } =>
      Boolean(m.id)
    );
    const settled = await Promise.allSettled(
      refs.slice(0, maxResults).map((ref) =>
        runGwsJson<{
          id?: string;
          threadId?: string;
          labelIds?: string[];
          snippet?: string;
          internalDate?: string;
          payload?: GmailPayloadPart;
        }>([
          "gmail",
          "users",
          "messages",
          "get",
          "--params",
          JSON.stringify({ userId: getGwsUserId(), id: ref.id, format: "full" }),
        ])
      )
    );

    const items: RemoteGmailHistoryItem[] = [];
    for (const res of settled) {
      if (res.status !== "fulfilled" || !res.value.id) continue;
      const msg = res.value;
      const headers = msg.payload?.headers;
      const labelIds = msg.labelIds ?? [];
      const body = extractPlainTextBody(msg.payload) || msg.snippet || "";
      const isSent = labelIds.includes("SENT");
      items.push({
        id: msg.id!,
        threadId: msg.threadId,
        from: readHeader(headers, "From") || (isSent ? status.account || "Me" : "Unknown sender"),
        to: readHeader(headers, "To"),
        subject: readHeader(headers, "Subject") || "(No subject)",
        snippet: msg.snippet || body.slice(0, 140),
        body,
        date: formatMessageDate(readHeader(headers, "Date"), msg.internalDate),
        direction: isSent ? "Sent" : "Received",
        labelIds,
      });
    }

    return { status, items };
  } catch (err) {
    const gwsErr = classifyGwsError(err);
    if (gwsErr.code === "CLI_NOT_INSTALLED" || gwsErr.code === "NOT_AUTHENTICATED") {
      return {
        status: {
          installed: gwsErr.code !== "CLI_NOT_INSTALLED",
          authenticated: false,
          message: gwsErr.message,
        },
        items: [],
        error: gwsErr.message,
      };
    }
    return { status, items: [], error: gwsErr.message };
  }
}

export interface RemoteCalendarEvent {
  id: string;
  summary: string;
  description: string;
  start: string;
  end: string;
  meetLink?: string;
  htmlLink?: string;
  attendees: string[];
  status: string;
}

export interface CreateCalendarEventInput {
  summary: string;
  start: string;
  end: string;
  description?: string;
  attendees?: string[];
  withMeet?: boolean;
}

export interface RemoteMeetSpace {
  name: string;
  meetingUri: string;
  meetingCode: string;
}

export interface RemoteMeetConference {
  name: string;
  startTime: string;
  endTime?: string;
  space?: string;
}

export interface RemoteGoogleDoc {
  id: string;
  name: string;
  modifiedTime: string;
  webViewLink: string;
  content?: string;
}

/** Lists upcoming Google Calendar events (and any attached Meet links) via `gws`. */
export async function listCalendarEvents(days = 7): Promise<{
  status: GwsAuthStatus;
  events: RemoteCalendarEvent[];
  error?: string;
}> {
  const status = await getGwsAuthStatus();
  if (!status.installed || !status.authenticated) {
    return { status, events: [] };
  }
  if (status.services && !status.services.calendar) {
    return {
      status,
      events: [],
      error: `Calendar scope not authorized yet. Run: ${GWS_FULL_LOGIN_COMMAND}`,
    };
  }

  try {
    const now = new Date();
    const startOfDay = new Date(now);
    startOfDay.setHours(0, 0, 0, 0);
    const endWindow = new Date(startOfDay.getTime() + days * 24 * 60 * 60 * 1000);

    const data = await runGwsJson<{
      items?: Array<{
        id?: string;
        summary?: string;
        description?: string;
        status?: string;
        htmlLink?: string;
        hangoutLink?: string;
        start?: { dateTime?: string; date?: string };
        end?: { dateTime?: string; date?: string };
        attendees?: Array<{ email?: string }>;
        conferenceData?: {
          entryPoints?: Array<{ entryPointType?: string; uri?: string }>;
        };
      }>;
    }>([
      "calendar",
      "events",
      "list",
      "--params",
      JSON.stringify({
        calendarId: "primary",
        singleEvents: true,
        orderBy: "startTime",
        timeMin: startOfDay.toISOString(),
        timeMax: endWindow.toISOString(),
        maxResults: 20,
      }),
    ]);

    const events: RemoteCalendarEvent[] = (data.items ?? []).map((ev, index) => {
      const videoEntry = ev.conferenceData?.entryPoints?.find(
        (ep) => ep.entryPointType === "video" && ep.uri
      );
      return {
        id: ev.id || `cal-${index}`,
        summary: ev.summary || "(Untitled event)",
        description: ev.description || "",
        start: ev.start?.dateTime || ev.start?.date || "",
        end: ev.end?.dateTime || ev.end?.date || "",
        meetLink: ev.hangoutLink || videoEntry?.uri,
        htmlLink: ev.htmlLink,
        attendees: (ev.attendees ?? [])
          .map((a) => a.email)
          .filter((email): email is string => Boolean(email)),
        status: ev.status || "confirmed",
      };
    });

    return { status, events };
  } catch (err) {
    const gwsErr = classifyGwsError(err);
    return { status, events: [], error: gwsErr.message };
  }
}

/** Creates a Google Calendar event (optionally with an attached Google Meet link) via `gws calendar +insert`. */
export async function createCalendarEvent(
  input: CreateCalendarEventInput
): Promise<RemoteCalendarEvent> {
  const args = [
    "calendar",
    "+insert",
    "--summary",
    input.summary,
    "--start",
    input.start,
    "--end",
    input.end,
  ];
  if (input.description?.trim()) {
    args.push("--description", input.description.trim());
  }
  for (const email of input.attendees ?? []) {
    const trimmed = email.trim();
    if (trimmed) {
      args.push("--attendee", trimmed);
    }
  }
  if (input.withMeet) {
    args.push("--meet");
  }

  const data = await runGwsJson<{
    id?: string;
    summary?: string;
    description?: string;
    status?: string;
    htmlLink?: string;
    hangoutLink?: string;
    start?: { dateTime?: string; date?: string };
    end?: { dateTime?: string; date?: string };
    attendees?: Array<{ email?: string }>;
    conferenceData?: {
      entryPoints?: Array<{ entryPointType?: string; uri?: string }>;
    };
  }>(args);

  const videoEntry = data.conferenceData?.entryPoints?.find(
    (ep) => ep.entryPointType === "video" && ep.uri
  );

  return {
    id: data.id || `cal-${Date.now()}`,
    summary: data.summary || input.summary,
    description: data.description || input.description || "",
    start: data.start?.dateTime || data.start?.date || input.start,
    end: data.end?.dateTime || data.end?.date || input.end,
    meetLink: data.hangoutLink || videoEntry?.uri,
    htmlLink: data.htmlLink,
    attendees: (data.attendees ?? [])
      .map((a) => a.email)
      .filter((email): email is string => Boolean(email)),
    status: data.status || "confirmed",
  };
}

/** Creates an instant Google Meet room link via `gws meet spaces create`. */
export async function createMeetSpace(): Promise<RemoteMeetSpace> {
  const data = await runGwsJson<{
    name?: string;
    meetingUri?: string;
    meetingCode?: string;
  }>(["meet", "spaces", "create", "--json", "{}"]);

  if (!data.meetingUri) {
    throw new GwsError("COMMAND_FAILED", "gws did not return a Google Meet URL");
  }

  return {
    name: data.name || "",
    meetingUri: data.meetingUri,
    meetingCode: data.meetingCode || "",
  };
}

/** Lists recent Google Meet conference records via `gws meet conferenceRecords list`. */
export async function listMeetConferences(pageSize = 6): Promise<{
  conferences: RemoteMeetConference[];
  error?: string;
}> {
  const status = await getGwsAuthStatus();
  if (!status.installed || !status.authenticated) {
    return { conferences: [] };
  }
  const hasMeetScope = Boolean(
    status.scopes?.some((s) => s.toLowerCase().includes("auth/meetings."))
  );
  if (!hasMeetScope) {
    return { conferences: [] };
  }

  try {
    const data = await runGwsJson<{
      conferenceRecords?: Array<{
        name?: string;
        startTime?: string;
        endTime?: string;
        space?: string;
      }>;
    }>([
      "meet",
      "conferenceRecords",
      "list",
      "--params",
      JSON.stringify({ pageSize }),
    ]);

    return {
      conferences: (data.conferenceRecords ?? []).map((item) => ({
        name: item.name || "",
        startTime: item.startTime || "",
        endTime: item.endTime,
        space: item.space,
      })),
    };
  } catch (err) {
    const gwsErr = classifyGwsError(err);
    return { conferences: [], error: gwsErr.message };
  }
}

/** Lists recent Google Docs files via `gws drive files list`. */
export async function listGoogleDocs(pageSize = 12): Promise<{
  status: GwsAuthStatus;
  docs: RemoteGoogleDoc[];
  error?: string;
}> {
  const status = await getGwsAuthStatus();
  if (!status.installed || !status.authenticated) {
    return { status, docs: [] };
  }
  if (status.services && !status.services.drive && !status.services.docs) {
    return {
      status,
      docs: [],
      error: `Google Docs / Drive scope not authorized yet. Run: ${GWS_FULL_LOGIN_COMMAND}`,
    };
  }

  try {
    const data = await runGwsJson<{
      files?: Array<{
        id?: string;
        name?: string;
        modifiedTime?: string;
        webViewLink?: string;
      }>;
    }>([
      "drive",
      "files",
      "list",
      "--params",
      JSON.stringify({
        q: "mimeType='application/vnd.google-apps.document' and trashed=false",
        pageSize,
        orderBy: "modifiedTime desc",
        fields: "files(id,name,modifiedTime,webViewLink)",
      }),
    ]);

    const docs: RemoteGoogleDoc[] = (data.files ?? [])
      .filter((f): f is { id: string; name?: string; modifiedTime?: string; webViewLink?: string } => Boolean(f.id))
      .map((file) => ({
        id: file.id,
        name: file.name || "Untitled Document",
        modifiedTime: file.modifiedTime || "",
        webViewLink:
          file.webViewLink || `https://docs.google.com/document/d/${file.id}/edit`,
      }));

    return { status, docs };
  } catch (err) {
    const gwsErr = classifyGwsError(err);
    return { status, docs: [], error: gwsErr.message };
  }
}

/** Creates a Google Doc and optionally appends initial plain text via `gws docs`. */
export async function createGoogleDoc(input: {
  title: string;
  content?: string;
}): Promise<RemoteGoogleDoc> {
  const created = await runGwsJson<{
    documentId?: string;
    title?: string;
  }>([
    "docs",
    "documents",
    "create",
    "--json",
    JSON.stringify({ title: input.title }),
  ]);

  if (!created.documentId) {
    throw new GwsError("COMMAND_FAILED", "gws did not return a Google Doc documentId");
  }

  if (input.content?.trim()) {
    await execGwsRaw([
      "docs",
      "+write",
      "--document",
      created.documentId,
      "--text",
      input.content.trim(),
    ]);
  }

  return {
    id: created.documentId,
    name: created.title || input.title,
    modifiedTime: new Date().toISOString(),
    webViewLink: `https://docs.google.com/document/d/${created.documentId}/edit`,
    content: input.content?.trim() || "",
  };
}

/** Appends plain text to an existing Google Doc via `gws docs +write`. */
export async function appendToGoogleDoc(input: {
  documentId: string;
  text: string;
}): Promise<void> {
  await execGwsRaw([
    "docs",
    "+write",
    "--document",
    input.documentId,
    "--text",
    input.text,
  ]);
}

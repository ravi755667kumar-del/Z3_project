import { readFile } from "node:fs/promises";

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
  "Set GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, and GOOGLE_REFRESH_TOKEN in your environment variables (from `gws auth export --unmasked`).";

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

interface GoogleOAuthCreds {
  clientId: string;
  clientSecret: string;
  refreshToken: string;
}

let cachedToken: {
  cacheKey: string;
  accessToken: string;
  expiresAt: number;
} | null = null;

let cachedStatus: {
  cacheKey: string;
  status: GwsAuthStatus;
  expiresAt: number;
} | null = null;

function getGwsUserId(): string {
  return process.env.GWS_USER_ID?.trim() || "me";
}

function getTimeoutMs(): number {
  const parsed = Number(process.env.GWS_TIMEOUT_MS);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 20000;
}

async function resolveGoogleCreds(): Promise<GoogleOAuthCreds | null> {
  const clientId =
    process.env.GOOGLE_CLIENT_ID?.trim() ||
    process.env.GOOGLE_WORKSPACE_CLI_CLIENT_ID?.trim();
  const clientSecret =
    process.env.GOOGLE_CLIENT_SECRET?.trim() ||
    process.env.GOOGLE_WORKSPACE_CLI_CLIENT_SECRET?.trim();
  const refreshToken = process.env.GOOGLE_REFRESH_TOKEN?.trim();

  if (clientId && clientSecret && refreshToken) {
    return { clientId, clientSecret, refreshToken };
  }

  // Optional fallback if an unencrypted credentials JSON file path is provided.
  const credsFile = process.env.GOOGLE_WORKSPACE_CLI_CREDENTIALS_FILE?.trim();
  if (credsFile) {
    try {
      const raw = await readFile(credsFile, "utf8");
      const parsed = JSON.parse(raw) as {
        client_id?: string;
        client_secret?: string;
        refresh_token?: string;
      };
      if (parsed.client_id && parsed.client_secret && parsed.refresh_token) {
        return {
          clientId: parsed.client_id.trim(),
          clientSecret: parsed.client_secret.trim(),
          refreshToken: parsed.refresh_token.trim(),
        };
      }
    } catch {
      return null;
    }
  }

  return null;
}

function credsCacheKey(creds: GoogleOAuthCreds): string {
  return `${creds.clientId}:${creds.refreshToken.slice(-8)}`;
}

async function getGoogleAccessToken(): Promise<{
  accessToken: string;
  cacheKey: string;
}> {
  const creds = await resolveGoogleCreds();
  if (!creds) {
    throw new GwsError(
      "NOT_AUTHENTICATED",
      "Missing Google OAuth credentials. Set GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, and GOOGLE_REFRESH_TOKEN."
    );
  }

  const key = credsCacheKey(creds);
  if (
    cachedToken &&
    cachedToken.cacheKey === key &&
    Date.now() < cachedToken.expiresAt - 60_000
  ) {
    return { accessToken: cachedToken.accessToken, cacheKey: key };
  }

  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    signal: AbortSignal.timeout(getTimeoutMs()),
    body: new URLSearchParams({
      client_id: creds.clientId,
      client_secret: creds.clientSecret,
      refresh_token: creds.refreshToken,
      grant_type: "refresh_token",
    }),
  });

  const text = await res.text();
  if (!res.ok) {
    cachedToken = null;
    cachedStatus = null;
    if (res.status === 400 || res.status === 401 || text.includes("invalid_grant")) {
      throw new GwsError(
        "NOT_AUTHENTICATED",
        `Google OAuth token refresh failed (${res.status}). Regenerate GOOGLE_REFRESH_TOKEN.`,
        text.slice(0, 300)
      );
    }
    throw new GwsError(
      "COMMAND_FAILED",
      `Google OAuth token request failed (${res.status}).`,
      text.slice(0, 300)
    );
  }

  const data = JSON.parse(text) as { access_token?: string; expires_in?: number };
  if (!data.access_token) {
    throw new GwsError(
      "NOT_AUTHENTICATED",
      "Google OAuth response did not include an access_token."
    );
  }

  const expiresAt = Date.now() + (data.expires_in ?? 3600) * 1000;
  cachedToken = { cacheKey: key, accessToken: data.access_token, expiresAt };
  return { accessToken: data.access_token, cacheKey: key };
}

function classifyGoogleError(err: unknown): GwsError {
  if (err instanceof GwsError) return err;
  const msg = err instanceof Error ? err.message : "Google API request failed";
  const lower = msg.toLowerCase();
  if (
    lower.includes("invalid_grant") ||
    lower.includes("unauthenticated") ||
    lower.includes("unauthorized") ||
    lower.includes("401")
  ) {
    return new GwsError("NOT_AUTHENTICATED", msg);
  }
  return new GwsError("COMMAND_FAILED", msg);
}

async function googleFetchJson<T>(url: string, init: RequestInit = {}): Promise<T> {
  const { accessToken } = await getGoogleAccessToken();
  const headers = new Headers(init.headers);
  headers.set("Authorization", `Bearer ${accessToken}`);
  if (init.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  const res = await fetch(url, {
    ...init,
    headers,
    signal: AbortSignal.timeout(getTimeoutMs()),
  });

  const text = await res.text();
  if (!res.ok) {
    let message = `Google API error (${res.status})`;
    try {
      const parsed = JSON.parse(text) as {
        error?: { message?: string } | string;
      };
      if (typeof parsed.error === "string") {
        message = parsed.error;
      } else if (parsed.error?.message) {
        message = parsed.error.message;
      }
    } catch {
      if (text.trim()) message = text.trim().slice(0, 240);
    }

    if (res.status === 401) {
      cachedToken = null;
      cachedStatus = null;
      throw new GwsError("NOT_AUTHENTICATED", message, text.slice(0, 400));
    }
    throw new GwsError("COMMAND_FAILED", message, text.slice(0, 400));
  }

  if (!text.trim()) return {} as T;
  return JSON.parse(text) as T;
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

/** Checks Google OAuth REST connectivity and authorized scopes (no gws binary required). */
export async function getGwsAuthStatus(): Promise<GwsAuthStatus> {
  try {
    const { accessToken, cacheKey } = await getGoogleAccessToken();
    if (
      cachedStatus &&
      cachedStatus.cacheKey === cacheKey &&
      Date.now() < cachedStatus.expiresAt
    ) {
      return cachedStatus.status;
    }

    const res = await fetch(
      `https://oauth2.googleapis.com/tokeninfo?access_token=${encodeURIComponent(accessToken)}`,
      { signal: AbortSignal.timeout(getTimeoutMs()) }
    );

    if (!res.ok) {
      cachedStatus = null;
      return {
        installed: true,
        authenticated: false,
        message: `Google token validation failed (${res.status}). Check GOOGLE_REFRESH_TOKEN.`,
      };
    }

    const info = (await res.json()) as { email?: string; scope?: string };
    const scopes = info.scope ? info.scope.split(/\s+/).filter(Boolean) : [];
    const status: GwsAuthStatus = {
      installed: true,
      authenticated: true,
      account: info.email,
      scopes,
      services: detectServiceFlags(scopes),
      message: info.email
        ? `Connected via Google API (${info.email})`
        : "Connected via Google API",
    };

    cachedStatus = {
      cacheKey,
      status,
      expiresAt: Date.now() + 60_000,
    };
    return status;
  } catch (err) {
    const gwsErr = classifyGoogleError(err);
    return {
      installed: true,
      authenticated: false,
      message: gwsErr.message,
    };
  }
}

/** Saves an email in Gmail Drafts via Gmail REST API without sending it. */
export async function createGmailDraft(input: GmailDraftInput): Promise<GmailDraftResult> {
  const userId = encodeURIComponent(getGwsUserId());
  const raw = encodeMimeMessage({
    to: input.to,
    subject: input.subject,
    body: input.body,
  });

  const data = await googleFetchJson<{
    id?: string;
    message?: { id?: string; threadId?: string };
  }>(`https://gmail.googleapis.com/gmail/v1/users/${userId}/drafts`, {
    method: "POST",
    body: JSON.stringify({
      message: {
        raw,
        ...(input.threadId ? { threadId: input.threadId } : {}),
      },
    }),
  });

  if (!data.id) {
    throw new GwsError("COMMAND_FAILED", "Gmail API did not return a draft id");
  }

  return {
    draftId: data.id,
    messageId: data.message?.id,
    threadId: data.message?.threadId,
  };
}

/** Sends an existing Gmail draft by id via Gmail REST API. */
export async function sendGmailDraft(draftId: string): Promise<GmailSendResult> {
  const userId = encodeURIComponent(getGwsUserId());
  const data = await googleFetchJson<{ id?: string; threadId?: string }>(
    `https://gmail.googleapis.com/gmail/v1/users/${userId}/drafts/send`,
    {
      method: "POST",
      body: JSON.stringify({ id: draftId }),
    }
  );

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

/** Lists recent Gmail drafts via Gmail REST API. */
export async function listGmailDrafts(maxResults = 6): Promise<{
  status: GwsAuthStatus;
  drafts: RemoteGmailDraft[];
}> {
  const status = await getGwsAuthStatus();
  if (!status.installed || !status.authenticated) {
    return { status, drafts: [] };
  }

  const userId = encodeURIComponent(getGwsUserId());
  try {
    const listData = await googleFetchJson<{
      drafts?: Array<{ id?: string; message?: { id?: string } }>;
    }>(
      `https://gmail.googleapis.com/gmail/v1/users/${userId}/drafts?maxResults=${encodeURIComponent(
        String(maxResults)
      )}`
    );

    const refs = (listData.drafts ?? []).filter((d): d is { id: string } => Boolean(d.id));
    const settled = await Promise.allSettled(
      refs.slice(0, maxResults).map((ref) =>
        googleFetchJson<{
          id?: string;
          message?: {
            id?: string;
            snippet?: string;
            payload?: GmailPayloadPart;
          };
        }>(
          `https://gmail.googleapis.com/gmail/v1/users/${userId}/drafts/${encodeURIComponent(
            ref.id
          )}?format=full`
        )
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
    const gwsErr = classifyGoogleError(err);
    if (gwsErr.code === "NOT_AUTHENTICATED") {
      return {
        status: {
          installed: true,
          authenticated: false,
          message: gwsErr.message,
        },
        drafts: [],
      };
    }
    return { status, drafts: [] };
  }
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

/** Lists recent sent and received Gmail messages via Gmail REST API. */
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
      error: `Gmail read scope (gmail.readonly) is not authorized yet. ${GWS_FULL_LOGIN_COMMAND}`,
    };
  }

  const userId = encodeURIComponent(getGwsUserId());
  const maxResults = Math.min(Math.max(options?.maxResults ?? 12, 1), 25);
  const query = new URLSearchParams({ maxResults: String(maxResults) });
  if (options?.filter === "sent") {
    query.append("labelIds", "SENT");
  } else if (options?.filter === "received") {
    query.append("labelIds", "INBOX");
  }
  if (options?.q?.trim()) {
    query.set("q", options.q.trim());
  }

  try {
    const listData = await googleFetchJson<{
      messages?: Array<{ id?: string; threadId?: string }>;
    }>(
      `https://gmail.googleapis.com/gmail/v1/users/${userId}/messages?${query.toString()}`
    );

    const refs = (listData.messages ?? []).filter(
      (m): m is { id: string; threadId?: string } => Boolean(m.id)
    );
    const settled = await Promise.allSettled(
      refs.slice(0, maxResults).map((ref) =>
        googleFetchJson<{
          id?: string;
          threadId?: string;
          labelIds?: string[];
          snippet?: string;
          internalDate?: string;
          payload?: GmailPayloadPart;
        }>(
          `https://gmail.googleapis.com/gmail/v1/users/${userId}/messages/${encodeURIComponent(
            ref.id
          )}?format=full`
        )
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
    const gwsErr = classifyGoogleError(err);
    if (gwsErr.code === "NOT_AUTHENTICATED") {
      return {
        status: {
          installed: true,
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

interface GoogleCalendarEventResponse {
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
}

function mapCalendarEvent(
  ev: GoogleCalendarEventResponse,
  fallbackId: string,
  fallbackSummary = "(Untitled event)",
  fallbackDescription = "",
  fallbackStart = "",
  fallbackEnd = ""
): RemoteCalendarEvent {
  const videoEntry = ev.conferenceData?.entryPoints?.find(
    (ep) => ep.entryPointType === "video" && ep.uri
  );
  return {
    id: ev.id || fallbackId,
    summary: ev.summary || fallbackSummary,
    description: ev.description || fallbackDescription,
    start: ev.start?.dateTime || ev.start?.date || fallbackStart,
    end: ev.end?.dateTime || ev.end?.date || fallbackEnd,
    meetLink: ev.hangoutLink || videoEntry?.uri,
    htmlLink: ev.htmlLink,
    attendees: (ev.attendees ?? [])
      .map((a) => a.email)
      .filter((email): email is string => Boolean(email)),
    status: ev.status || "confirmed",
  };
}

/** Lists upcoming Google Calendar events (and attached Meet links) via Calendar REST API. */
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
      error: `Calendar scope not authorized yet. ${GWS_FULL_LOGIN_COMMAND}`,
    };
  }

  try {
    const now = new Date();
    const startOfDay = new Date(now);
    startOfDay.setHours(0, 0, 0, 0);
    const endWindow = new Date(startOfDay.getTime() + days * 24 * 60 * 60 * 1000);

    const query = new URLSearchParams({
      singleEvents: "true",
      orderBy: "startTime",
      timeMin: startOfDay.toISOString(),
      timeMax: endWindow.toISOString(),
      maxResults: "20",
    });

    const data = await googleFetchJson<{ items?: GoogleCalendarEventResponse[] }>(
      `https://www.googleapis.com/calendar/v3/calendars/primary/events?${query.toString()}`
    );

    const events = (data.items ?? []).map((ev, index) =>
      mapCalendarEvent(ev, `cal-${index}`)
    );
    return { status, events };
  } catch (err) {
    const gwsErr = classifyGoogleError(err);
    return { status, events: [], error: gwsErr.message };
  }
}

/** Creates a Google Calendar event (optionally with a Google Meet link) via Calendar REST API. */
export async function createCalendarEvent(
  input: CreateCalendarEventInput
): Promise<RemoteCalendarEvent> {
  const attendees = (input.attendees ?? [])
    .map((email) => email.trim())
    .filter(Boolean)
    .map((email) => ({ email }));

  const body: Record<string, unknown> = {
    summary: input.summary,
    start: { dateTime: input.start },
    end: { dateTime: input.end },
  };
  if (input.description?.trim()) {
    body.description = input.description.trim();
  }
  if (attendees.length > 0) {
    body.attendees = attendees;
  }
  if (input.withMeet) {
    body.conferenceData = {
      createRequest: {
        requestId: `flowstate-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        conferenceSolutionKey: { type: "hangoutsMeet" },
      },
    };
  }

  const url = input.withMeet
    ? "https://www.googleapis.com/calendar/v3/calendars/primary/events?conferenceDataVersion=1"
    : "https://www.googleapis.com/calendar/v3/calendars/primary/events";

  const data = await googleFetchJson<GoogleCalendarEventResponse>(url, {
    method: "POST",
    body: JSON.stringify(body),
  });

  return mapCalendarEvent(
    data,
    `cal-${Date.now()}`,
    input.summary,
    input.description || "",
    input.start,
    input.end
  );
}

/** Creates an instant Google Meet room with OPEN access via Meet REST API v2. */
export async function createMeetSpace(): Promise<RemoteMeetSpace> {
  const data = await googleFetchJson<{
    name?: string;
    meetingUri?: string;
    meetingCode?: string;
  }>("https://meet.googleapis.com/v2/spaces", {
    method: "POST",
    body: JSON.stringify({
      config: {
        accessType: "OPEN",
        entryPointAccess: "ALL",
      },
    }),
  });

  if (!data.meetingUri) {
    throw new GwsError("COMMAND_FAILED", "Google Meet API did not return a meeting URL");
  }

  return {
    name: data.name || "",
    meetingUri: data.meetingUri,
    meetingCode: data.meetingCode || "",
  };
}

/** Lists recent Google Meet conference records via Meet REST API v2. */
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
    const data = await googleFetchJson<{
      conferenceRecords?: Array<{
        name?: string;
        startTime?: string;
        endTime?: string;
        space?: string;
      }>;
    }>(
      `https://meet.googleapis.com/v2/conferenceRecords?pageSize=${encodeURIComponent(
        String(pageSize)
      )}`
    );

    return {
      conferences: (data.conferenceRecords ?? []).map((item) => ({
        name: item.name || "",
        startTime: item.startTime || "",
        endTime: item.endTime,
        space: item.space,
      })),
    };
  } catch (err) {
    const gwsErr = classifyGoogleError(err);
    return { conferences: [], error: gwsErr.message };
  }
}

/** Lists recent Google Docs files via Google Drive REST API v3. */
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
      error: `Google Docs / Drive scope not authorized yet. ${GWS_FULL_LOGIN_COMMAND}`,
    };
  }

  try {
    const query = new URLSearchParams({
      q: "mimeType='application/vnd.google-apps.document' and trashed=false",
      pageSize: String(pageSize),
      orderBy: "modifiedTime desc",
      fields: "files(id,name,modifiedTime,webViewLink)",
    });

    const data = await googleFetchJson<{
      files?: Array<{
        id?: string;
        name?: string;
        modifiedTime?: string;
        webViewLink?: string;
      }>;
    }>(`https://www.googleapis.com/drive/v3/files?${query.toString()}`);

    const docs: RemoteGoogleDoc[] = (data.files ?? [])
      .filter(
        (f): f is { id: string; name?: string; modifiedTime?: string; webViewLink?: string } =>
          Boolean(f.id)
      )
      .map((file) => ({
        id: file.id,
        name: file.name || "Untitled Document",
        modifiedTime: file.modifiedTime || "",
        webViewLink:
          file.webViewLink || `https://docs.google.com/document/d/${file.id}/edit`,
      }));

    return { status, docs };
  } catch (err) {
    const gwsErr = classifyGoogleError(err);
    return { status, docs: [], error: gwsErr.message };
  }
}

/** Appends plain text to an existing Google Doc via Google Docs REST API v1. */
export async function appendToGoogleDoc(input: {
  documentId: string;
  text: string;
}): Promise<void> {
  const textToInsert = input.text.endsWith("\n") ? input.text : `${input.text}\n`;
  await googleFetchJson(
    `https://docs.googleapis.com/v1/documents/${encodeURIComponent(input.documentId)}:batchUpdate`,
    {
      method: "POST",
      body: JSON.stringify({
        requests: [
          {
            insertText: {
              endOfSegmentLocation: {},
              text: textToInsert,
            },
          },
        ],
      }),
    }
  );
}

/** Creates a Google Doc and optionally appends initial plain text via Docs REST API v1. */
export async function createGoogleDoc(input: {
  title: string;
  content?: string;
}): Promise<RemoteGoogleDoc> {
  const created = await googleFetchJson<{
    documentId?: string;
    title?: string;
  }>("https://docs.googleapis.com/v1/documents", {
    method: "POST",
    body: JSON.stringify({ title: input.title }),
  });

  if (!created.documentId) {
    throw new GwsError("COMMAND_FAILED", "Google Docs API did not return a documentId");
  }

  if (input.content?.trim()) {
    await appendToGoogleDoc({
      documentId: created.documentId,
      text: input.content.trim(),
    });
  }

  return {
    id: created.documentId,
    name: created.title || input.title,
    modifiedTime: new Date().toISOString(),
    webViewLink: `https://docs.google.com/document/d/${created.documentId}/edit`,
    content: input.content?.trim() || "",
  };
}

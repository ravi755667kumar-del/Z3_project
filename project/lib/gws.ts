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

export interface GwsAuthStatus {
  installed: boolean;
  authenticated: boolean;
  account?: string;
  message: string;
}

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

/** Checks whether the gws CLI binary is installed and authenticated with Gmail. */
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
      }>(stdout);

      const account = data.email ?? data.account ?? data.user;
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
        message: isAuthed
          ? `Connected via gws CLI${account ? ` (${account})` : ""}`
          : needsClientSecret
            ? `gws CLI installed — add ${data.client_config || "~/.config/gws/client_secret.json"} and run \`gws auth login\`.`
            : "gws CLI installed — run `gws auth login` to connect Gmail.",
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
          : "gws CLI installed — run `gws auth login` to connect Gmail.",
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

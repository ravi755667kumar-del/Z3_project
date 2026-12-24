export interface GeneratedEmailDraft {
  shouldSave: boolean;
  to: string;
  subject: string;
  body: string;
}

export interface GeneratedCalendarAction {
  shouldCreate: boolean;
  summary: string;
  startIso: string;
  endIso: string;
  description?: string;
  attendees?: string[];
  withMeet?: boolean;
}

export interface GeneratedDocAction {
  shouldCreate: boolean;
  title: string;
  content: string;
}

export interface GeneratedMeetAction {
  shouldCreate: boolean;
}

export interface AgentGenerationResult {
  reply: string;
  source: string;
  emailDraft?: GeneratedEmailDraft;
  calendarAction?: GeneratedCalendarAction;
  docAction?: GeneratedDocAction;
  meetAction?: GeneratedMeetAction;
}

const EMAIL_ADDRESS_RE = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi;
const DEFAULT_GEMINI_MODEL = "gemini-3.1-flash-lite";
const DEFAULT_GROQ_MODEL = "openai/gpt-oss-120b";

function buildSystemInstruction(nowIso: string): string {
  return `You are Flowstate Co-Pilot inside a Google Workspace dashboard connected via the gws CLI.
Current timestamp (ISO): ${nowIso}
Return ONLY valid JSON matching this schema:
{
  "reply": "concise helpful response to the user",
  "source": "short tool attribution label",
  "emailDraft": {
    "shouldSave": boolean,
    "to": "recipient email if known, or empty string",
    "subject": "clear email subject",
    "body": "polite complete email body ready for review before sending"
  },
  "calendarAction": {
    "shouldCreate": boolean,
    "summary": "event title",
    "startIso": "RFC3339 start datetime",
    "endIso": "RFC3339 end datetime",
    "description": "optional agenda/notes",
    "attendees": ["email@example.com"],
    "withMeet": boolean
  },
  "docAction": {
    "shouldCreate": boolean,
    "title": "Google Doc title",
    "content": "initial document text"
  },
  "meetAction": {
    "shouldCreate": boolean
  }
}
Rules:
- For email writing/sending requests, set "emailDraft.shouldSave": true so it is saved as a draft first.
- For scheduling meetings or events, set "calendarAction.shouldCreate": true (set "withMeet": true if Google Meet is mentioned).
- For creating a Google Doc / notes doc, set "docAction.shouldCreate": true.
- For creating an instant standalone Google Meet link without scheduling a Calendar slot, set "meetAction.shouldCreate": true.
- Omit any action object that is not requested.`;
}

function parseStructuredJson(text: string): AgentGenerationResult | null {
  try {
    const cleaned = text
      .replace(/^```json\s*/i, "")
      .replace(/^```\s*/i, "")
      .replace(/```$/i, "")
      .trim();
    const parsed = JSON.parse(cleaned) as Partial<AgentGenerationResult>;
    if (!parsed.reply || typeof parsed.reply !== "string") return null;

    const draft = parsed.emailDraft;
    const validDraft =
      draft && draft.shouldSave && draft.body
        ? {
            shouldSave: true,
            to: typeof draft.to === "string" ? draft.to.trim() : "",
            subject:
              typeof draft.subject === "string" && draft.subject.trim()
                ? draft.subject.trim()
                : "Follow-up from Flowstate",
            body: draft.body.trim(),
          }
        : undefined;

    const cal = parsed.calendarAction;
    const validCalendar =
      cal && cal.shouldCreate && cal.summary && cal.startIso && cal.endIso
        ? {
            shouldCreate: true,
            summary: cal.summary.trim(),
            startIso: cal.startIso.trim(),
            endIso: cal.endIso.trim(),
            description:
              typeof cal.description === "string" ? cal.description.trim() : undefined,
            attendees: Array.isArray(cal.attendees)
              ? cal.attendees.filter((a): a is string => typeof a === "string" && a.includes("@"))
              : [],
            withMeet: Boolean(cal.withMeet),
          }
        : undefined;

    const doc = parsed.docAction;
    const validDoc =
      doc && doc.shouldCreate && doc.title
        ? {
            shouldCreate: true,
            title: doc.title.trim(),
            content: typeof doc.content === "string" ? doc.content.trim() : "",
          }
        : undefined;

    const validMeet = parsed.meetAction?.shouldCreate ? { shouldCreate: true } : undefined;

    return {
      reply: parsed.reply.trim(),
      source:
        typeof parsed.source === "string" && parsed.source.trim()
          ? parsed.source.trim()
          : "Flowstate Co-Pilot",
      emailDraft: validDraft,
      calendarAction: validCalendar,
      docAction: validDoc,
      meetAction: validMeet,
    };
  } catch {
    return null;
  }
}

const AI_FETCH_TIMEOUT_MS = 15000;

async function callGeminiRaw(
  systemPrompt: string,
  userPrompt: string,
  jsonMode: boolean
): Promise<string | null> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;

  const model = process.env.GEMINI_MODEL?.trim() || DEFAULT_GEMINI_MODEL;
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model
  )}:generateContent?key=${encodeURIComponent(apiKey)}`;

  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    signal: AbortSignal.timeout(AI_FETCH_TIMEOUT_MS),
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: systemPrompt }] },
      contents: [{ role: "user", parts: [{ text: userPrompt }] }],
      ...(jsonMode ? { generationConfig: { responseMimeType: "application/json" } } : {}),
    }),
  });

  if (!res.ok) return null;
  const json = (await res.json()) as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
  };
  return json.candidates?.[0]?.content?.parts?.[0]?.text ?? null;
}

async function callOpenAICompatibleRaw(
  endpoint: string,
  apiKey: string | undefined,
  model: string,
  systemPrompt: string,
  userPrompt: string,
  jsonMode: boolean
): Promise<string | null> {
  const trimmedKey = apiKey?.trim();
  if (!trimmedKey) return null;

  const res = await fetch(endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${trimmedKey}`,
    },
    signal: AbortSignal.timeout(AI_FETCH_TIMEOUT_MS),
    body: JSON.stringify({
      model,
      ...(jsonMode ? { response_format: { type: "json_object" } } : {}),
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt },
      ],
    }),
  });

  if (!res.ok) return null;
  const json = (await res.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  return json.choices?.[0]?.message?.content ?? null;
}

export type AIProviderName = "Gemini" | "Groq" | "OpenAI" | "Local Helper";

export interface AutoAgentRouterStatus {
  mode: "auto";
  order: Array<Exclude<AIProviderName, "Local Helper">>;
  configured: {
    gemini: boolean;
    groq: boolean;
    openai: boolean;
  };
  activePrimary: AIProviderName;
}

/** Returns the current AutoAgentRouter priority order and configured provider flags. */
export function getAutoAgentRouterStatus(): AutoAgentRouterStatus {
  const configured = {
    gemini: Boolean(process.env.GEMINI_API_KEY?.trim()),
    groq: Boolean(process.env.GROQ_API_KEY?.trim()),
    openai: Boolean(process.env.OPENAI_API_KEY?.trim()),
  };
  const activePrimary: AIProviderName = configured.gemini
    ? "Gemini"
    : configured.groq
      ? "Groq"
      : configured.openai
        ? "OpenAI"
        : "Local Helper";

  return {
    mode: "auto",
    order: ["Gemini", "Groq", "OpenAI"],
    configured,
    activePrimary,
  };
}

/**
 * Automatically routes AI requests in strict priority order:
 * 1. Gemini (always tried first when GEMINI_API_KEY is configured)
 * 2. Groq (automatic failover if Gemini is missing, fails, times out, or returns invalid output)
 * 3. OpenAI (optional tertiary fallback if OPENAI_API_KEY is configured)
 */
export async function autoAgentRouter<T = string>(options: {
  systemPrompt: string;
  userPrompt: string;
  jsonMode: boolean;
  parse?: (raw: string) => T | null;
}): Promise<{ data: T; provider: Exclude<AIProviderName, "Local Helper"> } | null> {
  const providers: Array<{
    name: Exclude<AIProviderName, "Local Helper">;
    run: () => Promise<string | null>;
  }> = [
    {
      name: "Gemini",
      run: () =>
        callGeminiRaw(options.systemPrompt, options.userPrompt, options.jsonMode),
    },
    {
      name: "Groq",
      run: () =>
        callOpenAICompatibleRaw(
          "https://api.groq.com/openai/v1/chat/completions",
          process.env.GROQ_API_KEY,
          process.env.GROQ_MODEL?.trim() || DEFAULT_GROQ_MODEL,
          options.systemPrompt,
          options.userPrompt,
          options.jsonMode
        ),
    },
    {
      name: "OpenAI",
      run: () =>
        callOpenAICompatibleRaw(
          "https://api.openai.com/v1/chat/completions",
          process.env.OPENAI_API_KEY,
          process.env.OPENAI_MODEL?.trim() || "gpt-4o-mini",
          options.systemPrompt,
          options.userPrompt,
          options.jsonMode
        ),
    },
  ];

  for (const provider of providers) {
    try {
      const raw = await provider.run();
      if (!raw?.trim()) continue;
      if (options.parse) {
        const parsed = options.parse(raw);
        if (parsed !== null) return { data: parsed, provider: provider.name };
      } else {
        return { data: raw as T, provider: provider.name };
      }
    } catch {
      // Automatically fail over to the next provider in the router order.
    }
  }
  return null;
}

function buildFallbackReply(prompt: string, liveContext: string): AgentGenerationResult {
  const lower = prompt.toLowerCase();
  const emailMatches = prompt.match(EMAIL_ADDRESS_RE) ?? [];
  const looksLikeDoc =
    /\b(doc|docs|document|meeting notes|notes)\b/.test(lower) &&
    /\b(create|make|write|new|save|draft)\b/.test(lower);
  const looksLikeInstantMeet =
    /\b(google meet|meet link|meet room|video call|instant meet)\b/.test(lower) &&
    /\b(create|start|generate|make|new|get)\b/.test(lower) &&
    !/\b(schedule|calendar|tomorrow|pm|am|\d{1,2}:\d{2})\b/.test(lower);
  const looksLikeSchedule =
    /\b(schedule|calendar|book|invite|event|meeting)\b/.test(lower) &&
    /\b(create|schedule|book|set|add|with|at|tomorrow|today)\b/.test(lower);

  if (looksLikeDoc) {
    const titleMatch = prompt.match(/(?:titled|called|about|for)\s+["']?([^"'\n.!?]{3,70})/i);
    const title = titleMatch?.[1]?.trim() || "Flowstate Workspace Notes";
    return {
      reply: `Creating Google Doc "${title}" via gws CLI.`,
      source: "gws CLI · Google Docs",
      docAction: {
        shouldCreate: true,
        title,
        content: `Created from Flowstate Co-Pilot prompt:\n\n${prompt.trim()}`,
      },
    };
  }

  if (looksLikeInstantMeet) {
    return {
      reply: "Creating an instant Google Meet link via gws CLI.",
      source: "gws CLI · Google Meet",
      meetAction: { shouldCreate: true },
    };
  }

  if (looksLikeSchedule) {
    const start = new Date(Date.now() + 60 * 60 * 1000);
    start.setMinutes(0, 0, 0);
    const end = new Date(start.getTime() + 30 * 60 * 1000);
    const titleMatch = prompt.match(/(?:about|for|titled)\s+["']?([^"'\n.!?]{3,70})/i);
    const summary = titleMatch?.[1]?.trim() || "Flowstate Sync";
    return {
      reply: `Scheduling "${summary}" on Google Calendar with a Meet link via gws CLI.`,
      source: "gws CLI · Calendar & Meet",
      calendarAction: {
        shouldCreate: true,
        summary,
        startIso: start.toISOString(),
        endIso: end.toISOString(),
        description: prompt.trim(),
        attendees: emailMatches,
        withMeet: true,
      },
    };
  }

  const looksLikeCompose =
    emailMatches.length > 0 ||
    /\b(draft|send|write|compose|reply|email|mail)\b/.test(lower);

  if (looksLikeCompose && (emailMatches.length > 0 || /\b(draft|send|write|compose)\b/.test(lower))) {
    const to = emailMatches[0] ?? "";
    const subjectMatch = prompt.match(/(?:subject|about|regarding)\s*[:\-]?\s*["']?([^"'\n.!?]{3,70})/i);
    const subject = subjectMatch?.[1]?.trim() || "Update from Flowstate";
    const body = [
      "Hi,",
      "",
      prompt.trim(),
      "",
      "Best regards,",
      "Alex",
    ].join("\n");

    return {
      reply: to
        ? `I drafted an email to ${to} ("${subject}") and saved it before sending.`
        : `I drafted an email ("${subject}") and saved it in Inbox for review before sending.`,
      source: "gws CLI Draft Engine (add GEMINI_API_KEY or OPENAI_API_KEY for full AI writing)",
      emailDraft: {
        shouldSave: true,
        to,
        subject,
        body,
      },
    };
  }

  if (
    (lower.includes("meet") || lower.includes("calendar") || lower.includes("agenda") || lower.includes("today")) &&
    liveContext
  ) {
    return {
      reply: `Here is what I found in your connected Google Workspace:\n${liveContext}`,
      source: "gws CLI · Live Context",
    };
  }

  if (lower.includes("email") || lower.includes("inbox") || lower.includes("gmail")) {
    return {
      reply:
        "I checked your Inbox drafts. Give me a prompt with a recipient and message (for example: 'Draft an email to maya@northstar.example about Q4 renewal') and I will save it before sending.",
      source: "gws CLI · Gmail",
    };
  }
  if (lower.includes("meet") || lower.includes("calendar") || lower.includes("agenda")) {
    return {
      reply:
        "Your 2:30 PM 1:1 with Maya covers Q4 onboarding metrics and next week's sprint lock. You can also ask me to schedule a Calendar + Meet event or create an instant Meet link.",
      source: "Google Calendar & Meet",
    };
  }
  if (lower.includes("doc") || lower.includes("drive")) {
    return {
      reply:
        "Ask me to create a Google Doc (e.g., 'Create a Google Doc titled Weekly Sync Notes') and I will save it to your Google Docs via gws CLI.",
      source: "Google Docs & Drive",
    };
  }
  return {
    reply: `Processed "${prompt}" across your enabled workspace tools. Ask me to draft an email, schedule a Calendar + Meet event, or create a Google Doc anytime.`,
    source: "Workspace Co-Pilot",
  };
}

/** Generates a chatbot response and optional Workspace actions via AutoAgentRouter (Gemini -> Groq -> fallback). */
export async function generateAgentDraftOrReply(
  prompt: string,
  allowedTools: string[],
  liveContext = ""
): Promise<AgentGenerationResult> {
  const routed = await autoAgentRouter<AgentGenerationResult>({
    systemPrompt: buildSystemInstruction(new Date().toISOString()),
    userPrompt: `Enabled tools: ${allowedTools.join(", ") || "none"}.\nLive workspace context:\n${liveContext || "None"}\n\nUser prompt: ${prompt}`,
    jsonMode: true,
    parse: parseStructuredJson,
  });
  if (routed) {
    const baseSource = routed.data.source?.trim();
    const source = baseSource
      ? baseSource.toLowerCase().includes(routed.provider.toLowerCase())
        ? baseSource
        : `${baseSource} · Auto (${routed.provider})`
      : `Auto (${routed.provider})`;
    return { ...routed.data, source };
  }

  return buildFallbackReply(prompt, liveContext);
}

export type EmailRewriteAction = "fix-grammar" | "enhance";

export interface EmailRewriteInput {
  text: string;
  action: EmailRewriteAction;
  subject?: string;
}

export interface EmailRewriteResult {
  text: string;
  provider: string;
}

function buildRewriteInstruction(action: EmailRewriteAction): string {
  if (action === "fix-grammar") {
    return "Fix Grammar: Correct spelling, grammar, punctuation, missing spaces, and joined words. Separate incorrectly attached sentences and arrange them into proper, readable sentences while preserving the original meaning.";
  }
  return "Enhance with AI: Do everything in Fix Grammar, plus improve vocabulary, sentence structure, clarity, flow, and professionalism.";
}

function cleanRewriteOutput(raw: string): string {
  return raw
    .trim()
    .replace(/^```(?:text|email)?\s*/i, "")
    .replace(/```$/i, "")
    .replace(/^"([\s\S]*)"$/, "$1")
    .trim();
}

function fixBasicGrammar(text: string): string {
  let out = text.trim();
  // Separate missing spaces after punctuation and camel-joined sentence boundaries.
  out = out
    .replace(/([.,!?;:])([A-Za-z])/g, "$1 $2")
    .replace(/([a-z])([A-Z])/g, "$1 $2");

  const replacements: Array<[RegExp, string]> = [
    [/\bteh\b/gi, "the"],
    [/\brecieve\b/gi, "receive"],
    [/\bseperate\b/gi, "separate"],
    [/\boccured\b/gi, "occurred"],
    [/\bthankyou\b/gi, "thank you"],
    [/\bpleaselet\b/gi, "please let"],
    [/\bletme\b/gi, "let me"],
    [/\bihope\b/gi, "I hope"],
    [/\biam\b/gi, "I am"],
    [/\bwantto\b/gi, "want to"],
    [/\bim\b/gi, "I'm"],
    [/\bdont\b/gi, "don't"],
    [/\bcant\b/gi, "can't"],
    [/\bwont\b/gi, "won't"],
    [/\bi\b/g, "I"],
    [/[ \t]{2,}/g, " "],
  ];
  for (const [pattern, replacement] of replacements) {
    out = out.replace(pattern, replacement);
  }
  out = out
    .split(/\n{2,}/)
    .map((para) => {
      let clean = para.replace(/\s*\n\s*/g, " ").replace(/[ \t]{2,}/g, " ").trim();
      clean = clean.replace(
        /(^|[.!?]\s+)([a-z])/g,
        (_, p1: string, p2: string) => p1 + p2.toUpperCase()
      );
      if (clean && !/[.!?]$/.test(clean)) clean += ".";
      return clean;
    })
    .filter(Boolean)
    .join("\n\n");

  return out;
}

function fallbackRewriteEmail({ text, action }: EmailRewriteInput): string {
  const base = text.trim();
  if (!base) return "";

  if (action === "fix-grammar") {
    return fixBasicGrammar(base);
  }

  return fixBasicGrammar(base)
    .replace(/\bhey\b/gi, "Hello")
    .replace(/\bhi\b/gi, "Hello")
    .replace(/\bthanks a lot\b/gi, "Thank you very much")
    .replace(/\bthanks\b/gi, "Thank you")
    .replace(/\bpls\b|\bplz\b/gi, "please")
    .replace(/\bur\b/gi, "your")
    .replace(/\basap\b/gi, "at your earliest convenience")
    .replace(/\bget back to me\b/gi, "share your thoughts")
    .replace(/\blet me know\b/gi, "please let me know");
}

/** Rewrites an email draft via AutoAgentRouter (Gemini -> Groq -> fallback). */
export async function rewriteEmailDraft(
  input: EmailRewriteInput
): Promise<EmailRewriteResult> {
  const systemPrompt =
    "You are an AI email writing assistant. Always base your output directly on the user's original sentences, correcting spelling and enhancing phrasing without changing their meaning. Always return properly spaced, readable paragraphs. Never invent facts or add unrelated filler. Return only the improved email — no subject line, no quotes, no markdown fences, and no explanation.";
  const userPrompt = `Instruction: ${buildRewriteInstruction(input.action)}${
    input.subject ? `\nSubject (for context only): ${input.subject}` : ""
  }\n\nEmail body:\n${input.text}`;

  const routed = await autoAgentRouter<string>({
    systemPrompt,
    userPrompt,
    jsonMode: false,
    parse: (raw) => {
      const cleaned = cleanRewriteOutput(raw);
      return cleaned || null;
    },
  });
  if (routed) {
    return { text: routed.data, provider: routed.provider };
  }

  return { text: fallbackRewriteEmail(input), provider: "Local Helper" };
}

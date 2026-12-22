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

async function callGemini(
  prompt: string,
  allowedTools: string[],
  liveContext: string
): Promise<AgentGenerationResult | null> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;

  const model = process.env.GEMINI_MODEL?.trim() || "gemini-2.5-flash";
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model
  )}:generateContent?key=${encodeURIComponent(apiKey)}`;

  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      systemInstruction: {
        parts: [{ text: buildSystemInstruction(new Date().toISOString()) }],
      },
      contents: [
        {
          role: "user",
          parts: [
            {
              text: `Enabled tools: ${allowedTools.join(", ") || "none"}.\nLive workspace context:\n${liveContext || "None"}\n\nUser prompt: ${prompt}`,
            },
          ],
        },
      ],
      generationConfig: {
        responseMimeType: "application/json",
      },
    }),
  });

  if (!res.ok) return null;
  const json = (await res.json()) as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
  };
  const text = json.candidates?.[0]?.content?.parts?.[0]?.text ?? "";
  return parseStructuredJson(text);
}

async function callOpenAICompatible(
  endpoint: string,
  apiKey: string | undefined,
  model: string,
  prompt: string,
  allowedTools: string[],
  liveContext: string
): Promise<AgentGenerationResult | null> {
  const trimmedKey = apiKey?.trim();
  if (!trimmedKey) return null;

  const res = await fetch(endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${trimmedKey}`,
    },
    body: JSON.stringify({
      model,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: buildSystemInstruction(new Date().toISOString()) },
        {
          role: "user",
          content: `Enabled tools: ${allowedTools.join(", ") || "none"}.\nLive workspace context:\n${liveContext || "None"}\n\nUser prompt: ${prompt}`,
        },
      ],
    }),
  });

  if (!res.ok) return null;
  const json = (await res.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  const text = json.choices?.[0]?.message?.content ?? "";
  return parseStructuredJson(text);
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
  if (lower.includes("revenue") || lower.includes("sheet") || lower.includes("chart")) {
    return {
      reply:
        "Friday's growth campaign added $11,420 in Product renewals, pushing weekly revenue to $48,290 (+18.6% MoM).",
      source: "Google Sheets · Analytics",
    };
  }

  return {
    reply: `Processed "${prompt}" across your enabled workspace tools. Ask me to draft an email, schedule a Calendar + Meet event, or create a Google Doc anytime.`,
    source: "Workspace Co-Pilot",
  };
}

/** Generates a chatbot response and optional Workspace actions using Gemini, OpenAI, Groq, or fallback. */
export async function generateAgentDraftOrReply(
  prompt: string,
  allowedTools: string[],
  liveContext = ""
): Promise<AgentGenerationResult> {
  try {
    const geminiResult = await callGemini(prompt, allowedTools, liveContext);
    if (geminiResult) return geminiResult;
  } catch {
    // Fall through to OpenAI, Groq, or deterministic fallback.
  }

  try {
    const openaiResult = await callOpenAICompatible(
      "https://api.openai.com/v1/chat/completions",
      process.env.OPENAI_API_KEY,
      process.env.OPENAI_MODEL?.trim() || "gpt-4o-mini",
      prompt,
      allowedTools,
      liveContext
    );
    if (openaiResult) return openaiResult;
  } catch {
    // Fall through to Groq or deterministic fallback.
  }

  try {
    const groqResult = await callOpenAICompatible(
      "https://api.groq.com/openai/v1/chat/completions",
      process.env.GROQ_API_KEY,
      process.env.GROQ_MODEL?.trim() || "llama-3.3-70b-versatile",
      prompt,
      allowedTools,
      liveContext
    );
    if (groqResult) return groqResult;
  } catch {
    // Fall through to deterministic fallback.
  }

  return buildFallbackReply(prompt, liveContext);
}

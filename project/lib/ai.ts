export interface GeneratedEmailDraft {
  shouldSave: boolean;
  to: string;
  subject: string;
  body: string;
}

export interface AgentGenerationResult {
  reply: string;
  source: string;
  emailDraft?: GeneratedEmailDraft;
}

const EMAIL_ADDRESS_RE = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i;

const SYSTEM_INSTRUCTION = `You are Flowstate Co-Pilot inside a Google Workspace dashboard connected via the gws CLI.
Return ONLY valid JSON matching this schema:
{
  "reply": "concise helpful response to the user",
  "source": "short tool attribution label",
  "emailDraft": {
    "shouldSave": boolean,
    "to": "recipient email if known, or empty string",
    "subject": "clear email subject",
    "body": "polite complete email body ready for review before sending"
  }
}
Rules:
- Whenever the user asks to write, draft, reply to, or send an email/message to someone, set "emailDraft.shouldSave": true so the email is saved as a draft before sending.
- If the request is NOT about writing or sending an email, omit "emailDraft" or set "shouldSave": false.`;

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

    return {
      reply: parsed.reply.trim(),
      source:
        typeof parsed.source === "string" && parsed.source.trim()
          ? parsed.source.trim()
          : "Flowstate Co-Pilot",
      emailDraft: validDraft,
    };
  } catch {
    return null;
  }
}

async function callGemini(prompt: string, allowedTools: string[]): Promise<AgentGenerationResult | null> {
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
      systemInstruction: { parts: [{ text: SYSTEM_INSTRUCTION }] },
      contents: [
        {
          role: "user",
          parts: [
            {
              text: `Enabled workspace tools: ${allowedTools.join(", ") || "none"}.\nUser prompt: ${prompt}`,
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

async function callOpenAI(prompt: string, allowedTools: string[]): Promise<AgentGenerationResult | null> {
  const apiKey = process.env.OPENAI_API_KEY?.trim();
  if (!apiKey) return null;

  const model = process.env.OPENAI_MODEL?.trim() || "gpt-4o-mini";
  const res = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: SYSTEM_INSTRUCTION },
        {
          role: "user",
          content: `Enabled workspace tools: ${allowedTools.join(", ") || "none"}.\nUser prompt: ${prompt}`,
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

function buildFallbackReply(prompt: string): AgentGenerationResult {
  const lower = prompt.toLowerCase();
  const emailMatch = prompt.match(EMAIL_ADDRESS_RE);
  const looksLikeCompose =
    Boolean(emailMatch) ||
    /\b(draft|send|write|compose|reply|email|mail)\b/.test(lower);

  if (looksLikeCompose && (emailMatch || /\b(draft|send|write|compose)\b/.test(lower))) {
    const to = emailMatch?.[0] ?? "";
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
        "Your 2:30 PM 1:1 with Maya covers Q4 onboarding metrics, open Zendesk escalations, and next week's sprint lock.",
      source: "Google Calendar & Meet",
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
    reply: `Processed "${prompt}" across your enabled workspace tools. Ask me to draft or send an email anytime—I will save the draft first before sending.`,
    source: "Workspace Co-Pilot",
  };
}

/** Generates a chatbot response and optional email draft using Gemini, OpenAI, or fallback. */
export async function generateAgentDraftOrReply(
  prompt: string,
  allowedTools: string[]
): Promise<AgentGenerationResult> {
  try {
    const geminiResult = await callGemini(prompt, allowedTools);
    if (geminiResult) return geminiResult;
  } catch {
    // Fall through to OpenAI or deterministic fallback.
  }

  try {
    const openaiResult = await callOpenAI(prompt, allowedTools);
    if (openaiResult) return openaiResult;
  } catch {
    // Fall through to deterministic fallback.
  }

  return buildFallbackReply(prompt);
}

import { NextResponse } from "next/server";
import { type EmailRewriteAction, rewriteEmailDraft } from "@/lib/ai";
import { recordActivityHistory } from "@/lib/store";

const ALLOWED_ACTIONS = new Set<EmailRewriteAction>(["fix-grammar", "enhance"]);

const ACTION_LABELS: Record<EmailRewriteAction, string> = {
  "fix-grammar": "Fix Grammar",
  enhance: "Enhance with AI",
};

export async function POST(request: Request) {
  let body: {
    text?: string;
    action?: string;
    subject?: string;
  };
  try {
    body = (await request.json()) as {
      text?: string;
      action?: string;
      subject?: string;
    };
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const text = body.text?.trim() ?? "";
  if (!text) {
    return NextResponse.json(
      { error: "Write a message first before using AI rewrite tools." },
      { status: 400 }
    );
  }
  if (text.length > 6000) {
    return NextResponse.json(
      { error: "Message is too long to rewrite (max 6,000 characters)." },
      { status: 400 }
    );
  }

  const action = body.action as EmailRewriteAction;
  if (!ALLOWED_ACTIONS.has(action)) {
    return NextResponse.json({ error: "Unsupported rewrite action." }, { status: 400 });
  }

  const result = await rewriteEmailDraft({
    text,
    action,
    subject: body.subject?.trim(),
  });

  await recordActivityHistory({
    service: "gmail",
    action: "AI Email Rewrite",
    title: body.subject?.trim() || ACTION_LABELS[action],
    detail: `${ACTION_LABELS[action]} via ${result.provider}`,
    status: "updated",
    metadata: {
      rewriteAction: action,
      provider: result.provider,
    },
  });

  return NextResponse.json({
    text: result.text,
    provider: result.provider,
    action,
  });
}

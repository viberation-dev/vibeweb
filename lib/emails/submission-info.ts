/*
 * The moderator's question to whoever sent a tool or skill in.
 *
 * Pure and alias-free so it runs under plain `node --test`. The name was typed
 * by a stranger and the note by staff, so both are escaped.
 */

import { escapeHtml, type RenderedEmail } from "./welcome.ts";

const FONT = "-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif";

export function renderSubmissionInfoEmail({ name, note }: { name: string; note: string }): RenderedEmail {
  // A line break in a subject is not a subject.
  const subject = `A question about ${name.replace(/\s+/g, " ")}`;
  const intro = `Thanks for sending ${name} to Viberation. Before we can list it, we need to know a little more:`;
  const outro = "Reply to this email with the answer and we'll pick it up from there.";
  const footer = "You are getting this because this address was given when it was submitted.";

  const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8" /><meta name="viewport" content="width=device-width, initial-scale=1" /><title>${escapeHtml(subject)}</title></head>
<body style="margin:0;padding:0;background-color:#fffff2;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td align="center" style="padding:40px 16px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:560px;"><tr><td style="padding:40px;background-color:#ffffff;border:1px solid #e3e3d2;border-radius:24px;font-family:${FONT};font-size:16px;line-height:26px;color:#1a1a18;word-break:break-word;">
<p style="margin:0 0 16px 0;">${escapeHtml(intro)}</p>
<p style="margin:0 0 16px 0;padding:18px 20px;background-color:#f2f2e4;border-radius:14px;white-space:pre-wrap;">${escapeHtml(note)}</p>
<p style="margin:0;">${escapeHtml(outro)}</p>
</td></tr><tr><td align="center" style="padding:28px 16px 0 16px;font-family:${FONT};font-size:12px;line-height:20px;color:#5a5a54;">${footer}</td></tr></table>
</td></tr></table>
</body></html>`;

  return { subject, html, text: [intro, "", note, "", outro, "", footer].join("\n") };
}

import { renderInviteEmail } from "@/emails/invite";
import { isEmailKind, sampleEmail } from "@/emails/samples";

/**
 * An invite email as the raw HTML a mail app gets, filled in with the demo's
 * people: /email/invite, /email/reminder, /email/joined. ?scheme=light or
 * dark pins one mode for a preview; without it the email follows the
 * reader's system, as it would in their inbox.
 */
export async function GET(req: Request, { params }: { params: Promise<{ template: string }> }) {
  const { template } = await params;
  if (!isEmailKind(template)) return new Response("No such email", { status: 404 });
  const url = new URL(req.url);
  const s = url.searchParams.get("scheme");
  const scheme = s === "light" || s === "dark" ? s : "auto";
  const html = renderInviteEmail(sampleEmail(template, url.origin, scheme));
  return new Response(html, { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" } });
}

import { initials } from "@/lib/chat/avatar";
import type { AvatarTone } from "@/lib/chat/types";
import { DARK, FONT, LIGHT, RADIUS, TYPE, tone, type Palette } from "./tokens";

/**
 * The emails around an invite, as one template in three moments:
 *
 * - invite: a friend asks you onto nod.
 * - reminder: a few days on, the one nudge we send (their "typing" dots).
 * - joined: back to the friend who asked, once you're in.
 *
 * Email-safe on purpose: tables for layout, every style inline, 600px wide,
 * no outside CSS. Geist, the app's face, comes from our own server for the
 * mail apps that load fonts. The one <style> block only adds what inline
 * styles can't: dark mode (Apple Mail, iOS Mail, Outlook.com) and a narrow
 * screen. Clients that ignore it get the light email, which reads fine
 * everywhere. Images are the nod mark as PNGs (public/emails), since mail
 * apps don't show SVG.
 */

export type InviteEmailKind = "invite" | "reminder" | "joined";

export interface EmailPerson {
  name: string;
  fullName: string;
  tone: AvatarTone;
  photo?: string;
}

export interface InviteEmail {
  kind: InviteEmailKind;
  /** invite and reminder: who invited you. joined: who just joined. */
  friend: EmailPerson;
  /** joined: you, the friend who sent the invite (and gets this email). */
  you?: EmailPerson;
  /** The address it's sent to, named in the footer. */
  to: string;
  /** Where the button goes: the invite link, or the new chat. */
  link: string;
  /** The link as it's written under the button, if not the link itself (a preview's button opens the prototype). */
  shownLink?: string;
  /** An absolute origin for the images, e.g. https://nod.app */
  assets: string;
  /** invite: what the friend wrote, if they changed it. */
  note?: string;
  /** reminder: how long ago they asked. */
  daysAgo?: number;
  /** Previews only: pin the email to one mode. Real sends leave it "auto". */
  scheme?: "auto" | "light" | "dark";
}

/** The note an invite carries unless the friend writes their own (Invite.tsx says the same). */
export const DEFAULT_NOTE = "Join me on nod, where we talk things through and keep what matters.";

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const bare = (url: string) => url.replace(/^https?:\/\//, "");

/** Subject, preview line, title, the line under it, the button, and the footer's reason. */
export function inviteCopy(e: InviteEmail) {
  const f = e.friend.name;
  switch (e.kind) {
    case "invite":
      return {
        subject: `${f} invited you to nod`,
        preheader: `${f} is on nod and saved you a seat.`,
        title: `${f} invited you to nod`,
        lede: "nod is where groups get on the same page. Chat, decide together and keep what matters, in one place.",
        cta: `Join ${f} on nod`,
        why: `${f} sent this invite to ${e.to}. Don’t know ${f}? Ignore this email. We send one reminder at most.`,
      };
    case "reminder": {
      const days = e.daysAgo ?? 3;
      return {
        subject: `${f} is still waiting for you`,
        preheader: "Your invite to nod is still open.",
        // Broken after "still", so it never leaves "you" alone on the second line.
        title: `${f} is still\nwaiting for you`,
        lede: `${f} invited you to nod ${days === 1 ? "yesterday" : `${days} days ago`}. Join, and your chat with ${f} is ready.`,
        cta: `Join ${f} on nod`,
        why: `This is the only reminder. We won’t email ${e.to} about ${f}’s invite again.`,
      };
    }
    case "joined":
      return {
        subject: `${f} joined nod`,
        preheader: "Your invite worked. Say hi.",
        title: `${f} joined nod`,
        lede: `Your invite worked. Say hi, or add ${f} to a group.`,
        cta: `Say hi to ${f}`,
        why: `You get this because you invited ${f} to nod. Turn these off in Settings › Notifications.`,
      };
  }
}

/* ------------------------------------------------------------------ parts */

const TABLE = 'role="presentation" cellpadding="0" cellspacing="0" border="0"';
const text = (t: { size: number; line: number; weight: number }) =>
  `font-family:${FONT};font-size:${t.size}px;line-height:${t.line}px;font-weight:${t.weight};mso-line-height-rule:exactly;`;

/** The app's avatar: a rounded square (30% corners), the photo or initials on the person's tone, white on it. */
function avatar(p: EmailPerson, size: number, extra = "", cls = "") {
  const r = Math.round(size * 0.3);
  if (p.photo) {
    return `<img class="${cls}" src="${esc(p.photo)}" width="${size}" height="${size}" alt="${esc(p.fullName)}" style="display:block;width:${size}px;height:${size}px;border-radius:${r}px;object-fit:cover;${extra}">`;
  }
  const glyph = initials(p.fullName) || "•";
  const fs = Math.round(size * (glyph.length > 1 ? 0.36 : 0.44));
  return `<div class="${cls}" role="img" aria-label="${esc(p.fullName)}" style="width:${size}px;height:${size}px;border-radius:${r}px;background-color:${tone(p.tone)};color:#FFFFFF;text-align:center;font-family:${FONT};font-size:${fs}px;line-height:${size}px;font-weight:600;letter-spacing:-0.01em;mso-line-height-rule:exactly;${extra}">${esc(glyph)}</div>`;
}

/** The light image, and its dark twin that only dark mode shows. */
function swapImage(name: string, w: number, h: number, alt: string, assets: string, align: "center" | "left" = "center") {
  const margin = align === "center" ? "margin:0 auto;" : "";
  const light = `<img class="e-light" src="${assets}/emails/${name}-ink.png" width="${w}" height="${h}" alt="${alt}" style="display:block;${margin}border:0;outline:none;width:${w}px;height:${h}px;">`;
  const dark = `<!--[if !mso]><!--><div class="e-dark" style="display:none;overflow:hidden;max-height:0;mso-hide:all;"><img src="${assets}/emails/${name}-white.png" width="${w}" height="${h}" alt="${alt}" style="display:block;${margin}border:0;outline:none;width:${w}px;height:${h}px;"></div><!--<![endif]-->`;
  return light + dark;
}

/** A text's widest, as on a phone: about two thirds of the screen, so a long one wraps like a message. */
const BUBBLE_MAX = 240;

/** A message from them, with their face beside it: the app's bubble, its corner tucked toward the face. */
function bubble(p: EmailPerson, c: Palette, body: string, pad = "9px 14px") {
  return `
<table ${TABLE} align="center" style="margin:28px auto 0;">
  <tr>
    <td valign="bottom" style="padding:0 8px 0 0;">${avatar(p, 28)}</td>
    <td class="e-bubble" valign="middle" style="background-color:${c.bubble};border-radius:${RADIUS.lg}px ${RADIUS.lg}px ${RADIUS.lg}px 6px;padding:${pad};text-align:left;color:${c.ink};max-width:${BUBBLE_MAX}px;${text(TYPE.subhead)}"><div style="max-width:${BUBBLE_MAX}px;">${body}</div></td>
  </tr>
</table>`;
}

/** Three dots, as the chat's typing bubble draws them (7px, 4px apart): the mark's own idea. */
function typingDots(c: Palette) {
  const dot = (o: number, gap: number) =>
    `<td style="padding:0 ${gap}px 0 0;font-size:0;line-height:0;"><div class="e-dot" style="width:7px;height:7px;border-radius:${RADIUS.pill}px;background-color:${c.ink3};opacity:${o};font-size:0;line-height:0;">&nbsp;</div></td>`;
  return `<table ${TABLE} style="font-size:0;line-height:0;"><tr>${dot(1, 4)}${dot(0.7, 4)}${dot(0.45, 0)}</tr></table>`;
}

/** Two faces, the second over the first's edge: you and them. */
function pair(a: EmailPerson, b: EmailPerson, c: Palette) {
  return `
<table ${TABLE} align="center">
  <tr>
    <td>${avatar(a, 64)}</td>
    <td style="padding:0;">${avatar(b, 64, `margin-left:-16px;border:3px solid ${c.card};`, "e-ring")}</td>
  </tr>
</table>`;
}

/** The app's primary button: ink, the page colour on it, 50px tall, --r-md corners. */
function button(label: string, href: string, c: Palette) {
  return `
<table ${TABLE} align="center" width="100%" style="max-width:340px;margin:28px auto 0;">
  <tr>
    <td class="e-btn" align="center" bgcolor="${c.button}" style="background-color:${c.button};border-radius:${RADIUS.md}px;">
      <a class="e-btn-a" href="${esc(href)}" target="_blank" style="display:block;padding:15px 24px;color:${c.buttonInk};text-decoration:none;border-radius:${RADIUS.md}px;${text({ ...TYPE.headline, line: 20 })}">${esc(label)}</a>
    </td>
  </tr>
</table>`;
}

/* ------------------------------------------------------------------ dark mode */

function darkRules(prefix = "") {
  const d = DARK;
  const r = (sel: string, body: string) => sel.split(",").map((x) => `${prefix}${x.trim()}`).join(",") + `{${body}}`;
  return [
    r(".e-page", `background-color:${d.page}!important;`),
    r(".e-card", `background-color:${d.card}!important;border-color:${d.line}!important;`),
    r(".e-ink", `color:${d.ink}!important;`),
    r(".e-ink2", `color:${d.ink2}!important;`),
    r(".e-ink3", `color:${d.ink3}!important;`),
    r(".e-bubble", `background-color:${d.bubble}!important;color:${d.ink}!important;`),
    r(".e-dot", `background-color:${d.ink3}!important;`),
    r(".e-btn", `background-color:${d.button}!important;`),
    r(".e-btn-a", `color:${d.buttonInk}!important;`),
    r(".e-link", `color:${d.link}!important;`),
    r(".e-ring", `border-color:${d.card}!important;`),
    r(".e-light", "display:none!important;"),
    r(".e-dark", "display:block!important;max-height:none!important;overflow:visible!important;"),
  ].join("\n");
}

/**
 * Geist, the app's face, for the mail apps that load fonts (Apple Mail, iOS Mail, Samsung, Thunderbird);
 * the rest use the system face from FONT. Served from public/emails/fonts, the same variable font the app loads.
 * Outlook on Windows never sees it: given a font it can't load, it falls back to Times, so it gets Segoe UI.
 */
function fontBlock(assets: string) {
  const face = (file: string, range: string) =>
    `@font-face{font-family:'Geist';font-style:normal;font-weight:100 900;font-display:swap;src:url('${assets}/emails/fonts/${file}') format('woff2');unicode-range:${range};}`;
  return `<!--[if !mso]><!--><style>
${face("geist-latin.woff2", "U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD")}
${face("geist-latin-ext.woff2", "U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C4,U+2113,U+2C60-2C7F,U+A720-A7FF")}
</style><!--<![endif]-->
<!--[if mso]><style>body,table,td,p,a,h1,div{font-family:'Segoe UI',Arial,sans-serif!important;}</style><![endif]-->`;
}

function styleBlock(scheme: InviteEmail["scheme"]) {
  const base = `
:root{color-scheme:${scheme === "auto" ? "light dark" : scheme};supported-color-schemes:${scheme === "auto" ? "light dark" : scheme};}
body{margin:0;padding:0;width:100%!important;-webkit-text-size-adjust:100%;-ms-text-size-adjust:100%;}
table{border-collapse:separate;mso-table-lspace:0;mso-table-rspace:0;}
img{-ms-interpolation-mode:bicubic;}
a[x-apple-data-detectors]{color:inherit!important;text-decoration:none!important;}
@media (max-width:660px){
  .e-wrap{width:100%!important;}
  .e-outer{padding-left:16px!important;padding-right:16px!important;}
  .e-pad{padding-left:32px!important;padding-right:32px!important;}
  .e-title{font-size:24px!important;line-height:30px!important;}
}`;
  if (scheme === "light") return base;
  if (scheme === "dark") return `${base}\n${darkRules()}`;
  // Apple Mail and iOS Mail read the media query; Outlook.com marks its dark mode with data-ogsc / data-ogsb.
  return `${base}
@media (prefers-color-scheme:dark){
${darkRules()}
}
${darkRules("[data-ogsc] ")}
${darkRules("[data-ogsb] ")}`;
}

/* ------------------------------------------------------------------ the email */

export function renderInviteEmail(e: InviteEmail): string {
  const scheme = e.scheme ?? "auto";
  // A pinned dark preview starts dark inline too, so nothing flashes light first.
  const c = scheme === "dark" ? DARK : LIGHT;
  const copy = inviteCopy(e);
  const f = e.friend;

  const top =
    e.kind === "joined" && e.you
      ? pair(e.you, f, c)
      : `<table ${TABLE} align="center"><tr><td>${avatar(f, 72)}</td></tr></table>`;

  const middle =
    e.kind === "invite"
      ? bubble(f, c, esc(e.note?.trim() || DEFAULT_NOTE))
      : e.kind === "reminder"
        ? bubble(f, c, typingDots(c), "14px 16px")
        : "";

  // Narrower than the title above it, so the title reads as the line and this as its note.
  const ledeMax = e.kind === "joined" ? 220 : 310;
  const lede = `<p class="e-ink2" style="margin:10px auto 0;max-width:${ledeMax}px;color:${c.ink2};${text(TYPE.subhead)}">${esc(copy.lede)}</p>`;

  return `<!DOCTYPE html>
<html lang="en" xmlns="http://www.w3.org/1999/xhtml" xmlns:v="urn:schemas-microsoft-com:vml" xmlns:o="urn:schemas-microsoft-com:office:office">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="x-apple-disable-message-reformatting">
<meta name="format-detection" content="telephone=no,address=no,email=no,date=no,url=no">
<meta name="color-scheme" content="${scheme === "auto" ? "light dark" : scheme}">
<meta name="supported-color-schemes" content="${scheme === "auto" ? "light dark" : scheme}">
<title>${esc(copy.subject)}</title>
<!--[if mso]><noscript><xml><o:OfficeDocumentSettings><o:PixelsPerInch>96</o:PixelsPerInch></o:OfficeDocumentSettings></xml></noscript><![endif]-->
${fontBlock(e.assets)}
<style>${styleBlock(scheme)}
</style>
</head>
<body class="e-page" style="margin:0;padding:0;background-color:${c.page};">
<div style="display:none;max-height:0;overflow:hidden;mso-hide:all;font-size:1px;line-height:1px;color:${c.page};">${esc(copy.preheader)}${"&#847;&zwnj;&nbsp;".repeat(40)}</div>
<table ${TABLE} width="100%" class="e-page" bgcolor="${c.page}" style="background-color:${c.page};">
  <tr>
    <td align="center" class="e-outer" style="padding:40px 24px 48px;">
      <!--[if mso]><table ${TABLE} width="600" align="center"><tr><td><![endif]-->
      <table ${TABLE} width="600" class="e-wrap" style="width:600px;max-width:600px;">
        <tr>
          <td align="center" style="padding:0 0 28px;">
            <a href="${esc(e.assets)}" target="_blank" style="text-decoration:none;">${swapImage("nod-lockup", 92, 28, "nod", e.assets)}</a>
          </td>
        </tr>
        <tr>
          <td class="e-card e-pad" align="center" bgcolor="${c.card}" style="background-color:${c.card};border:1px solid ${c.line};border-radius:${RADIUS.xl}px;padding:48px 80px 44px;">
            ${top}
            <h1 class="e-ink e-title" style="margin:24px 0 0;color:${c.ink};letter-spacing:-0.02em;${text(TYPE.title1)}">${esc(copy.title).replace(/\n/g, "<br>")}</h1>
            ${lede}
            ${middle}
            ${button(copy.cta, e.link, c)}
            <p class="e-ink3" style="margin:18px 0 0;color:${c.ink3};${text(TYPE.footnote)}">Or open <a class="e-link" href="${esc(e.link)}" target="_blank" style="color:${c.link};text-decoration:none;font-weight:500;">${esc(bare(e.shownLink ?? e.link))}</a> on your phone.</p>
          </td>
        </tr>
        <tr>
          <td align="center" class="e-pad" style="padding:32px 80px 0;">
            ${swapImage("nod-mark", 30, 20, "nod", e.assets)}
            <p class="e-ink3" style="margin:12px 0 0;color:${c.ink3};${text({ ...TYPE.caption1, weight: 600 })}">nod · on the same page</p>
            <p class="e-ink3" style="margin:6px auto 0;max-width:420px;color:${c.ink3};${text(TYPE.caption1)}">${esc(copy.why)}</p>
          </td>
        </tr>
      </table>
      <!--[if mso]></td></tr></table><![endif]-->
    </td>
  </tr>
</table>
</body>
</html>`;
}

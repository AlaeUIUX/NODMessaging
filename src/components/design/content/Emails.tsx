"use client";

import { useEffect, useRef, useState } from "react";
import { inviteCopy, type InviteEmailKind } from "@/emails/invite";
import { EMAIL_KINDS, sampleEmail } from "@/emails/samples";
import { DARK, LIGHT, RADIUS, type Palette } from "@/emails/tokens";
import { Code, Demo, docStyles as d, HeadTabs, Note, Section, Seg } from "../kit";
import e from "./emails.module.css";

/*
 * Emails: the invite, the one reminder, and "joined" back to the friend who
 * asked. The preview is the real HTML (app/email/[template]), in a frame, so
 * what shows here is what a mail app gets.
 */

type Scheme = "light" | "dark";
type Width = "600" | "375";

const MODES = [{ value: "light", label: "Light" }, { value: "dark", label: "Dark" }] as const;
const WIDTHS = [{ value: "600", label: "Desktop" }, { value: "375", label: "Phone" }] as const;

/** Where each email colour comes from. */
const ROLES: [keyof Palette, string, string][] = [
  ["page", "--bg-sunk", "Around the card"],
  ["card", "--surface", "The card"],
  ["line", "--line", "The card's edge"],
  ["ink", "--ink", "The title"],
  ["ink2", "--ink-2", "The line under it"],
  ["ink3", "--ink-3", "Notes, the footer, typing dots"],
  ["bubble", "--fill · --fill-2", "Their message"],
  ["button", "--ink", "The button"],
  ["buttonInk", "--bg", "The button's label"],
  ["link", "--accent-ink", "The link"],
];

function EmailFrame({ kind, scheme, width }: { kind: InviteEmailKind; scheme: Scheme; width: Width }) {
  const frame = useRef<HTMLIFrameElement>(null);
  const [height, setHeight] = useState(760);
  // The frame grows to the email, so the page scrolls, not the frame.
  useEffect(() => {
    const el = frame.current;
    if (!el) return;
    let ro: ResizeObserver | null = null;
    const fit = () => {
      const doc = el.contentDocument;
      if (!doc?.body) return;
      // The body, not the document: a document is never shorter than its frame.
      const measure = () => { const h = Math.ceil(doc.body.getBoundingClientRect().height); if (h) setHeight(h); };
      measure();
      ro?.disconnect();
      ro = new ResizeObserver(measure);
      ro.observe(doc.body);
    };
    el.addEventListener("load", fit);
    fit();
    return () => { el.removeEventListener("load", fit); ro?.disconnect(); };
  }, []);
  return (
    <iframe
      ref={frame}
      className={e.frame}
      src={`/email/${kind}?scheme=${scheme}`}
      title={`The ${kind} email, ${scheme}`}
      style={{ width: width === "600" ? 648 : 375, height }}
    />
  );
}

export default function Emails() {
  const [kind, setKind] = useState<InviteEmailKind>("invite");
  const [scheme, setScheme] = useState<Scheme>("light");
  const [width, setWidth] = useState<Width>("600");
  const copy = inviteCopy(sampleEmail(kind, ""));

  return (
    <>
      <Demo
        wide
        plain
        head={<HeadTabs options={EMAIL_KINDS} value={kind} onChange={setKind} />}
        stageStyle={{ padding: 0, background: scheme === "dark" ? DARK.page : LIGHT.page }}
        controls={
          <>
            <Seg label="Mode" options={MODES} value={scheme} onChange={setScheme} />
            <Seg label="Width" options={WIDTHS} value={width} onChange={setWidth} />
            <a className={e.open} href={`/email/${kind}`} target="_blank" rel="noreferrer">Open the HTML ↗</a>
          </>
        }
        caption={<><b>{copy.subject}</b> · {copy.preheader}</>}
      >
        <EmailFrame kind={kind} scheme={scheme} width={width} />
      </Demo>

      <Section title="Three moments">
        <p>One template, said three ways. Each names the friend in the subject, shows their face, and asks for one thing.</p>
        <div className={d.tableWrap}>
          <table className={d.table}>
            <thead><tr><th>Email</th><th>Subject</th><th>Sent</th></tr></thead>
            <tbody>
              {EMAIL_KINDS.map((k) => (
                <tr key={k.value}>
                  <td>{k.label}</td>
                  <td>{inviteCopy(sampleEmail(k.value, "")).subject}</td>
                  <td>{k.when}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p>The invite carries the friend&apos;s own words in a bubble, as a message would. The reminder swaps them for three typing dots: the mark&apos;s idea, someone about to say something. The button opens the welcome the app shows anyone who arrives from an invite.</p>
      </Section>

      <Section title="From the tokens">
        <p>Mail apps take no CSS variables, so <Code>src/emails/tokens.ts</Code> reads the app&apos;s tokens and writes them out as plain values. Change a token and the emails follow.</p>
        <div className={d.tableWrap}>
          <table className={d.table}>
            <thead><tr><th>Role</th><th>Token</th><th>Light</th><th>Dark</th></tr></thead>
            <tbody>
              {ROLES.map(([key, token, role]) => (
                <tr key={key}>
                  <td>{role}</td>
                  <td><Note code>{token}</Note></td>
                  <td><span className={e.swatch}><i style={{ background: LIGHT[key] }} />{LIGHT[key]}</span></td>
                  <td><span className={e.swatch}><i style={{ background: DARK[key] }} />{DARK[key]}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p>Shapes come from the same scale: the card at <Code>--r-xl</Code> ({RADIUS.xl}px), the button at <Code>--r-md</Code> ({RADIUS.md}px) and 50px tall like the app&apos;s, bubbles at <Code>--r-lg</Code> ({RADIUS.lg}px) with the corner by the face tucked in. Type is the app&apos;s: the iOS ramp in Geist, the line under the title narrower than the title itself.</p>
      </Section>

      <Section title="Built for email">
        <ul className={d.list}>
          <li><b>Tables and inline styles.</b> No outside CSS, nothing a mail app strips.</li>
          <li><b>Geist, where mail apps load fonts.</b> Apple Mail, iOS Mail and others get the app&apos;s own face from <Code>public/emails/fonts</Code>; Gmail falls back to the system face, Outlook on Windows to Segoe UI.</li>
          <li><b>600px wide</b>, and full width on a phone.</li>
          <li><b>Light first.</b> A mail app that ignores the one <Code>&lt;style&gt;</Code> block still gets a whole email.</li>
          <li><b>Dark where asked.</b> Apple Mail and Outlook.com switch to the dark tokens; Gmail&apos;s own dark mode has the mark&apos;s white twin to fall back on.</li>
          <li><b>The mark as PNG.</b> Mail apps don&apos;t show SVG, so <Code>public/emails</Code> keeps the lockup and the micro mark in ink and white, drawn from <Code>NodMark</Code> at 3×.</li>
        </ul>
        <p>Render one with <Code>renderInviteEmail()</Code> from <Code>@/emails/invite</Code>; <Code>/email/invite</Code>, <Code>/email/reminder</Code> and <Code>/email/joined</Code> serve the demo&apos;s, with <Code>?scheme=light</Code> or <Code>dark</Code> to pin a mode.</p>
      </Section>
    </>
  );
}

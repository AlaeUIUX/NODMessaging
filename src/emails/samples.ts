import type { EmailPerson, InviteEmail, InviteEmailKind } from "./invite";

/**
 * The emails filled in with the demo's people, for previews: Reema invites
 * someone, and later Sofia (from the demo address book) joins from Alae's
 * invite. The buttons open the prototype, so a preview leads into the app's
 * own invite welcome (?invite=<username>); the text under them shows the
 * real link.
 */

export const EMAIL_KINDS: { value: InviteEmailKind; label: string; when: string }[] = [
  { value: "invite", label: "Invite", when: "Right away, when a friend invites you by email." },
  { value: "reminder", label: "Reminder", when: "Three days on, if you haven’t joined. Once, never again." },
  { value: "joined", label: "Joined", when: "To the friend who invited you, the moment you’re in." },
];

export const isEmailKind = (v: string): v is InviteEmailKind => EMAIL_KINDS.some((k) => k.value === v);

const REEMA: EmailPerson = { name: "Reema", fullName: "Reema", tone: "clay" };
const ALAE: EmailPerson = { name: "Alae", fullName: "Alae", tone: "graphite" };
const SOFIA: EmailPerson = { name: "Sofia", fullName: "Sofia Rossi", tone: "ochre" };

export function sampleEmail(kind: InviteEmailKind, origin: string, scheme: InviteEmail["scheme"] = "auto"): InviteEmail {
  const base = { assets: origin, scheme };
  if (kind === "joined") {
    return { ...base, kind, friend: SOFIA, you: ALAE, to: "alae@example.com", link: `${origin}/`, shownLink: "nod.app" };
  }
  return {
    ...base,
    kind,
    friend: REEMA,
    to: "dana@example.com",
    link: `${origin}/?invite=reema`,
    shownLink: "nod.app/i/reema",
    daysAgo: 3,
  };
}

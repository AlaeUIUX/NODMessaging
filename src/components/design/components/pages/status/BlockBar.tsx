import { Section } from "../../../kit";
import { ApiTable, Guidance } from "../../Api";
import { BlocksHero } from "../../demos/status-data";
import { Source, Usage } from "../../Parts";
import { Preview } from "../../Preview";

const HERO = `<NeedsBlocks blocks={NEEDS.map((c) => ({
  label: c,
  value: counts[c],
  color: NEEDS_TONE[c],
  ink: NEEDS_INK[c],
}))} />`;

const USAGE = `// Analytics.tsx: one fill and one ink per kind
NEEDS_TONE = { Reminder: BLUE.a6, Mention: BLUE.a5, Votes: BLUE.base, RSVP: BLUE.a2, Payment: BLUE.a3, Request: "var(--ink)" }
NEEDS_INK  = { Reminder: BLUE_INK.a6, Mention: BLUE_INK.a5, Votes: BLUE_INK.base, RSVP: BLUE_INK.a2, Payment: BLUE_INK.a3, Request: "var(--bg)" }

<NeedsBlocks blocks={[
  { label: "Votes", value: 4, color: NEEDS_TONE.Votes, ink: NEEDS_INK.Votes },
  { label: "RSVP", value: 3, color: NEEDS_TONE.RSVP, ink: NEEDS_INK.RSVP },
]} />`;

const ONE = `<NeedsBlocks blocks={[{ label: "Votes", value: 3, color: NEEDS_TONE.Votes, ink: NEEDS_INK.Votes }]} />`;

export default function BlockBarPage() {
  return (
    <>
      <Preview code={HERO} minHeight={220}><BlocksHero /></Preview>

      <Source slug="block-bar" />
      <Usage slug="block-bar" code={USAGE}>
        <p>Each block is as wide as its share, with its count inside and its name under it. Take the fill and the count&apos;s colour from <code>NEEDS_TONE</code> and <code>NEEDS_INK</code> in Analytics.tsx, never one without the other: every pair reads at 5:1 or better, in light and dark. Requests are ink, since the palest blue was too soft to read as a block.</p>
      </Usage>

      <Section title="One kind">
        <p>Kinds at zero are left out. With one left, it fills the width.</p>
        <Preview code={ONE} minHeight={200}><BlocksHero only /></Preview>
      </Section>

      <Section title="Guidelines">
        <Guidance
          dos={["Keep the kinds in the same order everywhere: Reminders, Mentions, Votes, RSVP, Payment, Request.", "Pair each fill with its own ink, so every count reads at 5:1 or better."]}
          donts={["Add kinds beyond the six. The names stop fitting.", "Colour it red or orange to make it urgent."]}
        />
      </Section>

      <Section title="API reference">
        <ApiTable name="NeedsBlocks" props={[
          ["blocks", "{ label, value, color, ink }[]", "—", "One block per kind: name, count, fill, and the colour of the count."],
        ]} />
      </Section>
    </>
  );
}

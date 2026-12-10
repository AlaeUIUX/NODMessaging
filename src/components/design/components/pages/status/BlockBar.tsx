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

const USAGE = `<NeedsBlocks blocks={[
  { label: "Votes", value: 4, color: BLUE.base, ink: BLUE_INK.base },
  { label: "RSVP", value: 3, color: BLUE.a2, ink: BLUE_INK.a2 },
]} />`;

const ONE = `<NeedsBlocks blocks={[{ label: "Votes", value: 3, color: BLUE.base, ink: BLUE_INK.base }]} />`;

export default function BlockBarPage() {
  return (
    <>
      <Preview code={HERO} minHeight={220}><BlocksHero /></Preview>

      <Source slug="block-bar" />
      <Usage slug="block-bar" code={USAGE}>
        <p>Each block is as wide as its share, with its count inside and its name under it. Pass each step of the blue scale with the ink that reads on it (<code>BLUE_INK</code>), so the counts stay legible in light and dark.</p>
      </Usage>

      <Section title="One kind">
        <p>Kinds at zero are left out. With one left, it fills the width.</p>
        <Preview code={ONE} minHeight={200}><BlocksHero only /></Preview>
      </Section>

      <Section title="Guidelines">
        <Guidance
          dos={["Keep the kinds in the same order everywhere: Votes, RSVP, Payment, Request.", "Pair each colour with its own ink."]}
          donts={["Use it for more than four kinds. The names stop fitting.", "Colour it red or orange to make it urgent."]}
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

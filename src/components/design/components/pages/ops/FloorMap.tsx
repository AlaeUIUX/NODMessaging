import { Code, Section } from "../../../kit";
import { ApiTable, Guidance } from "../../Api";
import { FloorAreas, FloorHero } from "../../demos/ops";
import { Source, Usage } from "../../Parts";
import { Preview } from "../../Preview";

const HERO = `const [pin, setPin] = useState<string | null>(null)

<FloorMap o={o} picked={pin} onPick={(id) => setPin((x) => (x === id ? null : id))} />
<MapLegend />
{zone ? <ZoneTile o={o} zone={zone} /> : <p className={p.hint}>Tap a pin to see the zone.</p>}`;

const USAGE = `<FloorMap o={o} onPick={setPin} picked={pin} />`;

const AREAS = `// An Operation without a drawing (op.map unset)
<FloorMap o={o} onPick={setPin} picked={pin} />`;

export default function FloorMapPage() {
  return (
    <>
      <Preview code={HERO} minHeight={520}><FloorHero /></Preview>

      <Source slug="op-floor-map" />
      <Usage slug="op-floor-map" code={USAGE}>
        <p>Pins sit where each zone&apos;s <Code>pin</Code> puts them, as a share of the drawing&apos;s width and height, so the map scales with its box. A pin grows with the people in the zone (up to nine) and takes the zone&apos;s tone: ink, red for an issue, grey when closed. The map only reports the pick; show the zone yourself.</p>
      </Usage>

      <Section title="By area">
        <p>An Operation from the Conference or Blank template has no drawing. The same pins then sit in a block per area, in the order the zones were set up.</p>
        <Preview code={AREAS} minHeight={360}><FloorAreas /></Preview>
      </Section>

      <Section title="Guidelines">
        <Guidance
          dos={[
            "Show the picked zone's tile under the map, so the numbers are a tap away.",
            "Keep the legend with the map: size meaning people isn't obvious.",
          ]}
          donts={[
            "Use the map as the only way to a zone. The list stays one tab away.",
            "Draw a venue in detail. Halls and labels are enough to find your way.",
          ]}
        />
      </Section>

      <Section title="API reference">
        <ApiTable name="FloorMap" props={[
          ["o", "Op", "—", "The Operation, from useOp(groupId)."],
          ["onPick", "(zoneId: string) => void", "—", "Runs with the zone whose pin was tapped."],
          ["picked", "string | null", "—", "The zone shown as picked."],
        ]} />
        <ApiTable name="MapLegend" props={[["(none)", "—", "—", "Zone, Issue, Closed, and what size means."]]} />
      </Section>
    </>
  );
}

import { Code, Section } from "../../../kit";
import { ApiTable, Guidance } from "../../Api";
import { ZoneGrid, ZoneRows } from "../../demos/ops";
import { Source, Usage } from "../../Parts";
import { Preview } from "../../Preview";

const HERO = `const o = useOp(groupId)

<div className={p.zoneList}>
  {o.op.zones.map((z) => <ZoneTile key={z.id} o={o} zone={z} />)}
</div>`;

const USAGE = `const o = useOp("ewc")
if (!o) return null

<ZoneTile o={o} zone={zone} />`;

const GRID = `<div className={p.zoneGrid}>
  {zones.map((z) => <ZoneTile key={z.id} o={o} zone={z} variant="tile" />)}
</div>`;

export default function ZoneTilePage() {
  return (
    <>
      <Preview code={HERO} minHeight={380}><ZoneRows /></Preview>

      <Source slug="op-zone-tile" />
      <Usage slug="op-zone-tile" code={USAGE}>
        <p>It takes the whole Operation from <Code>useOp</Code> and works the rest out: how many are there, what&apos;s short, open tasks, pending requests and the status. Tap calls the chat&apos;s <Code>openZone</Code>; holding opens the zone menu as a sheet. Both need the screen&apos;s <Code>useChatUi</Code>.</p>
        <p>The demos run on a sandboxed copy of the EWC Operation: hold a tile (or right-click) for the real menu. Opening a zone only says so, since it&apos;s a whole screen.</p>
      </Usage>

      <Section title="Grid">
        <p><Code>variant=&quot;tile&quot;</Code> fits two to a row for the grid view; the foot wraps instead of the name.</p>
        <Preview code={GRID} minHeight={340}><ZoneGrid /></Preview>
      </Section>

      <Section title="Guidelines">
        <Guidance
          dos={[
            "Say the gap in words under the bar: 3 short, Full, 1 spare.",
            "Keep hold for the actions and tap for opening, as everywhere else in nod.",
          ]}
          donts={[
            "Colour the whole tile for an issue. The foot says Issue in red; that's enough.",
            "Add buttons to the tile. They belong in the hold menu.",
          ]}
        />
      </Section>

      <Section title="API reference">
        <ApiTable name="ZoneTile" props={[
          ["o", "Op", "—", "The Operation, from useOp(groupId)."],
          ["zone", "OperationZone", "—", "The zone to show."],
          ["variant", `"row" | "tile"`, `"row"`, "A full-width row, or a tile for the two-up grid."],
        ]} />
      </Section>
    </>
  );
}

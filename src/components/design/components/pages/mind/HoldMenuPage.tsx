import { Code, Section } from "../../../kit";
import { ApiTable, Guidance, Tree } from "../../Api";
import { HoldItem } from "../../demos/mindMenus";
import { Source, Usage } from "../../Parts";
import { Preview } from "../../Preview";

const HERO = `const hold = useHoldMenu()

<div
  {...hold((el) => openSheet(
    <HoldMenu anchor={el} title={item.title} actions={actions(item)} onClose={closeSheet} />
  ))}
  onClick={() => open(item)}
>
  <BlockView block={item} shape="row" />
</div>`;

const USAGE = `<HoldMenu anchor={el} title="Launch week" actions={actions} onClose={close} />`;

export default function HoldMenuPage() {
  return (
    <>
      <Preview code={HERO} minHeight={580}><HoldItem /></Preview>

      <Source slug="hold-menu" />
      <Usage slug="hold-menu" code={USAGE}>
        <p><Code>useHoldMenu</Code> gives you the handlers to spread on anything that can be held. After a long press (or a right-click) it hands you the element, and the menu lifts a copy of it out of the page. A press that moves is a scroll, and the tap that ends a hold doesn&apos;t also open the thing.</p>
      </Usage>

      <Section title="Composition">
        <Tree lines={[
          "HoldMenu                 on the screen, over everything",
          "├── scrim                dims the page; a tap closes",
          "├── focus                a copy of what was held, lifted",
          "└── menu                 under it, or nudged up to fit",
          "    ├── title            optional",
          "    └── actions          HoldAction rows, \"sep\" between groups",
        ]} />
      </Section>

      <Section title="Where it opens">
        <p>The copy stays where the thing was when there&apos;s room, and moves up only as far as the menu below it needs. The menu lines up with whichever side the thing is nearer. A tap in the first half second doesn&apos;t close it, so the finger lifting from the hold can&apos;t.</p>
      </Section>

      <Section title="Guidelines">
        <Guidance
          dos={[
            "Put the common actions first and the dangerous one last, in red.",
            "Make every action also reachable another way: the … menu, or the item opened.",
            "Keep the menu short: five or six rows.",
          ]}
          donts={[
            "Make holding the only way to do something.",
            "Open a hold menu inside a sheet. Use the … menu there.",
          ]}
        />
      </Section>

      <Section title="API reference">
        <ApiTable name="HoldMenu" props={[
          ["anchor", "HTMLElement", "—", "What was held: it's copied and lifted."],
          ["title", "ReactNode", "—", "Over the rows: the item's name."],
          ["actions", "HoldAction[]", "—", `The rows; "sep" draws a line. See Action menu for the shape.`],
          ["onClose", "() => void", "—", "Runs once it has closed."],
        ]} />
        <ApiTable name="useHoldMenu()" props={[
          ["(onHold) => handlers", "(onHold: (el: HTMLElement) => void) => props", "—", "Spread the handlers on what can be held. onHold gets it after 380 ms, or on right-click."],
        ]} />
      </Section>
    </>
  );
}

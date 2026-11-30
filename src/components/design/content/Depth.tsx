import { Elevation, Glass } from "../demos/ShapeDepthMotion";
import { Code, docStyles as s, Section } from "../kit";

export default function Depth() {
  return (
    <>
      <Section title="Elevation">
        <p>Four levels. Each is a tight contact shadow plus a soft ambient one, with a negative spread so the blur stays under the element instead of haloing round it. In dark mode the same four get deeper.</p>
        <Elevation />
      </Section>

      <Section title="Glass">
        <p>Glass only where content scrolls beneath something: the top bar, the tab bar, a banner over the chat. It&apos;s a blur, a tint mixed from the same warm stone as everything else, and a bright rim along the top edge.</p>
        <Glass />
        <ul className={s.list}>
          <li><Code>glass</Code> for bars that sit over moving content.</li>
          <li><Code>glassStrong</Code> where text on it must read over anything, like a notification banner.</li>
          <li>Never glass on glass, and never glass over a plain background: there&apos;s nothing to see through.</li>
        </ul>
      </Section>

      <Section title="Rules">
        <ul className={s.list}>
          <li>Hairlines, not borders: an inset 1px shadow in <Code>--line</Code>, drawn once.</li>
          <li>Shadows are tinted with the stone ink, never pure black on light.</li>
          <li>Something that scrolls keeps room below its last card for that card&apos;s shadow.</li>
        </ul>
      </Section>
    </>
  );
}

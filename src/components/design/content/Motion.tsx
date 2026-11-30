import { Curves } from "../demos/ShapeDepthMotion";
import { Card, Code, docStyles as s, Note, Section } from "../kit";

const DURATIONS = [
  ["--t-fast", "120ms", "Presses, hovers, colour changes"],
  ["--t-mid", "220ms", "Things arriving and leaving: toasts, menus, rows"],
  ["--t-slow", "340ms", "Big moves: screens, sheets, the theme changing"],
] as const;

export default function Motion() {
  return (
    <>
      <Section title="Durations">
        <p>Three, and nothing longer than a third of a second for anything you wait on.</p>
        <Card style={{ margin: "24px 0" }}>
          {DURATIONS.map(([token, ms, use], i) => (
            <div key={token} style={{ display: "grid", gridTemplateColumns: "120px 72px 1fr", gap: 16, alignItems: "baseline", padding: "14px 18px", boxShadow: i ? "inset 0 1px 0 var(--line)" : undefined }}>
              <Note code>{token}</Note>
              <b style={{ fontVariantNumeric: "tabular-nums" }}>{ms}</b>
              <span className={s.muted} style={{ fontSize: 15 }}>{use}</span>
            </div>
          ))}
        </Card>
      </Section>

      <Section title="Curves">
        <p>Two curves. Things settle; nothing bounces for show. Play each at every duration, slowed down to see the shape.</p>
        <Curves />
      </Section>

      <Section title="Gestures">
        <ul className={s.list}>
          <li><b>Swipe to delete</b> keeps the content still while the action grows in from the edge, and reuses the inbox&apos;s spring and threshold everywhere.</li>
          <li><b>Times</b> are picked on wheels, like the iOS picker, never typed.</li>
          <li><b>Something saved to Mind</b> lands with a slight tilt, like a card dropped on a table, and a glint across it.</li>
          <li><b>Leaving is quick.</b> A chat slides away in <Code>--t-mid</Code>; nothing makes you wait to go back.</li>
        </ul>
      </Section>

      <Section title="Reduced motion">
        <p>With reduced motion on, every animation and transition in the app runs in 1ms: things still change, they just don&apos;t travel. Only the typing dots and spinners keep moving, slowly, because they say something is happening.</p>
      </Section>
    </>
  );
}

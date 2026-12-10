import { Code, docStyles as s, Section } from "../../kit";
import { ApiTable, Guidance } from "../Api";
import { SwipeList } from "../Demos";
import { Source, Usage } from "../Parts";
import { Preview } from "../Preview";

const HERO = `const [open, setOpen] = useState<string | null>(null)

<ul className={styles.checkList}>
  {items.map((it) => (
    <li key={it.id}>
      <SwipeLine
        label={it.label}
        open={open === it.id}
        onOpenChange={(o) => setOpen((cur) => (o ? it.id : cur === it.id ? null : cur))}
        onDelete={() => remove(it)}
      >
        <button className={styles.checkItem} onClick={() => toggle(it.id)}>
          <span className={styles.checkBox} />
          <span className={styles.checkLabel}>{it.label}</span>
        </button>
      </SwipeLine>
    </li>
  ))}
</ul>`;

const USAGE = `<SwipeLine label={item.label} open={open} onOpenChange={setOpen} onDelete={remove}>
  {line}
</SwipeLine>`;

export default function SwipePage() {
  return (
    <>
      <Preview code={HERO} minHeight={380}><SwipeList /></Preview>

      <Source slug="swipe-to-delete" />
      <Usage slug="swipe-to-delete" code={USAGE}>
        <p>Drag a line left. A short swipe leaves Delete open; past 60% of the line it takes over, ticks, and letting go deletes. The list holds which line is <Code>open</Code>, so only one is open at a time.</p>
      </Usage>

      <Section title="How it moves">
        <ul className={s.list}>
          <li>The line&apos;s words and checkbox stay still. Delete grows in under the finger from the trailing edge.</li>
          <li>It uses the chat list&apos;s spring and the same thresholds: in at 60%, back under 50% to let go.</li>
          <li>Once deleted, the line folds its height away, then <Code>onDelete</Code> runs. Offer Undo on the toast.</li>
          <li>A drag never ticks the checkbox: the click that ends it is swallowed.</li>
        </ul>
      </Section>

      <Section title="Guidelines">
        <Guidance
          dos={[
            "Pair it with Undo on a toast, instead of an alert.",
            "Give a keyboard way too: Delete or Backspace on the focused line.",
          ]}
          donts={[
            "Put another swipe on the same line.",
            "Use it where removing is rare and serious: use a menu and an alert.",
          ]}
        />
      </Section>

      <Section title="API reference">
        <ApiTable name="SwipeLine" props={[
          ["label", "string", "—", "What's deleted, for the button's name: Delete “Chairs to Hall B”."],
          ["open", "boolean", "—", "Whether Delete rests open."],
          ["onOpenChange", "(open: boolean) => void", "—", "Runs when a swipe opens or closes it."],
          ["onDelete", "() => void", "—", "Runs after the line has folded away."],
          ["children", "ReactNode", "—", "The line itself."],
        ]} />
      </Section>
    </>
  );
}

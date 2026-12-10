import { Code, Section } from "../../kit";
import { ApiTable, Guidance, Tree } from "../Api";
import { SheetBasic, SheetFooter, SheetSolid, SheetSteps } from "../Demos";
import { Source, Usage } from "../Parts";
import { Preview } from "../Preview";

const BASIC = `const [open, setOpen] = useState(false)
const [title, setTitle] = useState("")

{open && (
  <Sheet
    title="New task"
    onClose={() => setOpen(false)}
    action={{ label: "Add", disabled: !title.trim(), onClick: add }}
  >
    <input className={styles.plainInput} placeholder="What needs doing?"
      value={title} onChange={(e) => setTitle(e.target.value)} data-autofocus />
    <p className={styles.sheetLabel}>Due</p>
    <input className={styles.plainInput} placeholder="Today, 14:00" />
  </Sheet>
)}`;

const USAGE = `<Sheet title="New task" onClose={close} action={{ label: "Add", onClick: add }}>
  <input className={styles.plainInput} placeholder="What needs doing?" />
</Sheet>`;

const SOLID = `<Sheet title="Venue crew" solid onClose={close} action={{ label: "Done", onClick: save }}>
  <input className={styles.plainInput} defaultValue="Venue crew" />
  <div className={styles.settingRow}>
    Notifications <Toggle on={notify} onChange={setNotify} label="Notifications" />
  </div>
</Sheet>`;

const STEPS = `<Sheet
  title={step === "who" ? "Who's in" : "Amount"}
  onClose={close}
  onStepBack={step === "amount" ? () => setStep("who") : undefined}
  action={step === "who"
    ? { label: "Next", keepOpen: true, onClick: () => setStep("amount") }
    : { label: "Send", onClick: send }}
>
  {step === "who" ? <People /> : <Total />}
</Sheet>`;

const FOOTER = `<Sheet
  title="Delete chat"
  onClose={close}
  footer={
    <div className={styles.sheetFooter}>
      <button className={styles.primaryWide} onClick={remove}>Delete for everyone</button>
    </div>
  }
>
  <p>Messages, files and Mind items in Venue crew go for everyone.</p>
</Sheet>`;

export default function SheetPage() {
  return (
    <>
      <Preview code={BASIC} minHeight={600}><SheetBasic /></Preview>

      <Source slug="sheet" />
      <Usage slug="sheet" code={USAGE}>
        <p>Render it when it should be open; it animates in on mount. <Code>onClose</Code> runs once it has animated out, so unmount it there. Cancel, the scrim, Escape and a pull down all close it.</p>
      </Usage>

      <Section title="Composition">
        <Tree lines={[
          "Sheet",
          "├── grabber                  pull down to close",
          "├── header",
          "│   ├── Cancel | Back        onBack / onStepBack turn it into Back",
          "│   ├── title",
          "│   └── action               one: Add, Send, Next, Done",
          "├── body                     children: scrolls",
          "└── footer                   optional: stays under the body",
        ]} />
      </Section>

      <Section title="Solid">
        <p>Use <Code>solid</Code> for forms you fill in: a plain sheet, so fields and switches read clearly over anything.</p>
        <Preview code={SOLID} minHeight={600}><SheetSolid /></Preview>
      </Section>

      <Section title="Steps">
        <p>A flow inside one sheet. <Code>keepOpen</Code> lets the action move on without closing; <Code>onStepBack</Code> turns Cancel into Back.</p>
        <Preview code={STEPS} minHeight={600}><SheetSteps /></Preview>
      </Section>

      <Section title="Footer">
        <p>A wide button under the body, for the one thing the sheet is there to do, when it needs more than a word in the corner.</p>
        <Preview code={FOOTER} minHeight={600}><SheetFooter /></Preview>
      </Section>

      <Section title="Guidelines">
        <Guidance
          dos={[
            "Name the title after what's being made or changed: New task, Venue crew.",
            "Keep one action, top right, saying what it does.",
            "Disable the action until it can work, rather than showing an error after.",
          ]}
          donts={[
            "Stack two sheets. Close this one, then open the next (close(after)).",
            "Put a second action in the body that does the same as the header's.",
            "Use a sheet for a yes or no: that's an Alert.",
          ]}
        />
      </Section>

      <Section title="API reference">
        <ApiTable name="Sheet" props={[
          ["title", "string", "—", "The sheet's name, in the header."],
          ["onClose", "() => void", "—", "Runs after it has animated out. Unmount the sheet here."],
          ["action", "{ label, onClick, disabled?, keepOpen?, href?, first? }", "—", "The top-right action. Closes the sheet, then runs, unless keepOpen. first runs before (an upload), and the sheet closes only if it resolves true."],
          ["solid", "boolean", "false", "A plain sheet instead of glass, for forms."],
          ["onStepBack", "() => void", "—", "A step inside this sheet: the top left reads Back and runs this, without closing."],
          ["onBack", "() => void", "—", "A step in a flow of sheets: Back closes this one and runs this to reopen the one before."],
          ["onClosing", "() => void", "—", "Runs the moment it starts closing, before the animation."],
          ["footer", "ReactNode", "—", "Under the body, outside its scroll."],
          ["children", "ReactNode | (close) => ReactNode", "—", "The body. A function receives close(after), which animates out, then runs after."],
        ]} />
      </Section>
    </>
  );
}

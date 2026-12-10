import { Code, Section } from "../../../kit";
import { ApiTable, Guidance } from "../../Api";
import { SetupFields, StepperDemo, TemplateDemo, TurnIntoDemo } from "../../demos/ops";
import { Source, Usage } from "../../Parts";
import { Preview } from "../../Preview";

const HERO = `const [draft, setDraft] = useState(() => newOperationDraft(Date.now()))

<NewOperationFields value={draft} onChange={(patch) => setDraft((d) => ({ ...d, ...patch }))} />`;

const USAGE = `<NewOperationFields value={draft} onChange={patch} />
<TemplatePicker value={draft.template} onChange={(template) => patch({ template })} />`;

const TEMPLATE = `<TemplatePicker value={template} onChange={setTemplate} />`;

const TURN = `ui.openSheet(<TurnIntoOperationSheet groupId={group.id} onClose={ui.closeSheet} onToast={ui.toast} />)`;

const STEPPER = `<Stepper value={n} min={1} max={12} onChange={setN} label="people" />`;

export default function SetupPage() {
  return (
    <>
      <Preview code={HERO} minHeight={360}><SetupFields /></Preview>

      <Source slug="op-setup" />
      <Usage slug="op-setup" code={USAGE}>
        <p>These are the fields in New Operation and in Turn into an Operation. You hold the draft from <Code>newOperationDraft</Code>; the fields send back only what changed. The days stay between 1 and 7, and the dates are spelled out under them, so nobody has to count.</p>
      </Usage>

      <Section title="Template">
        <p>Esports venue, Conference or Blank. Picking one shows what it will create: the zones, each with its own channel, and the crews. Command is always there.</p>
        <Preview code={TEMPLATE} minHeight={560}><TemplateDemo /></Preview>
      </Section>

      <Section title="Turn into an Operation">
        <p>The same fields in a sheet, from a group&apos;s settings: the group keeps its members and channels and gains zones, crews, requests, broadcasts and a radio. Here it runs on NOD Team in the sandboxed chat store, so Convert is safe.</p>
        <Preview code={TURN} minHeight={760}><TurnIntoDemo /></Preview>
      </Section>

      <Section title="Stepper">
        <p>Minus and plus round a number, for small counts: days, people a zone needs. Each end disables at its limit.</p>
        <Preview code={STEPPER} minHeight={160}><StepperDemo /></Preview>
      </Section>

      <Section title="Guidelines">
        <Guidance
          dos={[
            "Show what a template makes before it's made.",
            "Use the stepper for counts under about a dozen.",
          ]}
          donts={[
            "Ask for zones and crews up front. The template starts them; settings change them.",
            "Use a stepper for money or times. Those have their own fields.",
          ]}
        />
      </Section>

      <Section title="API reference">
        <ApiTable name="NewOperationFields" props={[
          ["value", `{ venue, startsAt, days }`, "—", "The draft."],
          ["onChange", "(patch: Partial<OperationSetup>) => void", "—", "Runs with what changed."],
          ["hint", "boolean", "true", "Says what an Operation is, above the fields."],
        ]} />
        <ApiTable name="TemplatePicker" props={[
          ["value", `"esports" | "conference" | "blank"`, "—", "The picked template."],
          ["onChange", "(t) => void", "—", "Runs with the new pick."],
        ]} />
        <ApiTable name="TurnIntoOperationSheet" props={[
          ["groupId", "string", "—", "The group to convert."],
          ["onClose", "() => void", "—", "Runs once it has animated out."],
          ["onToast", "(text: string) => void", "—", "Says it worked, and how many zones it made."],
        ]} />
        <ApiTable name="Stepper" props={[
          ["value", "number", "—", "The number."],
          ["min", "number", "—", "The lowest it goes."],
          ["max", "number", "—", "The highest it goes."],
          ["onChange", "(n: number) => void", "—", "Runs with the new number."],
          ["label", "string", "—", "What's counted, for the buttons' names: Fewer people, More people."],
        ]} />
      </Section>
    </>
  );
}

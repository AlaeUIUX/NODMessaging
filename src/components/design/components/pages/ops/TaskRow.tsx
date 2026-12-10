import { Code, Section } from "../../../kit";
import { ApiTable, Guidance } from "../../Api";
import { TaskRows, TaskRowsHere } from "../../demos/ops";
import { Source, Usage } from "../../Parts";
import { Preview } from "../../Preview";

const HERO = `{o.tasks().sort(byStep(o)).map((t) => (
  <TaskRow key={t.id} o={o} task={t} showZone />
))}`;

const USAGE = `<TaskRow o={o} task={task} />`;

const HERE = `// On a zone's own page the zone goes without saying
{openTasks(o, zone.id).map((t) => <TaskRow key={t.id} o={o} task={t} />)}`;

export default function TaskRowPage() {
  return (
    <>
      <Preview code={HERO} minHeight={340}><TaskRows /></Preview>

      <Source slug="op-task-row" />
      <Usage slug="op-task-row" code={USAGE}>
        <p>Tasks live on the Operation&apos;s board, a project card in the group; <Code>o.tasks()</Code> reads them. The arrows step a task back or on through the board&apos;s columns; the last step shows a tick. Sort with <Code>byStep(o)</Code>: open first, soonest due first, done last.</p>
        <p>The demos run on a sandboxed copy of the Operation, so the arrows really move the tasks.</p>
      </Usage>

      <Section title="In a zone">
        <p>Leave out <Code>showZone</Code> where the zone is already the page.</p>
        <Preview code={HERE} minHeight={320}><TaskRowsHere /></Preview>
      </Section>

      <Section title="Guidelines">
        <Guidance
          dos={[
            "Say when it's due in words: due in 10 min, 5 min late.",
            "Say Anyone when nobody has it, so it's clear anyone can take it.",
          ]}
          donts={[
            "Hide done tasks straight away. They stay a while, struck through, so people see they're done.",
            "Open a sheet to move a task one step. The arrows are the point.",
          ]}
        />
      </Section>

      <Section title="API reference">
        <ApiTable name="TaskRow" props={[
          ["o", "Op", "—", "The Operation, from useOp(groupId)."],
          ["task", "Task", "—", "A task from o.tasks()."],
          ["showZone", "boolean", "false", "Shows the task's zone code, for lists across zones."],
        ]} />
      </Section>
    </>
  );
}

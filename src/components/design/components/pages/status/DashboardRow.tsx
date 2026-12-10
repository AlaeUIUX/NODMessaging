import { Code, Section } from "../../../kit";
import { ApiTable, Guidance } from "../../Api";
import { RowHero, RowPlain } from "../../demos/status-data";
import { Source, Usage } from "../../Parts";
import { Preview } from "../../Preview";

const HERO = `<div className={s.list}>
  <Row icon={<IconPoll />} title="Lunch on Friday?" detail="Vote · NOD Team"
    detailColor="var(--warn)" action="Vote" onOpen={open} />
  <Row icon={<IconMoneySend />} title="Catering deposit" detail="You owe Sara"
    figure="€120" onOpen={open} />
  <Row icon={<IconCalendar />} title="Doors open" detail="Hall B · Venue crew"
    time="18:30" onOpen={open} />
</div>`;

const USAGE = `<Row icon={<IconCalendar />} title="Doors open" detail="Hall B" time="18:30" onOpen={open} />`;
const PLAIN = `<Row icon={<IconReceipt />} title="Hotel, 2 nights" detail="Paid by Omar" figure="€310" />`;

export default function DashboardRowPage() {
  return (
    <>
      <Preview code={HERO} minHeight={300}><RowHero /></Preview>

      <Source slug="dashboard-row" />
      <Usage slug="dashboard-row" code={USAGE}>
        <p>Put rows in a <Code>.list</Code> (activity.module.css), which gives them the card and the lines between. The end of the row shows one thing: an <Code>action</Code> pill, else a <Code>figure</Code>, else a <Code>time</Code>, else a chevron when it opens something.</p>
      </Usage>

      <Section title="Not tappable">
        <p>Without <Code>onOpen</Code> it&apos;s a plain row, not a button.</p>
        <Preview code={PLAIN} minHeight={200}><RowPlain /></Preview>
      </Section>

      <Section title="Guidelines">
        <Guidance
          dos={["Name the thing in the title and where it is in the detail.", "Use the action pill for what the row asks of you: Vote, Pay, Answer."]}
          donts={["Put two trailing things in one row.", "Colour the detail, unless it says something needs you."]}
        />
      </Section>

      <Section title="API reference">
        <ApiTable name="Row" props={[
          ["title", "string", "—", "What it is."],
          ["icon", "ReactNode", "—", "An icon or avatar on the left."],
          ["detail", "string", "—", "One line under the title."],
          ["detailColor", "string", "—", "Colours the detail: var(--warn) for something that needs you."],
          ["action", "string", "—", "A pill at the end, for what to do."],
          ["figure", "string", "—", "A figure at the end, in tabular numbers."],
          ["time", "string", "—", "A time at the end."],
          ["bare", "boolean", "false", "Drops the list's own side padding, to line up with what's above."],
          ["onOpen", "() => void", "—", "Makes the row a button."],
        ]} />
      </Section>
    </>
  );
}

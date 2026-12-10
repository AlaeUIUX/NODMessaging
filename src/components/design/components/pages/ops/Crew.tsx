import { Code, Section } from "../../../kit";
import { ApiTable, Guidance } from "../../Api";
import { AvSizes, CrewHero, StackMax } from "../../demos/ops";
import { Source, Usage } from "../../Parts";
import { Preview } from "../../Preview";

const HERO = `<Stack ids={here(live, "a1")} size={28} />

{crews.map((r) => (
  <span key={r.id}><CrewDot tone={r.tone} />{r.name}</span>
))}`;

const USAGE = `<Av id="noura" size={38} />
<Stack ids={["noura", "omar", "abdullah", "ziyad"]} />
<CrewDot tone={role.tone} />`;

const SIZES = `<Av id="noura" size={22} />
<Av id="noura" size={28} />
<Av id="noura" size={38} />
<Av id="noura" size={48} />`;

const STACK = `<Stack ids={crew.slice(0, 3)} />
<Stack ids={crew} />
<Stack ids={crew} max={2} size={28} />`;

export default function CrewPage() {
  return (
    <>
      <Preview code={HERO}><CrewHero /></Preview>

      <Source slug="op-crew" />
      <Usage slug="op-crew" code={USAGE}>
        <p>All three take a person or a crew, not a picture. <Code>Av</Code> looks the person up by id, so their latest photo, initials and tone come with them. On Operation screens faces are round; the rest of the app uses the rounded square.</p>
      </Usage>

      <Section title="Sizes">
        <p>22 in a stack, 28 in rows, 38 in Who&apos;s here, 48 where one person is the subject. Hover shows the full name.</p>
        <Preview code={SIZES} minHeight={180}><AvSizes /></Preview>
      </Section>

      <Section title="Stack">
        <p>Faces overlap with a ring the colour of the page, so each one stays readable. Past <Code>max</Code> the rest become a count.</p>
        <Preview code={STACK} minHeight={220}><StackMax /></Preview>
      </Section>

      <Section title="Guidelines">
        <Guidance
          dos={[
            "Use a stack where the number matters more than the names: who's in A1.",
            "Put the crew dot next to the crew's name, never on its own.",
            "Keep crew tones to the six avatar tones, so a crew's dot matches its people's role badges.",
          ]}
          donts={[
            "Stack more than four faces. Say the rest as a count.",
            "Use a crew colour for status. Short, issue and critical have their own colours.",
          ]}
        />
      </Section>

      <Section title="API reference">
        <ApiTable name="Av" props={[
          ["id", "string", "—", "The person's id."],
          ["size", "number", "28", "Width and height in pixels."],
          ["ring", "boolean", "false", "A ring the page's colour round it, for overlapping."],
        ]} />
        <ApiTable name="Stack" props={[
          ["ids", "string[]", "—", "The people, in order."],
          ["size", "number", "22", "Each face's size."],
          ["max", "number", "4", "Faces shown before the rest become +n."],
        ]} />
        <ApiTable name="CrewDot" props={[
          ["tone", "AvatarTone", "—", "The crew's (role's) tone. Grey without one."],
        ]} />
      </Section>
    </>
  );
}

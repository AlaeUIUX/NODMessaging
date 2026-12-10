import { Code, Section } from "../../../kit";
import { ApiTable, Guidance } from "../../Api";
import { StageDemo } from "../../demos/cardsPlay";
import { Source, Usage } from "../../Parts";
import { Preview } from "../../Preview";

const HERO = `<section className={styles.stage}>
  <StageField dark={stageTheme === "dark"} />
  <div data-device>…the phone…</div>
  <aside data-float>Plans</aside>
</section>`;

const USAGE = `// Anywhere in the app: tell the page something happened.
window.dispatchEvent(new CustomEvent("nod:activity", { detail: { dir: "out" } }))`;

export default function StageFieldPage() {
  return (
    <>
      <Preview code={HERO}><StageDemo /></Preview>

      <Source slug="stage-field" />
      <Usage slug="stage-field" code={USAGE}>
        <p>Put it first inside the stage; it fills its parent and draws on a canvas. Move the cursor and a soft light shows the dots around it. Click and a ripple runs out. Every few seconds a wave sweeps across. When the app sends or receives (the chat store fires <Code>nod:activity</Code>), a signal flies between the element marked <Code>data-device</Code> and one marked <Code>data-float</Code>, lighting the dots on its way.</p>
      </Usage>

      <Section title="On the studio">
        <p>On the dark studio stage the dots are lighter, so they read on black.</p>
        <Preview code={`<StageField dark />`}><StageDemo dark /></Preview>
      </Section>

      <Section title="Guidelines">
        <Guidance
          dos={["Keep it behind everything, and quiet: it only shows where something reveals it."]}
          donts={["Put it behind reading text. It moves."]}
        />
        <p>With reduced motion on, the ambient signals and waves stop; it still answers the cursor and clicks.</p>
      </Section>

      <Section title="API reference">
        <ApiTable name="StageField" props={[
          ["dark", "boolean", "—", "Draws for a dark stage."],
        ]} />
      </Section>
    </>
  );
}

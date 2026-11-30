import { Faces } from "../demos/TypeDemos";
import { RAMP } from "../demos/tokens";
import d from "../demos/demos.module.css";
import { Card, Code, docStyles as s, Note, Section } from "../kit";

export default function Typography() {
  return (
    <>
      <Section title="Faces">
        <p>Four faces, each with one job. The app itself uses only Geist; the others belong to the brand around it.</p>
        <Faces />
      </Section>

      <Section title="The app's ramp">
        <p>The app follows the iOS text styles, set in Geist, so it sits in the phone like a native app. One ramp, three weights: Regular 400 for reading, Medium 500 only for small control labels, Semibold 600 for headlines and emphasis. Nothing heavier.</p>
        <Card style={{ margin: "24px 0" }}>
          {RAMP.map((r, i) => (
            <div key={r.token} className={d.rampRow} style={{ boxShadow: i ? "inset 0 1px 0 var(--line)" : undefined }}>
              <span className={d.rampSample} style={{ fontSize: Math.min(r.size, 28), lineHeight: `${Math.min(r.line, 34)}px`, fontWeight: r.weight }}>
                {r.token === "headline" ? "Venue crew" : r.size >= 20 ? "Same page" : "Venue moved to Hall B"}
              </span>
              <span className={d.rampMeta}>
                <Note code>--t-{r.token}</Note>
                <span>{r.size}/{r.line} · {r.weight}</span>
              </span>
              <span className={d.rampUse}>{r.use}</span>
            </div>
          ))}
        </Card>
        <p className={s.muted}>Weight never changes on selection (colour does), so labels never shift. Browsers draw <Code>&lt;b&gt;</Code> at 700; the app sets it to 600.</p>
      </Section>

      <Section title="On the site">
        <ul className={s.list}>
          <li><b>Outfit</b> for the wordmark and every headline: tight tracking (about −0.035em), sentence case, never in capitals.</li>
          <li><b>Geist</b> for reading, at 16 to 19px with a long line height, like these docs.</li>
          <li><b>Geist Mono</b> for the // notes and labels: tabular, quiet, in capitals with a little tracking. Code (tokens, values) keeps its own case.</li>
          <li><b>Readex Pro</b> for Arabic, in the same weights as Outfit.</li>
        </ul>
      </Section>

      <Section title="Details">
        <ul className={s.list}>
          <li>Numbers that change or line up (times, money, counts) use tabular figures, so they don&apos;t jitter.</li>
          <li>Titles balance their lines; paragraphs avoid a last word alone (<Code>text-wrap: balance</Code> and <Code>pretty</Code>).</li>
          <li>Text fields on a phone are 16px, so iOS doesn&apos;t zoom the page when they&apos;re focused.</li>
          <li>Arabic gets a taller line than English at the same size: its marks need the room.</li>
        </ul>
      </Section>
    </>
  );
}

import { Contrast, InContext, TokenTable } from "../demos/ColourDemos";
import { ACCENTS, NEUTRALS } from "../demos/tokens";
import { Code, docStyles as s, Section } from "../kit";

export default function Colour() {
  return (
    <>
      <Section title="Colour comes from people">
        <p>nod&apos;s interface is one warm stone scale and one blue. The chrome stays quiet so that what people bring (their photos, their collections, their own messages) carries the colour.</p>
        <InContext />
        <p>Light is the app&apos;s first mode; dark is a warm near-black lifted off pure black, so cards don&apos;t float on a void. These docs and the prototype&apos;s page use the same tokens, and follow your device.</p>
      </Section>

      <Section title="Neutrals">
        <p>Ten steps, each with a job. Pages sit on <Code>--bg</Code>, cards rise to <Code>--surface</Code>, and text comes in three strengths. Click a value to copy it.</p>
        <TokenTable tokens={NEUTRALS} />
      </Section>

      <Section title="The blue">
        <p>One blue, mid-light like every big messaging app&apos;s (iOS, Telegram and Signal sit at 50 to 63% lightness), a touch less saturated so it sits on the warm stone. White reads on it at 4.9:1.</p>
        <TokenTable tokens={ACCENTS} />
        <ul className={s.list}>
          <li><b>Your own messages are the accent,</b> like iMessage&apos;s. The Send button is the same blue.</li>
          <li><b>In dark, text and icons lift</b> to a lighter blue so they read; shapes with white on them (badges, ticked boxes, swipe actions) keep the deeper one.</li>
          <li><b>Red is for deleting and errors,</b> nothing else. There is no green or yellow for status: the words say it.</li>
        </ul>
      </Section>

      <Section title="Contrast">
        <p>Every text colour on every ground, in both modes. Body text is <Code>--ink</Code>; <Code>--ink-3</Code> is the faintest the app ever uses for words.</p>
        <Contrast />
      </Section>

      <Section title="Rules">
        <ul className={s.list}>
          <li>Use the token, never the value. A hex in a component is a bug.</li>
          <li>Hairlines are <Code>--line</Code>, drawn once: an inset shadow, so borders never double up where two meet.</li>
          <li>Tints over pictures and glass are mixed from the same stone, never blue-grey.</li>
          <li>Collections carry their own colour in Mind; people carry theirs in avatars. That&apos;s where colour lives.</li>
        </ul>
      </Section>
    </>
  );
}

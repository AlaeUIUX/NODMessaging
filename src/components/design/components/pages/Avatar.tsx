import Avatar from "@/components/chat/Avatar";
import { TONES } from "@/lib/chat/avatar";
import type { AvatarTone } from "@/lib/chat/types";
import { Code, Section } from "../../kit";
import { ApiTable, Guidance } from "../Api";
import { Source, Usage } from "../Parts";
import { Preview } from "../Preview";
import c from "../components.module.css";

const HERO = `<Avatar glyph="SA" tone="clay" size={56} />
<Avatar glyph="OK" tone="denim" size={56} online />
<Avatar glyph="VC" tone="graphite" size={56} />`;

const USAGE = `<Avatar glyph={initials(user.fullName)} tone={user.tone} photo={user.photo} />`;

const SIZES = `<Avatar glyph="SA" tone="clay" size={20} />
<Avatar glyph="SA" tone="clay" size={30} />
<Avatar glyph="SA" tone="clay" size={40} />
<Avatar glyph="SA" tone="clay" size={56} />`;

const SHAPE = `<Avatar glyph="SA" tone="sage" size={48} />
<Avatar glyph="SA" tone="sage" size={48} shape="circle" />`;

const TONE_CODE = `{(["clay", "sage", "ochre", "denim", "plum", "graphite"] as const).map((tone) => (
  <Avatar key={tone} glyph="R" tone={tone} size={44} />
))}`;

const NO_NAME = `<Avatar glyph="" tone="graphite" size={48} />`;

export default function AvatarPage() {
  return (
    <>
      <Preview code={HERO} minHeight={220}>
        <div className={c.row}>
          <Avatar glyph="SA" tone="clay" size={56} />
          <Avatar glyph="OK" tone="denim" size={56} online />
          <Avatar glyph="VC" tone="graphite" size={56} />
        </div>
      </Preview>

      <Source slug="avatar" />
      <Usage slug="avatar" code={USAGE}>
        <p>Pass initials, not a name: <Code>initials()</Code> from <Code>@/lib/chat/avatar</Code> takes the first and last words. A <Code>photo</Code> replaces them when there is one. It&apos;s decorative (<Code>aria-hidden</Code>), so name the person in the text beside it.</p>
      </Usage>

      <Section title="Sizes">
        <p>The radius and the type scale with the size: 30% corners, initials at 36 to 44% of the height.</p>
        <Preview code={SIZES} minHeight={200}>
          <div className={c.row} style={{ alignItems: "flex-end" }}>
            {[20, 30, 40, 56].map((s) => <Avatar key={s} glyph="SA" tone="clay" size={s} />)}
          </div>
        </Preview>
      </Section>

      <Section title="Shape">
        <p>Rounded squares for people and groups everywhere. Circles only where presence matters most, like who did what on a checklist.</p>
        <Preview code={SHAPE} minHeight={200}>
          <div className={c.row}>
            <Avatar glyph="SA" tone="sage" size={48} />
            <Avatar glyph="SA" tone="sage" size={48} shape="circle" />
          </div>
        </Preview>
      </Section>

      <Section title="Tones">
        <p>Six muted, pigment-like tones: easy to tell apart, quiet beside the stone UI. Groups carry their own; a DM borrows the other person&apos;s.</p>
        <Preview code={TONE_CODE} minHeight={200}>
          <div className={c.row}>
            {(Object.keys(TONES) as AvatarTone[]).map((t) => <Avatar key={t} glyph="R" tone={t} size={44} />)}
          </div>
        </Preview>
      </Section>

      <Section title="No name">
        <p>Someone known only by their number: a quiet silhouette instead of initials.</p>
        <Preview code={NO_NAME} minHeight={200}>
          <div className={c.row}><Avatar glyph="" tone="graphite" size={48} /></div>
        </Preview>
      </Section>

      <Section title="Guidelines">
        <Guidance
          dos={["Use the person's own tone everywhere they appear.", "Show presence (online) only in lists of people."]}
          donts={["Pick a tone for meaning (red for late): tones are identity, not status.", "Put three letters in it."]}
        />
      </Section>

      <Section title="API reference">
        <ApiTable name="Avatar" props={[
          ["glyph", "string", "—", "One or two initials. Empty shows a silhouette."],
          ["tone", `"clay" | "sage" | "ochre" | "denim" | "plum" | "graphite"`, "—", "The background, when there's no photo."],
          ["size", "number", "40", "Width and height in px."],
          ["shape", `"square" | "circle"`, `"square"`, "A rounded square, or a circle."],
          ["online", "boolean", "false", "Adds the presence dot."],
          ["photo", "string", "—", "A profile photo's URL. Replaces the initials."],
        ]} />
      </Section>
    </>
  );
}

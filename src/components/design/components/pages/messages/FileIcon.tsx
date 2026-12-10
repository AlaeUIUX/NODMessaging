import { Code, Section } from "../../../kit";
import { ApiTable, Guidance } from "../../Api";
import { FileIconMime, FileIcons, FileIconSizes } from "../../demos/messagesBits";
import { Source, Usage } from "../../Parts";
import { Preview } from "../../Preview";

const HERO = `<FileTypeIcon name="Run of show.pdf" />
<FileTypeIcon name="Budget.xlsx" />
<FileTypeIcon name="Hall B.fig" />`;

const USAGE = `<FileTypeIcon name={a.name} mime={a.mime} size={34} />`;

const SIZES = `<FileTypeIcon name="Run of show.pdf" size={26} />   // a Mind row
<FileTypeIcon name="Run of show.pdf" size={34} />   // a file in a message
<FileTypeIcon name="Run of show.pdf" size={48} />
<FileTypeIcon name="Run of show.pdf" size={64} />`;

const MIME = `<FileTypeIcon name="scan" mime="application/pdf" />   // no extension: the type decides
<FileTypeIcon name="IMG_2041" mime="image/heic" />
<FileTypeIcon name="untitled" />                         // nothing to go on: FILE`;

export default function FileIconPage() {
  return (
    <>
      <Preview code={HERO} minHeight={360}><FileIcons /></Preview>

      <Source slug="file-icon" />
      <Usage slug="file-icon" code={USAGE}>
        <p>
          A page with a folded corner and the extension on a badge, drawn by react-file-icon. Its own colours are loud,
          so each family of formats gets one calm colour of ours: a tinted page, a deeper fold, the label in the
          family&apos;s ink. Tinted rather than white, so the page still reads on a light bubble.
        </p>
      </Usage>

      <Section title="Families">
        <p>PDF red, documents blue, spreadsheets green, slides orange, archives brown, audio purple, video pink, images teal, design files violet, code slate, and plain text stone.</p>
      </Section>

      <Section title="Sizes">
        <p>It scales by width; the height follows the page&apos;s shape.</p>
        <Preview code={SIZES} minHeight={180}><FileIconSizes /></Preview>
      </Section>

      <Section title="Without an extension">
        <p>The MIME type picks the family. A long or missing extension falls back to a short label that fits the badge.</p>
        <Preview code={MIME} minHeight={200}><FileIconMime /></Preview>
      </Section>

      <Section title="Guidelines">
        <Guidance
          dos={[
            <>Pass the <Code>mime</Code> when you have it.</>,
            "Use it wherever a file stands for itself: messages, Mind, shared items.",
          ]}
          donts={[
            "Use it for photos that can show themselves. Show the photo.",
            "Recolour a family for one screen.",
          ]}
        />
      </Section>

      <Section title="API reference">
        <ApiTable name="FileTypeIcon" props={[
          ["name", "string", "—", "The file's name; its extension sets the label and family."],
          ["mime", "string", "—", "Its type, for when the name doesn't tell."],
          ["size", "number", "32", "Width in px."],
        ]} />
      </Section>
    </>
  );
}

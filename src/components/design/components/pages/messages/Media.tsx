import { Code, Section } from "../../../kit";
import { ApiTable, Guidance } from "../../Api";
import { BubbleFiles, BubblePhotos } from "../../demos/messagesBits";
import { Source, Usage } from "../../Parts";
import { Preview } from "../../Preview";

const HERO = `// Inside a bubble, BubbleBody lays these out for you:
<MediaBlock message={message} onOpen={(i) => ui.openMedia(message, i)} />
<div className={styles.caption}>{text}</div>`;

const USAGE = `<MediaBlock message={message} onOpen={(i) => openMedia(message, i)} />
<FileRow a={attachment} />
<Photo a={attachment} className={styles.photoImg} />`;

const FILES = `{files.map((a) => <FileRow key={a.id} a={a} />)}`;

export default function MediaPage() {
  return (
    <>
      <Preview code={HERO} minHeight={700}><BubblePhotos /></Preview>
      <p>Tap the stack for its grid, then a photo; tap the single photo to open it straight away.</p>

      <Source slug="media" />
      <Usage slug="media" code={USAGE}>
        <p>
          Three small pieces for what a message carries. <Code>Photo</Code> is one picture, from a link, inline bytes or
          the phone&apos;s own store, with a quiet placeholder while it loads. <Code>MediaBlock</Code> lays out a
          message&apos;s photos. <Code>FileRow</Code> is one file. You rarely place them yourself: the bubble does.
        </p>
      </Usage>

      <Section title="One photo, or a stack">
        <p>
          One photo keeps its own shape, held between tall (2 : 3) and wide (8 : 5). Two or more become a stack of up to
          three cards with a count: 4 photos. <Code>onOpen</Code> gets the photo&apos;s index, or <Code>&quot;all&quot;</Code> for a
          stack, which opens its grid.
        </p>
      </Section>

      <Section title="Files">
        <p>
          The file&apos;s icon, its name, its size, and a round download button: all on one line, so the name gets the
          room. While a file is still loading, the button shows a spinner.
        </p>
        <Preview code={FILES} minHeight={300}><BubbleFiles /></Preview>
      </Section>

      <Section title="Guidelines">
        <Guidance
          dos={[
            "Give photos their width and height, so they hold their shape before they load.",
            "Keep the file's own name. It's what people search for.",
          ]}
          donts={[
            "Crop a single photo to a square.",
            "Show more than three cards in a stack. The count says the rest.",
            "Put photos and text in one bubble. The caption goes under.",
          ]}
        />
      </Section>

      <Section title="API reference">
        <ApiTable name="MediaBlock" props={[
          ["message", "Message", "—", "Its image attachments are shown; nothing if it has none."],
          ["onOpen", `(index: number | "all") => void`, "—", "Tapped: a photo's index, or all for a stack. Leave out for a still copy."],
        ]} />
        <ApiTable name="FileRow" props={[
          ["a", "Attachment", "—", "The file: name, size, mime, and where its bytes are."],
        ]} />
        <ApiTable name="Photo" props={[
          ["a", "Attachment", "—", "The picture."],
          ["className", "string", "—", "Styles the image, or its placeholder while it loads."],
        ]} />
      </Section>
    </>
  );
}

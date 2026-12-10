import { Code, Section } from "../../../kit";
import { ApiTable, Guidance } from "../../Api";
import { ProgressRingDemo, UploadDemo, UploadFailed } from "../../demos/status-feedback";
import { Source, Usage } from "../../Parts";
import { Preview } from "../../Preview";

const HERO = `<div className={styles.tile}>
  <img src={photo} alt="" />
  <UploadMark kind="image" value={progress} failed={failed} onRetry={retry} onCancel={cancel} />
</div>

<div className={styles.fileRow}>
  …
  <UploadMark kind="file" value={progress} failed={failed} onRetry={retry} />
</div>`;

const USAGE = `<UploadMark kind="image" value={0.42} failed={false} onRetry={retry} />`;
const FAILED = `<UploadMark kind="image" value={null} failed onRetry={retry} />`;
const RING = `<ProgressRing value={0.42} />
<ProgressRing value={0.42} size={64} />`;

export default function UploadPage() {
  return (
    <>
      <Preview code={HERO} minHeight={300}><UploadDemo /></Preview>

      <Source slug="upload" />
      <Usage slug="upload" code={USAGE}>
        <p>Put it inside the tile, which needs <Code>position: relative</Code>. <Code>value</Code> runs from 0 to 1; <Code>null</Code> means done, and the mark goes. On a photo, <Code>onCancel</Code> puts a cross in the ring: a tap stops the upload and takes the item away.</p>
      </Usage>

      <Section title="Didn't upload">
        <p>A retry arrow takes the ring&apos;s place. A tap starts it again from the start.</p>
        <Preview code={FAILED} minHeight={220}><UploadFailed /></Preview>
      </Section>

      <Section title="Progress ring">
        <p>The ring on its own, with the percentage inside. It reports itself as a progress bar to screen readers.</p>
        <Preview code={RING} minHeight={200}><ProgressRingDemo /></Preview>
      </Section>

      <Section title="Guidelines">
        <Guidance
          dos={[
            "Show the photo or file straight away, with the mark over it.",
            "Use the ring for photos and the bar for files.",
            "Let a photo's upload be stopped from the ring itself.",
          ]}
          donts={[
            "Block the screen while something uploads.",
            "Show a percentage as text beside the tile as well.",
            "Drop a failed upload without asking. Keep it, with Retry.",
          ]}
        />
      </Section>

      <Section title="API reference">
        <ApiTable name="UploadMark" props={[
          ["kind", "\"image\" | \"file\"", "—", "A ring in the middle, or a bar along the bottom."],
          ["value", "number | null", "—", "How far it's got, 0 to 1. Null once it's up."],
          ["failed", "boolean", "—", "Shows the retry arrow."],
          ["onRetry", "() => void", "—", "Runs when the arrow is tapped."],
          ["onCancel", "() => void", "—", "Photos only: a cross in the ring that stops the upload."],
        ]} />
        <ApiTable name="ProgressRing" props={[
          ["value", "number", "—", "0 to 1."],
          ["size", "number", "44", "Width and height in pixels."],
        ]} />
      </Section>
    </>
  );
}

import { Code, Section } from "../../../kit";
import { ApiTable, Guidance } from "../../Api";
import { FilePick, PhotoPick, VideoPick, VideoStill } from "../../demos/mindFields";
import { Source, Usage } from "../../Parts";
import { Preview } from "../../Preview";

const HERO = `const [photo, setPhoto] = useState<File | null>(null)

<PhotoPicker file={photo} onFile={setPhoto} before={askPhotos} />`;

const USAGE = `<PhotoPicker file={file} onFile={setFile} />`;

const FILE = `<FilePicker file={file} onFile={setFile} />`;

const VIDEO = `const [clip, setClip] = useState<PhoneClip | null>(null)

<VideoPicker clip={clip} onClip={setClip} before={askPhotos} />`;

const STILL = `<VideoPreview image={meta.image} duration="13:58" site="YouTube" />`;

export default function MediaPickerPage() {
  return (
    <>
      <Preview code={HERO} minHeight={300}><PhotoPick /></Preview>

      <Source slug="media-picker" />
      <Usage slug="media-picker" code={USAGE}>
        <p>Each picker is one big button until something is picked, then shows it with Replace and Remove. On a phone the system offers the library or the camera; on a computer a file can be dropped on it, and a picture pasted. <Code>before</Code> runs first, the way iOS asks for access to Photos; return false to stop there.</p>
      </Usage>

      <Section title="File">
        <p>Anything up to 100 MB. A bigger one is turned away with a line saying so.</p>
        <Preview code={FILE} minHeight={240}><FilePick /></Preview>
      </Section>

      <Section title="Video">
        <p>Choose one from the library or record one. It&apos;s read for its length and a still before it&apos;s added, and shows as it will play. Up to 200 MB: a bigger one is turned away with what it weighs.</p>
        <Preview code={VIDEO} minHeight={300}><VideoPick /></Preview>
      </Section>

      <Section title="Video preview">
        <p>A video from a link, as it will look in Mind: the still, the play badge, the site and its length.</p>
        <Preview code={STILL} minHeight={280}><VideoStill /></Preview>
      </Section>

      <Section title="Guidelines">
        <Guidance
          dos={[
            "Say what the button opens: Choose from your photos, Choose a file.",
            "Show what was picked at the size it will be, before it's added.",
            "Say the limit up front, and say what a file weighs when it's over it.",
          ]}
          donts={[
            "Ask for access to Photos before the button is pressed.",
            "Upload while picking. Nothing goes anywhere until Add.",
          ]}
        />
      </Section>

      <Section title="API reference">
        <ApiTable name="PhotoPicker" props={[
          ["file", "File | null", "—", "The photo picked, if any."],
          ["onFile", "(file: File | null) => void", "—", "A photo was picked, replaced or removed (null)."],
          ["before", "(from: HTMLElement) => Promise<boolean>", "—", "Runs first, like the OS asking for access. Gets the button pressed."],
        ]} />
        <ApiTable name="FilePicker" props={[
          ["file", "File | null", "—", "The file picked, if any."],
          ["onFile", "(file: File | null) => void", "—", "A file was picked (100 MB at most), replaced or removed."],
        ]} />
        <ApiTable name="VideoPicker" props={[
          ["clip", "PhoneClip | null", "—", "The video picked: its file, a URL to play it, its length and a still."],
          ["onClip", "(clip: PhoneClip | null) => void", "—", "Once it's been read, or null when removed or too big."],
          ["before", "(from: HTMLElement) => Promise<boolean>", "—", "Runs before the library opens."],
        ]} />
        <ApiTable name="VideoPreview" props={[
          ["image", "string", "—", "The still."],
          ["duration", "string", "—", "Its length: 13:58."],
          ["site", "string", "—", "Where it's from: YouTube, Vimeo."],
        ]} />
      </Section>
    </>
  );
}

import { Section } from "../../../kit";
import { ApiTable, Guidance } from "../../Api";
import { PhotosOpen } from "../../demos/messagesBits";
import { Source, Usage } from "../../Parts";
import { Preview } from "../../Preview";

const HERO = `const [viewer, setViewer] = useState<{ message: Message; index: number } | null>(null)

const openMedia = (message: Message, index: number | "all") => {
  if (index === "all") {
    openSheet(<MediaGrid message={message} onClose={closeSheet} onPick={(i) => setViewer({ message, index: i })} />)
  } else {
    setViewer({ message, index })
  }
}

{viewer && <MediaViewer message={viewer.message} start={viewer.index} onClose={() => setViewer(null)} />}`;

const USAGE = `<MediaViewer message={message} start={0} onClose={close} />`;

const ONE = `{viewer && <MediaViewer message={message} start={0} onClose={() => setViewer(null)} />}`;

export default function PhotoViewerPage() {
  return (
    <>
      <Preview code={HERO} minHeight={660}><PhotosOpen /></Preview>
      <p>A stack opens its grid first. Pick a photo, then swipe or use the arrows; pull it down to close.</p>

      <Source slug="photo-viewer" />
      <Usage slug="photo-viewer" code={USAGE}>
        <p>
          It covers the chat screen in black. Who sent it and when sit at the top, with close and download. Swipe
          sideways for the next photo, with a spring that follows the finger&apos;s speed; pull down and the photo
          shrinks as the black thins, and lets go to close. Arrow keys and Escape work too. Thumbnails along the
          foot show where you are in a set.
        </p>
      </Usage>

      <Section title="One photo">
        <p>A single photo opens straight into the viewer, with no grid and no thumbnails.</p>
        <Preview code={ONE} minHeight={660}><PhotosOpen many={false} /></Preview>
      </Section>

      <Section title="Grid">
        <p><code>MediaGrid</code> is a sheet: every photo in the message, square, three across, with who sent them and when. Picking one closes the sheet, then opens the viewer there.</p>
      </Section>

      <Section title="Guidelines">
        <Guidance
          dos={[
            "Open on the photo that was tapped.",
            "Keep the sender and time on screen: a photo out of its chat still needs them.",
          ]}
          donts={[
            "Show captions or reactions over the photo.",
            "Leave a way out only at the top. Pulling down closes it too.",
          ]}
        />
      </Section>

      <Section title="API reference">
        <ApiTable name="MediaViewer" props={[
          ["message", "Message", "—", "The message whose photos to show."],
          ["start", "number", "—", "Which photo to open on."],
          ["onClose", "() => void", "—", "Closed, after it fades or is pulled away."],
        ]} />
        <ApiTable name="MediaGrid" props={[
          ["message", "Message", "—", "The message whose photos to show."],
          ["onPick", "(index: number) => void", "—", "A photo was picked; runs once the sheet has closed."],
          ["onClose", "() => void", "—", "Closed."],
        ]} />
      </Section>
    </>
  );
}

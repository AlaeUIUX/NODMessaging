import { Code, Section } from "../../../kit";
import { ApiTable, Guidance } from "../../Api";
import { LockScreenDemo } from "../../demos/status-feedback";
import { Source, Usage } from "../../Parts";
import { Preview } from "../../Preview";

const HERO = `{locked && (
  <LockScreen
    notes={lockNotes}
    onUnlock={() => setLocked(false)}
    onOpen={(n) => { setLocked(false); openBanner(n.banner) }}
  />
)}`;

const USAGE = `<LockScreen
  notes={[{ id: 1, title: "Reema wants to edit", body: "🇩🇪 German · Tap to answer", at }]}
  onOpen={open}
  onUnlock={unlock}
/>`;

export default function LockScreenPage() {
  return (
    <>
      <Preview code={HERO} minHeight={680}><LockScreenDemo /></Preview>

      <Source slug="lock-screen" />
      <Usage slug="lock-screen" code={USAGE}>
        <p>It covers the phone screen it&apos;s in. Several notifications stack the way iOS groups one app&apos;s; a tap fans them out, and a tap on one unlocks and opens what it&apos;s about. Swipe up, or tap the bar, to open the app.</p>
        <p>On a real iPhone the lock screen is the system&apos;s. What nod decides is the notification&apos;s title and body, and where a tap lands, so that&apos;s what this is for.</p>
      </Usage>

      <Section title="One notification">
        <p>On its own it shows as one card, with no stack behind it.</p>
        <Preview code={USAGE} minHeight={680}><LockScreenDemo count={1} /></Preview>
      </Section>

      <Section title="Guidelines">
        <Guidance
          dos={[
            "Write the title as who and what: Reema wants to edit.",
            "Put what a tap does in the body: Tap to answer.",
            "Open exactly what the notification is about.",
          ]}
          donts={[
            "Put the app's name in the title. iOS shows it already.",
            "Send a notification for something the person did themselves.",
            "Show the whole message when previews are off.",
          ]}
        />
      </Section>

      <Section title="API reference">
        <ApiTable name="LockScreen" props={[
          ["notes", "LockNote[]", "—", <>Newest first. Each is <Code>{"{ id, title, body, at }"}</Code>.</>],
          ["onOpen", "(note: LockNote) => void", "—", "Runs after unlocking from a tapped notification."],
          ["onUnlock", "() => void", "—", "Runs after a swipe up or a tap on the bar."],
        ]} />
      </Section>
    </>
  );
}

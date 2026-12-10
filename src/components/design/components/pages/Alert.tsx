import { Code, Section } from "../../kit";
import { ApiTable, Guidance } from "../Api";
import { AlertConfirm, AlertNotDanger, AlertPermission } from "../Demos";
import { Source, Usage } from "../Parts";
import { Preview } from "../Preview";

const HERO = `const [asking, setAsking] = useState(false)

{asking && (
  <ConfirmAlert
    title="Delete 12 items?"
    body="They go from Mind on all your devices."
    confirm="Delete 12 items"
    onConfirm={removeAll}
    onClose={() => setAsking(false)}
  />
)}`;

const USAGE = `<ConfirmAlert
  title="Delete 12 items?"
  body="They go from Mind on all your devices."
  confirm="Delete 12 items"
  onConfirm={removeAll}
  onClose={close}
/>`;

const SAFE = `<ConfirmAlert
  title="Share your location?"
  body="Venue crew sees where you are for the next hour."
  confirm="Share for 1 hour"
  danger={false}
  onConfirm={share}
  onClose={close}
/>`;

const PERMISSION = `{asking && (
  <PermissionAlert
    kind="notifications"
    onResolve={(granted) => { setAsking(false); if (granted) subscribe() }}
  />
)}

// Inside a chat, ask through the screen instead:
const ui = useChatUi()
if (await ui.ask("location")) shareLocation()`;

export default function AlertPage() {
  return (
    <>
      <Preview code={HERO} minHeight={500}><AlertConfirm /></Preview>

      <Source slug="alert" />
      <Usage slug="alert" code={USAGE}>
        <p>It covers the screen it&apos;s rendered in. <Code>onClose</Code> runs on either answer, after it fades; <Code>onConfirm</Code> runs after that, only on yes. Escape answers Cancel, and Cancel has focus first.</p>
      </Usage>

      <Section title="Not a danger">
        <p>Turn off <Code>danger</Code> for a yes that only needs a second look. The action is blue, not red.</p>
        <Preview code={SAFE} minHeight={500}><AlertNotDanger /></Preview>
      </Section>

      <Section title="Permission">
        <p>The system&apos;s own question before nod uses the camera, photos, location, contacts, the microphone or notifications. Its words are fixed per kind, so every ask reads the same.</p>
        <Preview code={PERMISSION} minHeight={580}><AlertPermission /></Preview>
      </Section>

      <Section title="Guidelines">
        <Guidance
          dos={[
            "Ask a question in the title, and say what happens in the body.",
            "Repeat the verb and the number on the button: Delete 12 items.",
            "Ask for a permission right when it's needed, after the tap that needs it.",
          ]}
          donts={[
            "Alert for something Undo can fix. Do it, and offer Undo on the toast.",
            "Write Are you sure? or OK.",
            "Ask for permissions at launch.",
          ]}
        />
      </Section>

      <Section title="API reference">
        <ApiTable name="ConfirmAlert" props={[
          ["title", "string", "—", "The question."],
          ["body", "string", "—", "What will happen."],
          ["confirm", "string", "—", "The action's label, saying what it does."],
          ["danger", "boolean", "true", "Red, for something that removes. Off for a plain yes."],
          ["onConfirm", "() => void", "—", "Runs on yes, after the alert has closed."],
          ["onClose", "() => void", "—", "Runs on either answer. Unmount it here."],
        ]} />
        <ApiTable name="PermissionAlert" props={[
          ["kind", `"notifications" | "location" | "camera" | "photos" | "contacts" | "microphone"`, "—", "What's being asked for. Sets the title, body, icon and buttons."],
          ["onResolve", "(granted: boolean) => void", "—", "Runs with the answer once it has faded."],
        ]} />
      </Section>
    </>
  );
}

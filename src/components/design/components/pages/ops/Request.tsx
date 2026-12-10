import { Code, Section } from "../../../kit";
import { ApiTable, Guidance } from "../../Api";
import { KindIcons, RequestAfter, RequestCompact, RequestHero, RequestKinds, RequestStale } from "../../demos/ops";
import { Source, Usage } from "../../Parts";
import { Preview } from "../../Preview";

const HERO = `<RequestView groupId="ewc" request={request} />`;

const USAGE = `const { live } = useOperation(groupId)
const request = live?.requests.find((r) => r.id === id)

{request && <RequestView groupId={groupId} request={request} />}`;

const KINDS = `<RequestView groupId="ewc" request={supplies} />
<RequestView groupId="ewc" request={issue} /> // photo: true, urgency: "urgent"`;

const AFTER = `<RequestView groupId="ewc" request={move} />     // approved, answers coming in
<RequestView groupId="ewc" request={done} />
<RequestView groupId="ewc" request={declined} />`;

const STALE = `// Pending for more than 5 minutes: the age turns red
<RequestView groupId="ewc" request={request} />`;

const COMPACT = `<RequestView groupId="ewc" request={request} compact interactive={false} />`;

const ICONS = `<KindIcon kind="staff" />
<KindIcon kind="move" />
<KindIcon kind="supplies" />
<KindIcon kind="issue" />`;

export default function RequestPage() {
  return (
    <>
      <Preview code={HERO} minHeight={320}><RequestHero /></Preview>

      <Source slug="op-request" />
      <Usage slug="op-request" code={USAGE}>
        <p>The card in a zone&apos;s channel points at a request in the live state, so every phone shows where it stands now. It works out the rest itself: who may decide (Command, or the zone lead for supplies and issues), what you&apos;re waiting for, and your own answer when you&apos;re the one being moved.</p>
        <p>The cards here run on a sandboxed copy of the EWC Operation: Decline, Approve and Choose people really decide them, and every card on the page follows.</p>
      </Usage>

      <Section title="Supplies and issues">
        <p>One tap approves supplies. An issue reads in red until it&apos;s dealt with, and a photo shows as a tile.</p>
        <Preview code={KINDS} minHeight={460}><RequestKinds /></Preview>
      </Section>

      <Section title="After a decision">
        <p>Once approved, a move lists each person and their answer. Done and Declined go quiet and say who decided, and how fast.</p>
        <Preview code={AFTER} minHeight={560}><RequestAfter /></Preview>
      </Section>

      <Section title="Waiting too long">
        <p>Past five minutes the age turns red, so a forgotten request stands out in the channel.</p>
        <Preview code={STALE} minHeight={260}><RequestStale /></Preview>
      </Section>

      <Section title="Compact">
        <p>On a zone&apos;s page, under Requests: tighter, with the photo as a line. Pass <Code>interactive={"{false}"}</Code> wherever the card is only a record.</p>
        <Preview code={COMPACT} minHeight={300}><RequestCompact /></Preview>
      </Section>

      <Section title="Kind icons">
        <p>The icon at the head of each card, also used in the raise-a-request menu.</p>
        <Preview code={ICONS} minHeight={160}><KindIcons /></Preview>
      </Section>

      <Section title="Guidelines">
        <Guidance
          dos={[
            "Title it with what's needed and where: 3 people for B2.",
            "Say who it's waiting for, so the person who raised it isn't left guessing.",
            "Name the people in a move and show each answer.",
          ]}
          donts={[
            "Mark everything urgent. Urgent is for now, not for important.",
            "Remove a declined request. It stays as the record of the decision.",
          ]}
        />
      </Section>

      <Section title="API reference">
        <ApiTable name="RequestView" props={[
          ["groupId", "string", "—", "The Operation's group."],
          ["request", "OpRequest", "—", "The request, from the live state."],
          ["compact", "boolean", "false", "The tighter version for a zone's page."],
          ["interactive", "boolean", "true", "Off: no Approve, Decline, Accept or Mark done, and the zone chip doesn't open."],
        ]} />
        <ApiTable name="KindIcon" props={[
          ["kind", `"staff" | "move" | "supplies" | "issue"`, "—", "The request's kind."],
          ["size", "number", "18", "The icon's size."],
        ]} />
      </Section>
    </>
  );
}

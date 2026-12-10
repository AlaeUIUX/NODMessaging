import { Code, Section } from "../../../kit";
import { ApiTable, Guidance } from "../../Api";
import { MenuHero } from "../../demos/ops";
import { Source, Usage } from "../../Parts";
import { Preview } from "../../Preview";

const HERO = `const [menu, setMenu] = useState(false)

<button className={\`\${styles.circleBtn} \${styles.glass}\`} onClick={() => setMenu(true)}>
  <IconMenu size={18} />
</button>

{menu && (
  <OpMenu
    groupId={group.id}
    currentChatId={chat.id}
    onClose={() => setMenu(false)}
    onZone={openZone}
    onChannel={switchChannel}
  />
)}`;

const USAGE = `<OpMenu groupId="ewc" currentChatId={chat.id} onClose={close} onZone={openZone} onChannel={switchChannel} />`;

export default function MenuPage() {
  return (
    <>
      <Preview code={HERO} minHeight={680}><MenuHero /></Preview>

      <Source slug="op-menu" />
      <Usage slug="op-menu" code={USAGE}>
        <p>It slides in from the right, from the menu button in an Operation chat&apos;s header, the way a side panel works in Discord. The head says the day, the shift and how many are on site. Below: every zone with its count, every channel you can see with what&apos;s unread (the one on screen marked), and everyone by crew, you first, then the leads.</p>
        <p>Picking a zone or a channel closes it first, then runs <Code>onZone</Code> or <Code>onChannel</Code>, so the switch doesn&apos;t race the slide. Tap outside, Escape or the close button to put it away.</p>
      </Usage>

      <Section title="Guidelines">
        <Guidance
          dos={[
            "Keep it for getting around: zones, channels, people.",
            "Mark where you are, so the list doubles as a map of the Operation.",
          ]}
          donts={[
            "Put actions in it. Requests and broadcasts start from the chat and the zone pages.",
            "Open it on its own. It answers the menu button.",
          ]}
        />
      </Section>

      <Section title="API reference">
        <ApiTable name="OpMenu" props={[
          ["groupId", "string", "—", "The Operation's group."],
          ["currentChatId", "string", "—", "The channel on screen, marked in the list."],
          ["onClose", "() => void", "—", "Runs once it has slid out."],
          ["onZone", "(zoneId: string) => void", "—", "A zone was picked."],
          ["onChannel", "(channelId: string) => void", "—", "A channel was picked."],
        ]} />
      </Section>
    </>
  );
}

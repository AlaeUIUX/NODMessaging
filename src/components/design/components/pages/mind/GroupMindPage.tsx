import { Code, Section } from "../../../kit";
import { ApiTable, Guidance, Tree } from "../../Api";
import { GroupMindDemo } from "../../demos/mindStore";
import { Source, Usage } from "../../Parts";
import { Preview } from "../../Preview";

const HERO = `<GroupMind
  group={group}
  files={files}       // non-image attachments shared in the chat
  links={links}       // links in its messages
  onJump={jumpTo}
  onToast={toast}
/>`;

const USAGE = `<GroupMind group={group} files={files} links={links} onJump={jumpTo} onToast={toast} />`;

export default function GroupMindPage() {
  return (
    <>
      <Preview code={HERO} minHeight={740}><GroupMindDemo /></Preview>

      <Source slug="group-mind" />
      <Usage slug="group-mind" code={USAGE}>
        <p>It&apos;s the Mind tab on a group&apos;s page, inside a chat (it opens its sheets with <Code>useChatUi</Code>). The group&apos;s Mind is stored like a person&apos;s, under <Code>groupMindId(group.id)</Code>. Everyone can look and save a copy to their own Mind; people with <b>Edit the group&apos;s Mind</b> get Edit, and Keep beside each file and link from the chat.</p>
        <p>Here it runs on NOD Team&apos;s seed, in memory: tap Edit, Keep, an item, or hold one.</p>
      </Usage>

      <Section title="Composition">
        <Tree lines={[
          "GroupMind",
          "├── card",
          "│   ├── head            avatar, name, how many kept · Filter · Edit",
          "│   ├── FilterBar",
          "│   └── masonry         BlockView tiles: tap to open, hold for Open and Save to my Mind",
          "└── From the chat       the last six files and links · Show in chat · Keep",
        ]} />
      </Section>

      <Section title="Guidelines">
        <Guidance
          dos={[
            "Keep it small on the page: what's kept and the filter. Changing it happens in Edit.",
            "Say who keeps it when you can't: Admins keep it.",
            "Mark what's already kept, so nothing is kept twice.",
          ]}
          donts={[
            "Edit the group's Mind in place. Edit opens the editor, on a copy.",
            "Drop the files and links from the chat: this is where the Files and Links tabs went.",
          ]}
        />
      </Section>

      <Section title="API reference">
        <ApiTable name="GroupMind" props={[
          ["group", "Chat", "—", "The group. Its Mind, tone and roles come from it."],
          ["files", "ChatFile[]", "—", "{ message, a }: attachments that aren't pictures, newest first."],
          ["links", "ChatLink[]", "—", "{ id, message, url, domain, label }: links in its messages."],
          ["onJump", "(messageId: string) => void", "—", "Show in chat was tapped."],
          ["onToast", "(text: string) => void", "—", "Kept, saved, saved for everyone."],
        ]} />
      </Section>
    </>
  );
}

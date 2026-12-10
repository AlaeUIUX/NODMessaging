import { Code, Section } from "../../../kit";
import { ApiTable, Guidance, Tree } from "../../Api";
import { Source, Usage } from "../../Parts";
import { Preview } from "../../Preview";
import {
  MindPickDemo, MindShareCardDemo, RequestsDemo, SendSheetDemo, SharedItemDemo, SharedLinkDemo, SharedPageDemo, ShareSettingsLinkDemo,
  ShareSheetDemo,
} from "../../demos/browseShare";

const SANDBOX_NOTE = (
  <p>The demos run on the chat store and the Mind store in sandbox mode: every Mind starts from its seed, in memory, so what you share, send or allow here stays on this page.</p>
);

/* ===========================================================================
   Share sheet
   =========================================================================== */

const SHARE = `const share = { owner: me, collectionId: "c-german" }

<ShareSheet share={share} onClose={close} onSend={() => openSheet(
  <SendSheet share={share} onClose={closeSheet} onSent={toast} />
)} />`;

const SEND = `<SendSheet share={{ owner: me, collectionId: "c-german" }} onClose={close} onSent={toast} />`;

const REQUESTS = `<RequestsSheet
  me={me}
  onClose={close}
  onOpenShare={(share) => openSheet(<ShareSheet share={share} onClose={closeSheet} onSend={send} />)}
  onToast={toast}
/>`;

const SETTINGS_LINK = `// A notification said "Charles wants to edit". Tapping it:
<ShareSettingsLink share={{ owner: me, collectionId: "c-german" }} onClose={close} />`;

const PICK = `<MindPickSheet
  chatId="dm"
  mode="collection"   // or "item"
  onSend={(card, summary) => sendCard(chat.id, card, summary)}
  onClose={close}
/>`;

export function ShareSheetPage() {
  return (
    <>
      <Preview code={SHARE}><ShareSheetDemo /></Preview>

      <Source slug="share-sheet" />
      <Usage slug="share-sheet" code={`<ShareSheet share={{ owner, collectionId, blockId }} onClose={close} onSend={openSend} />`}>
        <p>Sharing from Mind, the way Drive does it. A share is a <Code>ShareRef</Code>: whose Mind, which collection and, for one item, which block. <Code>ShareSheet</Code> says who has it: people added by name, @username, number or email, each able to view or edit, or anyone with the link. Whether they may make a copy is a switch. Then Copy link, or Send to a chat. Every change is saved as it&apos;s made; Done only closes.</p>
        {SANDBOX_NOTE}
      </Usage>

      <Section title="Composition">
        <Tree lines={[
          "ShareSheet",
          "├── what              its emoji, name, what's in it",
          "├── asking            people asking for access, at the top",
          "├── add people        search, View | Edit",
          "├── people            each with View | Edit, or remove",
          "├── General access    Restricted | Anyone with the link",
          "├── Let people make a copy",
          "└── Copy link · Send to a chat",
        ]} />
      </Section>

      <Section title="Send to a chat">
        <p><Code>SendSheet</Code> picks one of your chats, newest first, with a message if you like, and sends the share as a card. Anyone in that chat who can&apos;t open it yet is given access with the role you pick; if they already can, it says so.</p>
        <Preview code={SEND}><SendSheetDemo /></Preview>
      </Section>

      <Section title="Asking for access">
        <p>Someone who can&apos;t open a share can ask. <Code>RequestsSheet</Code> lists everyone asking for access across your Mind: who, for what, how long ago, with Decline and Allow. Allowing gives them the role they asked for. Someone not in your contacts gets Allow…, which opens the share&apos;s sheet to confirm.</p>
        <Preview code={REQUESTS}><RequestsDemo /></Preview>
      </Section>

      <Section title="From a notification">
        <p><Code>ShareSettingsLink</Code> is what an ask-for-access notification opens: the share sheet for that share, the person asking at the top, and Send to a chat in the same place, with its own toast.</p>
        <Preview code={SETTINGS_LINK}><ShareSettingsLinkDemo /></Preview>
      </Section>

      <Section title="From a chat">
        <p>The other way round: in a chat, <Code>MindPickSheet</Code> picks a collection, or any item in your Mind, and who in the chat may edit it. It hands back the card and a one-line summary to send.</p>
        <Preview code={PICK}><MindPickDemo /></Preview>
      </Section>

      <Section title="Guidelines">
        <Guidance
          dos={[
            "Start people on Can view. Edit is one tap away.",
            "Say who has it in a few words: Charles and 2 others, Anyone with the link can view.",
            "Put people asking for access first, where they can be answered.",
          ]}
          donts={[
            "Ask for Save. Sharing changes as you make it, like Drive.",
            "Open a share to anyone with the link without saying so on the card.",
            "Allow someone you can't see without a confirm.",
          ]}
        />
      </Section>

      <Section title="API reference">
        <ApiTable name="ShareRef" props={[
          ["owner", "string", "—", "Whose Mind it's in."],
          ["collectionId", "string", "—", "The collection."],
          ["blockId", "string", "—", "One item in it, instead of the whole collection."],
        ]} />
        <ApiTable name="ShareSheet" props={[
          ["share", "ShareRef", "—", "What's being shared. Renders nothing once it's gone."],
          ["onClose", "() => void", "—", "After it has animated out."],
          ["onSend", "() => void", "—", "Send to a chat was tapped."],
        ]} />
        <ApiTable name="SendSheet" props={[
          ["share", "ShareRef", "—", "What's being sent."],
          ["onClose", "() => void", "—", "After it has animated out."],
          ["onSent", "(text: string) => void", "—", `Sent: "Sent to Charles Owen".`],
        ]} />
        <ApiTable name="RequestsSheet" props={[
          ["me", "string", "—", "Whose shares: people asking for access to yours."],
          ["onClose", "() => void", "—", "After it has animated out."],
          ["onOpenShare", "(share: ShareRef) => void", "—", "Someone asking was tapped, or Allow… for a stranger."],
          ["onToast", "(text: string) => void", "—", "Allowed, declined."],
        ]} />
        <ApiTable name="ShareSettingsLink" props={[
          ["share", "ShareRef", "—", "Your share."],
          ["onClose", "() => void", "—", "Done, or after sending."],
        ]} />
        <ApiTable name="MindPickSheet" props={[
          ["chatId", "string", "—", "The chat it's going to."],
          ["mode", `"collection" | "item"`, "—", "A whole collection, or one item from anywhere."],
          ["onSend", "(card: Card, summary: string) => void", "—", "The card to send, and a line for the preview."],
          ["onClose", "() => void", "—", "After it has animated out."],
        ]} />
      </Section>
    </>
  );
}

/* ===========================================================================
   Shared from Mind
   =========================================================================== */

const CARD = `// In a chat, a message with a { type: "mind" } card:
<MindShareCard message={message} card={{ type: "mind", owner: "charles", collectionId: "c-lumen", title: "Lumen", emoji: "📱" }} interactive />`;

const ITEM = `<SharedItemSheet share={{ owner: "reema", collectionId: "c-home", blockId }} onClose={close} onToast={toast} />`;

const PAGE = `<SharedPage share={{ owner: "charles", collectionId: "c-lumen" }} onClose={close} onToast={toast} />`;

const LINK = `// Opened from a ?mind= link: a page for a collection, a sheet for an item.
<SharedLink share={parseShareToken(token)!} onClose={close} />`;

export function SharedLinkPage() {
  return (
    <>
      <Preview code={CARD}><MindShareCardDemo /></Preview>

      <Source slug="shared-link" />
      <Usage slug="shared-link" code={`<MindShareCard message={message} card={card} interactive />`}>
        <p>What the people it&apos;s shared with see. In a chat a share is a <Code>MindShareCard</Code>. It reads the original live, so changes show straight away, and so does access being given or taken: with access it opens; without, it says so and offers Ask for access; once it&apos;s gone from its owner&apos;s Mind, it says that. Here: Lumen, which Charles shared with you to edit; Reema&apos;s Sage &amp; oak palette, shared on its own to view; and Charles&apos;s Money, which isn&apos;t shared with you.</p>
        {SANDBOX_NOTE}
      </Usage>

      <Section title="An item">
        <p><Code>SharedItemSheet</Code> shows one shared item as a sheet: the thing itself, whose it is, and Save a copy to my Mind when copies are allowed. With edit access it&apos;s editable in place, and what you change shows for its owner too.</p>
        <Preview code={ITEM}><SharedItemDemo /></Preview>
      </Section>

      <Section title="A collection">
        <p><Code>SharedPage</Code> is a shared collection as its own page, pushed in over the chat. The first time it loads it shows a skeleton, as it would from a server. Then the items, with Mind&apos;s filters, Edit when you may (what you change shows for everyone it&apos;s shared with), Make a copy when copies are allowed, and Ask to edit when you can only view.</p>
        <Preview code={PAGE}><SharedPageDemo /></Preview>
      </Section>

      <Section title="From a link">
        <p><Code>SharedLink</Code> is what a nod link opens: the page for a collection, the sheet for an item, with its own toast.</p>
        <Preview code={LINK}><SharedLinkDemo /></Preview>
      </Section>

      <Section title="Guidelines">
        <Guidance
          dos={[
            "Say whose it is on the card: From Charles's Mind.",
            "Offer Ask for access when someone can't open it.",
            "Keep the card in the chat when access goes. It says so instead.",
          ]}
          donts={[
            "Copy the share into the chat. The card points at the original.",
            "Hide that a collection is still loading. Show the skeleton.",
          ]}
        />
      </Section>

      <Section title="API reference">
        <ApiTable name="MindShareCard" props={[
          ["message", "Message", "—", "The message it came in."],
          ["card", `{ type: "mind"; owner; collectionId; blockId?; title; emoji }`, "—", "What it points at, with the title and emoji it was sent with."],
          ["interactive", "boolean", "—", "Whether it opens and asks. Off in previews."],
        ]} />
        <ApiTable name="SharedItemSheet" props={[
          ["share", "ShareRef", "—", "The item (blockId set)."],
          ["onClose", "() => void", "—", "After it has animated out."],
          ["onToast", "(text: string) => void", "—", "Saved a copy."],
          ["saving", "boolean", "false", "Opens straight on Save a copy to."],
        ]} />
        <ApiTable name="SharedPage" props={[
          ["share", "ShareRef", "—", "The collection."],
          ["onClose", "() => void", "—", "After it has slid out."],
          ["onToast", "(text: string) => void", "—", "Short notes."],
        ]} />
        <ApiTable name="SharedLink" props={[
          ["share", "ShareRef", "—", "From the link."],
          ["onClose", "() => void", "—", "Once it's closed and its toast has gone."],
        ]} />
      </Section>
    </>
  );
}

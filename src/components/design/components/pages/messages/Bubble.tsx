import { Code, Section } from "../../../kit";
import { ApiTable, Guidance } from "../../Api";
import {
  BubbleDeleted, BubbleEmoji, BubbleFiles, BubbleHero, BubblePhotos, BubblePost, BubbleReactions, BubbleReplies, BubbleRuns, BubbleStatuses, BubbleVoice,
} from "../../demos/messagesBits";
import { Source, Usage } from "../../Parts";
import { Preview } from "../../Preview";

const HERO = `<MessageList {...thread}>
  {(row) => (
    <MessageRow
      {...row}
      meId={me}
      isGroup
      highlighted={highlighted === row.message.id}
      focused={menu?.message.id === row.message.id}
      onReply={setReplyTo}
      onMenu={openMenu}
      onToggleReaction={toggleReaction}
      onShowReactions={showReactions}
      onShowReceipts={showReceipts}
      onRetry={retry}
      onJumpTo={jumpTo}
    />
  )}
</MessageList>`;

const USAGE = `<MessageRow
  message={message}
  quoted={repliedTo}
  isMine={message.authorId === me}
  pos="single"
  avatarSlot showAvatar showByline
  showStatus={false}
  isGroup isNew={false}
  highlighted={false} focused={false}
  meId={me}
  {...handlers}
/>

// Just what goes inside the bubble (the hold menu's lifted copy uses this):
<div className={bubbleClass(message)}>
  <BubbleBody message={message} interactive={false} />
</div>`;

const RUNS = `// The thread works out each message's place in its run:
// "first", "middle", "last", or "single" on its own.
// Only the last (or single) one gets the tail, the avatar sits by it,
// and the byline sits over the first.
<MessageRow {...row} pos="first" showByline />
<MessageRow {...row} pos="middle" />
<MessageRow {...row} pos="last" showAvatar />`;

const REPLY = `send(chatId, "Me, I'll open it at 13:30", { replyToId: question.id })

// In the thread, pass the message it answers:
<MessageRow {...row} quoted={byId.get(row.message.replyToId)} onJumpTo={jumpTo} />`;

const REACT = `// Double-tap: a heart. Hold: any reaction. Tap a badge: who sent it.
<MessageRow
  {...row}
  onToggleReaction={(m, emoji) => toggleReaction(m, emoji)}
  onShowReactions={(m) => openSheet(<ReactionSheet message={m} … />)}
/>`;

const PHOTOS = `// Photos ride on attachments; the bubble steps aside for them.
send(chatId, "", { attachments: photos })
send(chatId, "The second one, with the long table", { attachments: [photo] })`;

const FILES = `send(chatId, "Budget, and the floor plan", {
  attachments: [budgetXlsx, hallBFig],
})`;

const VOICE = `const note: Message = {
  ...message,
  kind: "voice",
  durationMs: 14_000,
  waveform: levels,   // any numbers; drawn as 28 bars
}`;

const EMOJI = `send(chatId, "🙌")       // up to three emoji: large, no bubble
send(chatId, "🍕🍕🔥")`;

const POST = `// A message that starts with "# " is a post: a page, not a bubble.
send(chatId, \`# Launch week
What happens when, so nobody has to ask.

- **Mon** · press kit goes out
- **Wed** · doors at 18:00, Hall B\`)`;

const DELETED = `deleteMessage(message)            // "Message deleted", for everyone
editMessage(message, "Doors at 18:30, not 18:00")  // "Edited" in the bubble`;

const STATUS = `// Mine only, on the last of my messages, while the talk is still on it.
<MessageRow {...row} showStatus onRetry={retry} onShowReceipts={showReceipts} />`;

export default function BubblePage() {
  return (
    <>
      <Preview code={HERO} minHeight={420}><BubbleHero /></Preview>

      <Source slug="bubble" />
      <Usage slug="bubble" code={USAGE}>
        <p>
          <Code>MessageRow</Code> is one message and everything around it. The thread renders one per message and
          hands it the place in its run, whether to show a byline, an avatar and the delivery line. It handles its own
          gestures: swipe to reply, hold for the menu, double-tap for a heart. Anything that happens beyond the row
          (the menu, a sheet) comes back through its handlers.
        </p>
      </Usage>

      <Section title="Runs">
        <p>Messages from one person within a few minutes join up: the corners between them tighten, only the last carries the tail, and the name and face appear once.</p>
        <Preview code={RUNS} minHeight={340}><BubbleRuns /></Preview>
      </Section>

      <Section title="Replies">
        <p>A reply carries a short quote of what it answers. Tap the quote to go back to it.</p>
        <Preview code={REPLY} minHeight={340}><BubbleReplies /></Preview>
      </Section>

      <Section title="Reactions">
        <p>Badges hang off the bottom corner, yours tinted. Double-tap the middle message, then tap a badge to see who reacted.</p>
        <Preview code={REACT} minHeight={480}><BubbleReactions /></Preview>
      </Section>

      <Section title="Photos">
        <p>Photos never sit inside a text bubble. One keeps its shape; several stack, with a count. A caption goes under the photo. Tap either.</p>
        <Preview code={PHOTOS} minHeight={700}><BubblePhotos /></Preview>
      </Section>

      <Section title="Files">
        <p>Each file is one row: its icon, name, size, and a round download button. With text, the files go under it.</p>
        <Preview code={FILES} minHeight={300}><BubbleFiles /></Preview>
      </Section>

      <Section title="Voice">
        <p>Play, a waveform that fills as it plays, and the length. Playback here is simulated and quick.</p>
        <Preview code={VOICE} minHeight={260}><BubbleVoice /></Preview>
      </Section>

      <Section title="Emoji only">
        <Preview code={EMOJI} minHeight={300}><BubbleEmoji /></Preview>
      </Section>

      <Section title="Post">
        <p>A message that starts with a heading reads as a page: wider, no tail, and a caption naming who made it.</p>
        <Preview code={POST} minHeight={360}><BubblePost /></Preview>
      </Section>

      <Section title="Deleted and edited">
        <Preview code={DELETED} minHeight={260}><BubbleDeleted /></Preview>
      </Section>

      <Section title="Delivery">
        <p>Under my last message, in words: Sending…, Sent, Delivered, Read. A failure stays, with Retry. In a group, Read becomes Read by 3, and opens who.</p>
        <Preview code={STATUS} minHeight={300}><BubbleStatuses /></Preview>
      </Section>

      <Section title="Cards">
        <p>Polls, checklists, plans and the rest go through the same row: <Code>BubbleBody</Code> hands a card message to <Code>CardView</Code>. See the Cards group.</p>
      </Section>

      <Section title="Guidelines">
        <Guidance
          dos={[
            "Let the thread decide runs, bylines and avatars; pass what it gives you.",
            "Keep the delivery line on the last of your own messages only.",
            "Send photos as attachments, so they stand on their own.",
          ]}
          donts={[
            "Put a photo inside a text bubble, or text over a photo.",
            "Colour bubbles by person. Theirs are stone, yours are blue.",
            "Show a time on every bubble. It's under each one, a swipe away.",
          ]}
        />
      </Section>

      <Section title="API reference">
        <ApiTable name="MessageRow" props={[
          ["message", "Message", "—", "The message."],
          ["quoted", "Message", "—", "What it replies to, for the quote above it."],
          ["isMine", "boolean", "—", "Sent by me: on the right, in blue."],
          ["pos", `"single" | "first" | "middle" | "last"`, "—", "Its place in a run, for corners and the tail."],
          ["avatarSlot", "boolean", "—", "Leave room for a face on the left (theirs, in a group)."],
          ["showAvatar", "boolean", "—", "Show the face, on the last of a run."],
          ["showByline", "boolean", "—", "Show their name, over the first of a run."],
          ["showStatus", "boolean", "—", "Show the delivery line under it."],
          ["isGroup", "boolean", "—", "In a group: Read becomes Read by n, and opens who."],
          ["isNew", "boolean", "—", "Newly arrived: it animates in (mine grows out of the composer)."],
          ["highlighted", "boolean", "—", "Flash it once, after a jump to it."],
          ["saved", "boolean", "false", "Newly saved to Mind: it catches the light."],
          ["focused", "boolean", "—", "Hidden while the hold menu shows its copy."],
          ["meId", "string", "—", "Who I am, for my own reactions."],
          ["onReply", "(m) => void", "—", "Swiped far enough to reply."],
          ["onMenu", "(m, pos, bubble, armed) => void", "—", "Held, right-clicked or Enter: open the menu at the bubble."],
          ["onToggleReaction", "(m, emoji) => void", "—", "Double-tapped (a heart)."],
          ["onShowReactions", "(m) => void", "—", "A reaction badge was tapped."],
          ["onShowReceipts", "(m) => void", "—", "Read by n was tapped."],
          ["onRetry", "(m) => void", "—", "Retry on a failed message."],
          ["onJumpTo", "(id) => void", "—", "The reply quote was tapped."],
        ]} />
        <ApiTable name="BubbleBody" props={[
          ["message", "Message", "—", "Text, voice, photos, files or a card."],
          ["interactive", "boolean", "true", "Off for a copy: nothing inside responds."],
        ]} />
      </Section>
    </>
  );
}

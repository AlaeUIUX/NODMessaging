import { Code, Section } from "../../../kit";
import { ApiTable, Guidance, Tree } from "../../Api";
import { Source, Usage } from "../../Parts";
import { Preview } from "../../Preview";
import {
  AddToListDemo, ChatHoldDemo, InboxRowDemo, ListSheetDemo, MoreSheetDemo, RowStatesDemo, TicksDemo,
} from "../../demos/browseInbox";

/* ===========================================================================
   Inbox row
   =========================================================================== */

const ROW_HERO = `<SwipeRow
  onTap={() => openChat(chat)}
  onHold={(el) => setHold({ id: chat.id, el })}
  leading={[
    { id: "read", label: "Read", icon: <IconMarkRead />, tone: "accent", run: markRead },
    { id: "pin", label: "Pin", icon: <IconPin />, tone: "ink", run: pin },
  ]}
  trailing={[
    { id: "more", label: "More", icon: <IconMore />, tone: "grey", run: openMore },
    { id: "archive", label: "Archive", icon: <IconArchive />, tone: "accent", removes: true, run: archive },
  ]}
  open={swiped === chat.id}
  onOpenChange={(o) => setSwiped(o ? chat.id : null)}
>
  <Avatar glyph={id.glyph} tone={id.tone} photo={id.photo} size={56} shape="circle" />
  <div className={styles.rowMain}>
    <div className={styles.rowText}>
      <span className={styles.rowName}>{id.label}</span>
      <span className={styles.rowPreview}><RowPreview row={row} me={me} typing={typing} /></span>
    </div>
    <div className={styles.rowSide}>
      <span className={styles.rowTime}>{time}</span>
      {badge && <span className={styles.rowBadge}>{badge}</span>}
    </div>
  </div>
</SwipeRow>`;

const ROW_USAGE = `<SwipeRow onTap={open} onHold={hold} leading={leading} trailing={trailing}
  open={open} onOpenChange={setOpen}>
  {/* avatar, name, preview, time, badge */}
</SwipeRow>`;

const ROW_STATES = `// Typing beats a draft; a draft beats the last message.
<RowPreview row={row} me={me} typing={<>typing<span className={styles.ellipsis}>…</span></>} />
<RowPreview row={{ ...row, draft: { text: "Can you send the deck before 3?", at } }} me={me} typing={null} />

// The badge: a count that notifies, "@" when you're mentioned,
// grey when the chat is muted, an empty dot when marked unread by hand.
<span className={styles.rowBadge} data-quiet={muted ? "" : undefined} data-dot={marked ? "" : undefined}>{badge}</span>`;

const TICKS = `<Ticks status="pending" />   // a clock
<Ticks status="sent" />      // one tick
<Ticks status="delivered" /> // two
<Ticks status="read" />      // two, in blue
<Ticks status="failed" />    // a red alert`;

export function InboxRowPage() {
  return (
    <>
      <Preview code={ROW_HERO}><InboxRowDemo /></Preview>

      <Source slug="inbox-row" />
      <Usage slug="inbox-row" code={ROW_USAGE}>
        <p>Three pieces. <Code>SwipeRow</Code> is the row that moves: swipe right for the leading actions, left for the trailing ones, hold to press it in and open the peek. <Code>RowPreview</Code> writes the one line under the name. <Code>Ticks</Code> are the delivery ticks it puts before your own messages. The inbox works out each row&apos;s <Code>RowData</Code> and lays out the avatar, name, time and badge itself.</p>
      </Usage>

      <Section title="Composition">
        <Tree lines={[
          "SwipeRow",
          "├── leading actions      swipe right: Read, Pin",
          "├── row (button)",
          "│   ├── Avatar | group mark",
          "│   ├── rowText",
          "│   │   ├── rowName",
          "│   │   └── rowPreview   RowPreview + Ticks",
          "│   └── rowSide          time, pin, muted bell, badge",
          "└── trailing actions     swipe left: More, Archive",
        ]} />
      </Section>

      <Section title="How it moves">
        <p>Under the finger the row follows exactly. Let go and a spring takes over from the finger&apos;s own speed (response .38, damping .86), and where it rests comes from where the flick was heading. Swipe past 60% of the width and the outermost action glides over the others with a tick; let go and it runs. Back under 50% and it lets go. An action with <Code>removes</Code> slides the row all the way off.</p>
        <p>The 20px at the left edge stays free for iOS&apos;s back swipe. Only one row rests open: the list closes the others through <Code>open</Code> and <Code>onOpenChange</Code>.</p>
      </Section>

      <Section title="What the line says">
        <p>Someone typing beats a draft, and a draft beats the last message. A group adds who wrote it, and the channel when it isn&apos;t #general. Cards, photos and voice notes get their own small icon.</p>
        <Preview code={ROW_STATES}><RowStatesDemo /></Preview>
      </Section>

      <Section title="Ticks">
        <p>The same ticks as under a bubble, sized for the row.</p>
        <Preview code={TICKS} minHeight={160}><TicksDemo /></Preview>
      </Section>

      <Section title="Guidelines">
        <Guidance
          dos={[
            "Put the action you'll do most at the outer edge: Archive on the left swipe, Read on the right.",
            "Keep two actions a side. A third belongs in More.",
            "Show what would notify. A muted chat's count goes grey, not away.",
          ]}
          donts={[
            "Put a destructive action on a full swipe. Archive can be undone; Delete can't.",
            "Write “You:” before your own messages. The ticks already say it's yours.",
            "Bold the whole row for unread. The time and badge carry it.",
          ]}
        />
      </Section>

      <Section title="API reference">
        <ApiTable name="SwipeRow" props={[
          ["children", "ReactNode", "—", "The row's insides."],
          ["onTap", "() => void", "—", "Opens the chat. A drag or a hold never counts as a tap."],
          ["onHold", "(el: HTMLElement) => void", "—", "After 380ms held still, with the row to rise from."],
          ["leading", "SwipeAction[]", "—", "Revealed by swiping right; the first is the outermost."],
          ["trailing", "SwipeAction[]", "—", "Revealed by swiping left; the last is the outermost."],
          ["open", "boolean", "—", "Whether it rests open."],
          ["onOpenChange", "(open: boolean) => void", "—", "So the list can keep one row open."],
        ]} />
        <ApiTable name="SwipeAction" props={[
          ["id · label · icon", "string · string · ReactNode", "—", "What it is and what it shows."],
          ["tone", `"accent" | "ink" | "grey"`, "—", "Its colour. Blue for the main one, ink for Pin, grey for More."],
          ["removes", "boolean", "false", "Takes the chat out of this list: the row slides off."],
          ["run", "() => void", "—", "What it does."],
        ]} />
        <ApiTable name="RowPreview" props={[
          ["row", "RowData", "—", "The row as the inbox worked it out: last message, draft, channel."],
          ["me", "string", "—", "Who's looking, for ticks and “who:”."],
          ["typing", "ReactNode | null", "—", "Who's typing, when anyone is."],
          ["typingChannel", "string", "—", "The channel they're typing in, when it isn't #general."],
        ]} />
        <ApiTable name="Ticks" props={[
          ["status", `"pending" | "sent" | "delivered" | "read" | "failed"`, "—", "The message's delivery."],
        ]} />
      </Section>
    </>
  );
}

/* ===========================================================================
   Chat hold menu
   =========================================================================== */

const HOLD_HERO = `{hold && (
  <ChatHold
    anchor={hold.el}
    row={row}
    me={me}
    actions={[
      { id: "read", label: "Mark as read", icon: <IconMarkRead />, run: markRead },
      { id: "pin", label: "Pin", icon: <IconPin />, run: pin },
      { id: "mute", label: "Mute…", icon: <IconBellOff />, run: mute },
      "sep",
      { id: "archive", label: "Archive", icon: <IconArchive />, run: archive },
    ]}
    onOpen={() => openChat(row.chat)}
    onClose={() => setHold(null)}
  />
)}`;

const HOLD_USAGE = `<ChatHold anchor={el} row={row} me={me} actions={actions} onOpen={open} onClose={close} />`;

export function ChatHoldPage() {
  return (
    <>
      <Preview code={HOLD_HERO}><ChatHoldDemo /></Preview>

      <Source slug="chat-hold" />
      <Usage slug="chat-hold" code={HOLD_USAGE}>
        <p>Render it when a <Code>SwipeRow</Code> calls <Code>onHold</Code>, with the element it gives you as <Code>anchor</Code>. The peek grows out of that row. It reads the last 14 messages from the store and draws a line where you stopped reading. Tapping the peek opens the chat; tapping the scrim or pressing Escape closes it.</p>
      </Usage>

      <Section title="Composition">
        <Tree lines={[
          "ChatHold (dialog)",
          "├── scrim               tap to close",
          "├── peek                tap to open the chat",
          "│   ├── head            avatar, name, members",
          "│   └── body            last messages, “unread” line",
          "└── menu                actions, \"sep\" for a line",
        ]} />
      </Section>

      <Section title="Guidelines">
        <Guidance
          dos={[
            "Offer the same actions as the swipes and More, so nothing is only behind a gesture.",
            "Group them: reading and pinning first, then the chat's settings, then a line, then Archive.",
          ]}
          donts={[
            "Close it on the finger that held: it ignores taps for the first 450ms.",
            "Pile actions into it. Every one you add makes the peek smaller.",
          ]}
        />
      </Section>

      <Section title="API reference">
        <ApiTable name="ChatHold" props={[
          ["anchor", "HTMLElement", "—", "The row it rises from."],
          ["row", "RowData", "—", "The chat, and where its newest message is."],
          ["me", "string", "—", "Who's looking."],
          ["actions", `HoldAction[]`, "—", `Each { id, label, icon, danger?, run }, or "sep" for a line.`],
          ["onOpen", "() => void", "—", "The peek was tapped."],
          ["onClose", "() => void", "—", "After it has animated out."],
        ]} />
      </Section>
    </>
  );
}

/* ===========================================================================
   Action sheet
   =========================================================================== */

const MORE_HERO = `<MoreSheet
  title="Charles Owen"
  onClose={() => setMore(null)}
  actions={[
    { id: "mute", label: "Mute…", icon: <IconBellOff />, run: mute },
    { id: "fav", label: "Add to Favourites", icon: <IconHeart />, run: favourite },
    { id: "list", label: "Add to list…", icon: <IconListView />, run: addToList },
  ]}
/>`;

export function ActionSheetPage() {
  return (
    <>
      <Preview code={MORE_HERO}><MoreSheetDemo /></Preview>

      <Source slug="action-sheet" />
      <Usage slug="action-sheet" code={`<MoreSheet title={name} actions={actions} onClose={close} />`}>
        <p>It&apos;s a <Code>Sheet</Code> with a list of actions under the chat&apos;s name. Tapping one closes the sheet first and runs the action once it&apos;s gone, so a second sheet can open cleanly in its place. It opens from More on a swiped row.</p>
      </Usage>

      <Section title="Guidelines">
        <Guidance
          dos={[
            "End a label with … when it opens something else: Mute…, Add to list….",
            "Say what changes: Add to Favourites, then Remove from Favourites.",
          ]}
          donts={[
            "Repeat what's already one swipe away.",
            "Use it for a choice between options. That's a segmented control or a list with a tick.",
          ]}
        />
      </Section>

      <Section title="API reference">
        <ApiTable name="MoreSheet" props={[
          ["title", "string", "—", "The chat's name, as the sheet's title."],
          ["actions", "SheetAction[]", "—", "Each { id, label, icon, danger?, run }."],
          ["onClose", "() => void", "—", "After it has animated out."],
        ]} />
      </Section>
    </>
  );
}

/* ===========================================================================
   Chat lists
   =========================================================================== */

const ADD_HERO = `<AddToListSheet
  chatName="Reema"
  chatId="reema"
  inFavourites={favourites.has("reema")}
  lists={lists}
  onToggleFavourite={(on) => setFavourite("reema", on)}
  onToggleList={(listId, on) => setInList(listId, "reema", on)}
  onNewList={() => setListSheet({ kind: "list", seed: ["reema"] })}
  onClose={() => setAddTo(null)}
/>`;

const LIST_CODE = `<ListSheet
  mode={{ kind: "list", chatIds: ["general"] }}
  chats={pickable}
  me={me}
  onSave={(name, chatIds) => saveList(name, chatIds)}
  onDelete={editing ? () => deleteList(editing) : undefined}
  onClose={() => setListSheet(null)}
/>`;

export function ChatListsPage() {
  return (
    <>
      <Preview code={ADD_HERO}><AddToListDemo /></Preview>

      <Source slug="chat-lists" />
      <Usage slug="chat-lists" code={`<AddToListSheet chatName={name} chatId={id} inFavourites={fav} lists={lists}
  onToggleFavourite={setFav} onToggleList={toggle} onNewList={newList} onClose={close} />`}>
        <p>Two sheets for the chips along the top of the inbox. <Code>AddToListSheet</Code> puts one chat in Favourites or any of your lists; each row toggles straight away. <Code>ListSheet</Code> names a list and picks its chats, or edits Favourites. You hold the lists; the sheets only say what changed.</p>
      </Usage>

      <Section title="Making a list">
        <p>A name and the chats in it. Create (Done, when editing) stays off until the list has a name. Editing a list adds Delete list, which the inbox follows with Undo.</p>
        <Preview code={LIST_CODE}><ListSheetDemo /></Preview>
      </Section>

      <Section title="Guidelines">
        <Guidance
          dos={[
            "Name lists after what they're for: Work, Vienna trip.",
            "Open a new list with the chat you started from already picked.",
          ]}
          donts={[
            "Ask before deleting a list. Delete it, then offer Undo.",
            "Move a chat out of All by listing it. Lists are views, not folders.",
          ]}
        />
      </Section>

      <Section title="API reference">
        <ApiTable name="AddToListSheet" props={[
          ["chatName · chatId", "string · string", "—", "The chat being added."],
          ["inFavourites", "boolean", "—", "Whether it's in Favourites now."],
          ["lists", "ChatList[]", "—", "Your lists: { id, name, chatIds }."],
          ["onToggleFavourite", "(on: boolean) => void", "—", "Favourites was tapped."],
          ["onToggleList", "(listId: string, on: boolean) => void", "—", "A list was tapped."],
          ["onNewList", "() => void", "—", "New list, at the foot: closes this sheet first."],
          ["onClose", "() => void", "—", "After it has animated out."],
        ]} />
        <ApiTable name="ListSheet" props={[
          ["mode", `{ kind: "favourites"; chatIds } | { kind: "list"; list?; chatIds }`, "—", "Favourites, a new list, or one to edit. chatIds start picked."],
          ["chats", "Chat[]", "—", "Every chat you could add, newest first."],
          ["me", "string", "—", "Who's looking, for names and avatars."],
          ["onSave", "(name: string, chatIds: string[]) => void", "—", "Create or Done was tapped."],
          ["onDelete", "() => void", "—", "Shows Delete list when editing."],
          ["onClose", "() => void", "—", "After it has animated out."],
        ]} />
      </Section>
    </>
  );
}

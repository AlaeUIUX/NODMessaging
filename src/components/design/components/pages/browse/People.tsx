import { Code, Section } from "../../../kit";
import { ApiTable, Guidance, Tree } from "../../Api";
import { Source, Usage } from "../../Parts";
import { Preview } from "../../Preview";
import {
  ChannelBarDemo, ChannelSheetDemo, GroupBannerDemo, GroupSettingsDemo, InvitationRowDemo, InviteDemo, InvitePeopleDemo,
  LogoInPlaceDemo, LogoMarkDemo, MuteDemo, NewChatDemo, NewGroupDemo, PaletteDemo, ProfileDemo, QrDemo, RoleBadgesDemo,
  SettingsRowsDemo, SubPageDemo,
} from "../../demos/browsePeople";

/* ===========================================================================
   Settings row
   =========================================================================== */

const ROWS = `<Group label="Notifications" note="Calls still ring when messages are muted.">
  <Row icon={<Tile tone="accent"><IconBell /></Tile>} title="Messages"
    trailing={<Toggle on={notify} onChange={setNotify} label="Messages" />} />
  <Row icon={<Tile tone="accent"><IconMoon /></Tile>} title="Appearance" value="System" onClick={openTheme} />
  <Row icon={<Tile tone="accent"><IconGlobe /></Tile>} title="Language" sub="Arabic and English"
    value="English" onClick={openLanguage} />
</Group>
<Group>
  <Row icon={<Tile tone="danger"><IconLogout /></Tile>} title="Log out of all identities" danger onClick={logOutAll} />
</Group>`;

const SUBPAGE = `{page === "privacy" && (
  <SubPage title="Privacy" onBack={close} leaving={leaving}>
    <Group label="Who can see" note="Turn read receipts off and you won't see other people's either.">
      <Row icon={<Tile tone="accent"><IconLock /></Tile>} title="Read receipts"
        trailing={<Toggle on={receipts} onChange={setReceipts} label="Read receipts" />} />
      <Row icon={<Tile tone="accent"><IconGlobe /></Tile>} title="Last seen" value="My contacts" onClick={openLastSeen} />
    </Group>
  </SubPage>
)}`;

export function SettingsRowPage() {
  return (
    <>
      <Preview code={ROWS} minHeight={420}><SettingsRowsDemo /></Preview>

      <Source slug="settings-row" />
      <Usage slug="settings-row" code={`<Group label="Chats">
  <Row icon={<Tile tone="accent"><IconBell /></Tile>} title="Notifications" value="On" onClick={open} />
</Group>`}>
        <p>Four pieces. <Code>Group</Code> is a card of rows with an optional label above and a note below. <Code>Row</Code> is one line: give it <Code>onClick</Code> and it becomes a button with a chevron; give it <Code>trailing</Code> (a switch, a badge) and that takes the chevron&apos;s place. <Code>Tile</Code> holds the icon. <Code>SubPage</Code> is a page that slides in over Settings with Back. Group settings and Members are built from the same rows.</p>
      </Usage>

      <Section title="A page that pushes in">
        <p>Each group in Settings opens as its own page, the way a chat does. Set <Code>leaving</Code> for the 220ms it slides out, then unmount it.</p>
        <Preview code={SUBPAGE}><SubPageDemo /></Preview>
      </Section>

      <Section title="Icons stay neutral">
        <p>A <Code>Tile</Code> is a plain line icon in the text colour, the way WhatsApp&apos;s settings are: no coloured squares, so the rows read as one calm list. Only <Code>tone=&quot;danger&quot;</Code> shows, in red, for a row that ends something. Other tones are kept so callers don&apos;t change.</p>
      </Section>

      <Section title="Guidelines">
        <Guidance
          dos={[
            "Show the current value on the right: English, System, On.",
            "Use a note under the group for what a setting means, not a second line on every row.",
            "Keep the one red row for leaving: Log out, Delete group.",
          ]}
          donts={[
            "Put a chevron on a row that doesn't open anything.",
            "Mix a switch and a chevron on the same row.",
            "Colour the icons to tell rows apart.",
          ]}
        />
      </Section>

      <Section title="API reference">
        <ApiTable name="Row" props={[
          ["title", "string", "—", "What the row is."],
          ["icon", "ReactNode", "—", "Usually a Tile, or an Avatar for a person."],
          ["sub", "string", "—", "A second line under the title."],
          ["value", "string", "—", "The current value, on the right."],
          ["onClick", "() => void", "—", "Makes it a button, with a chevron."],
          ["trailing", "ReactNode", "chevron", "Replaces the chevron: a Toggle, RoleBadges, Switch."],
          ["danger", "boolean", "false", "Red title, for a row that ends something."],
        ]} />
        <ApiTable name="Group" props={[
          ["label", "string", "—", "Small caps above the card."],
          ["note", "string", "—", "Grey text under it."],
          ["children", "ReactNode", "—", "Its rows."],
        ]} />
        <ApiTable name="Tile" props={[
          ["tone", `AvatarTone | "accent" | "danger"`, "—", `Only "danger" changes how it looks.`],
          ["children", "ReactNode", "—", "The icon."],
        ]} />
        <ApiTable name="SubPage" props={[
          ["title", "string", "—", "In the bar, between Back and the action."],
          ["onBack", "() => void", "—", "Back was tapped."],
          ["action", "ReactNode", "—", "On the right of the bar: Save, Edit."],
          ["leaving", "boolean", "false", "Plays the slide out."],
          ["children", "ReactNode", "—", "Its groups."],
        ]} />
      </Section>
    </>
  );
}

/* ===========================================================================
   Group invitations
   =========================================================================== */

const INVITE_ROW = `{invitations.map((group) => (
  <InvitationRow key={group.id} group={group} onJoin={() => openChat(group)} />
))}`;

const INVITE_SHEET = `<InvitePeopleSheet groupId="general" onClose={close} onToast={toast} />`;

export function GroupInvitesPage() {
  return (
    <>
      <Preview code={INVITE_ROW} minHeight={240}><InvitationRowDemo /></Preview>

      <Source slug="group-invites" />
      <Usage slug="group-invites" code={INVITE_SHEET}>
        <p><Code>InvitePeopleSheet</Code> asks people into a group: copy its link, or pick people to get an invitation. <Code>InvitationRow</Code> is what they see, in New chat under Invitations: who asked, how many are in it, Ignore or Join. Both read the group from the store, so Join and Ignore answer it there.</p>
      </Usage>

      <Section title="Asking people in">
        <p>Anyone with the link joins straight away; people you pick get an invitation to accept. Someone already asked shows as Invited. The action counts them: Invite 2.</p>
        <Preview code={INVITE_SHEET}><InvitePeopleDemo /></Preview>
      </Section>

      <Section title="Guidelines">
        <Guidance
          dos={[
            "Say who asked: Reema invited you to Weekend in Vienna.",
            "Keep Ignore quiet and Join blue. Ignoring doesn't tell anyone.",
          ]}
          donts={[
            "Add people to a group without asking. They get an invitation.",
            "Show an invitation anywhere but New chat and the plus badge.",
          ]}
        />
      </Section>

      <Section title="API reference">
        <ApiTable name="InvitationRow" props={[
          ["group", "Chat", "—", "The group with an invitation for you. Renders nothing if there isn't one."],
          ["onJoin", "() => void", "—", "After you've joined: open it."],
        ]} />
        <ApiTable name="InvitePeopleSheet" props={[
          ["groupId", "string", "—", "The group, read live from the store."],
          ["onClose", "() => void", "—", "After it has animated out."],
          ["onToast", "(text: string) => void", "—", "Link copied, invitations sent."],
        ]} />
      </Section>
    </>
  );
}

/* ===========================================================================
   New chat
   =========================================================================== */

const NEW_CHAT = `{newChat && (
  <NewChat
    onClose={() => setNewChat(false)}
    onOpen={openChat}
    onInvite={() => setInviting(true)}
    onNewGroup={() => setNewGroup("group")}
    onNewOperation={() => setNewGroup("operation")}
    onToast={toast}
    invitations={invites}
    onJoined={openChat}
  />
)}`;

export function NewChatPage() {
  return (
    <>
      <Preview code={NEW_CHAT}><NewChatDemo /></Preview>

      <Source slug="new-chat" />
      <Usage slug="new-chat" code={`<NewChat onOpen={open} onClose={close} onInvite={invite} onNewGroup={newGroup} onToast={toast} />`}>
        <p>Opens from the plus in the inbox. It lists the people you already share a chat with, and once contacts are allowed, everyone in your address book who&apos;s on nod, with the rest to invite. Search takes a name, an @username or a number. Tapping someone opens your chat with them, or starts one.</p>
      </Usage>

      <Section title="Composition">
        <Tree lines={[
          "NewChat (Sheet)",
          "├── search",
          "├── New group · New Operation · Invite friends",
          "├── Invitations         InvitationRow, when there are any",
          "├── Contacts            people on nod",
          "└── Invite to nod       contacts who aren't, once allowed",
        ]} />
      </Section>

      <Section title="Guidelines">
        <Guidance
          dos={[
            "Ask for contacts only when someone taps Allow, with the alert saying why.",
            "Put invitations first: they're waiting for an answer.",
          ]}
          donts={[
            "Make someone pick between a chat and a group up front. Start with people.",
            "List people twice when they're in your contacts and your chats.",
          ]}
        />
      </Section>

      <Section title="API reference">
        <ApiTable name="NewChat" props={[
          ["onOpen", "(chat: Chat) => void", "—", "Someone was picked: their chat, new or not."],
          ["onClose", "() => void", "—", "After it has animated out."],
          ["onInvite", "() => void", "—", "Invite friends."],
          ["onNewGroup", "() => void", "—", "New group."],
          ["onNewOperation", "() => void", "—", "New Operation. Hidden without it."],
          ["onToast", "(text: string) => void", "—", "Short notes."],
          ["invitations", "Chat[]", "[]", "Groups waiting for an answer."],
          ["onJoined", "(group: Chat) => void", "—", "An invitation was accepted."],
        ]} />
      </Section>
    </>
  );
}

/* ===========================================================================
   Mute
   =========================================================================== */

const MUTE = `<MuteSheet
  me={me}
  chatId="general"
  name="NOD Team"
  onClose={close}
  onToast={toast}
/>`;

const MUTE_CHANNEL = `<MuteSheet
  me={me}
  chatId="general--design"
  name="#design"
  group={{ id: "general", name: "NOD Team" }}
  onClose={close}
  onToast={toast}
/>`;

export function MutePage() {
  return (
    <>
      <Preview code={MUTE}><MuteDemo /></Preview>

      <Source slug="mute" />
      <Usage slug="mute" code={`<MuteSheet me={me} chatId={chat.id} name={name} onClose={close} onToast={toast} />`}>
        <p>Three choices, a radio group: Everything, Only @mentions, Nothing. Anything quieter than Everything asks for how long. Done saves the rule for that person and that chat, and the toast says what it is now: <Code>NOD Team: Only @mentions until 18:30</Code>.</p>
        <p>In these docs the sheet saves under a made-up person and the demo takes the rule away again straight after, so nothing is left in your prototype; the demo just says what you chose.</p>
      </Usage>

      <Section title="A channel">
        <p>Pass the channel&apos;s <Code>group</Code> and a fourth choice comes first: Same as NOD Team. A channel follows its group until it has a rule of its own.</p>
        <Preview code={MUTE_CHANNEL}><MuteDemo channel /></Preview>
      </Section>

      <Section title="Guidelines">
        <Guidance
          dos={[
            "Offer Only @mentions before Nothing. Most people want quieter, not silent.",
            "Show a muted chat's count in grey, and a bell with a line through it by the time.",
          ]}
          donts={[
            "Hide how long. Every quieter choice says until when.",
            "Hide a muted chat. It stays where it is, just quiet.",
          ]}
        />
      </Section>

      <Section title="API reference">
        <ApiTable name="MuteSheet" props={[
          ["me", "string", "—", "Whose rules: each person has their own."],
          ["chatId", "string", "—", "The chat or channel."],
          ["name", "string", "—", `As it reads: "NOD Team", "#design", "Charles".`],
          ["group", "{ id: string; name: string }", "—", "For a channel: the group it follows."],
          ["onClose", "() => void", "—", "After it has animated out."],
          ["onToast", "(text: string) => void", "—", "What it's set to now."],
        ]} />
      </Section>
    </>
  );
}

/* ===========================================================================
   New group
   =========================================================================== */

const NEW_GROUP = `<NewGroupSheet
  onClose={() => setNewGroup(null)}
  onCreated={(chat) => openChat(chat)}
/>`;

export function NewGroupPage() {
  return (
    <>
      <Preview code={NEW_GROUP}><NewGroupDemo /></Preview>

      <Source slug="new-group" />
      <Usage slug="new-group" code={`<NewGroupSheet onClose={close} onCreated={open} startAs="group" />`}>
        <p>A <Code>Sheet</Code> in steps. First the look: a picture or initials, a name, what it&apos;s for, and a colour, with the banner showing it as you type. Then who&apos;s in it. Next stays off until there&apos;s a name. Create makes the group in the store and hands it to <Code>onCreated</Code>.</p>
      </Usage>

      <Section title="An Operation">
        <p><Code>startAs=&quot;operation&quot;</Code> starts the Kind switch on Operation, which adds a step between: the zone template. Back goes a step back instead of closing.</p>
        <Preview code={`<NewGroupSheet startAs="operation" onClose={close} onCreated={open} />`}><NewGroupDemo operation /></Preview>
      </Section>

      <Section title="Guidelines">
        <Guidance
          dos={[
            "Show the banner as it'll look while the name is typed.",
            "Let people skip the picture: initials on a colour are a fine face.",
          ]}
          donts={[
            "Ask for roles and channels here. They're in the group's settings once it exists.",
            "Make a description required.",
          ]}
        />
      </Section>

      <Section title="API reference">
        <ApiTable name="NewGroupSheet" props={[
          ["onClose", "() => void", "—", "After it has animated out."],
          ["onCreated", "(chat: Chat) => void", "—", "The new group."],
          ["startAs", `"group" | "operation"`, `"group"`, "Where the Kind switch starts."],
        ]} />
      </Section>
    </>
  );
}

/* ===========================================================================
   Group banner
   =========================================================================== */

const BANNER = `<GroupBanner look={{
  name: "NOD Team",
  description: "The people building NOD. Launch planning, design reviews and the occasional lunch vote.",
  tone: "ochre",
}} />`;

const ROLES = `<Row
  icon={<Avatar glyph="CO" tone="denim" size={36} shape="circle" />}
  title="Charles Owen"
  trailing={<RoleBadges group={group} userId="charles" />}
/>`;

export function GroupBannerPage() {
  return (
    <>
      <Preview code={BANNER}><GroupBannerDemo /></Preview>

      <Source slug="group-banner" />
      <Usage slug="group-banner" code={`<GroupBanner look={{ name, description, tone, photo }} />`}>
        <p>The top of a group&apos;s info and of New group. There&apos;s no cover: the picture is the group. With no picture it shows initials on the group&apos;s colour. Pass children for anything under the description, like a Join button.</p>
      </Usage>

      <Section title="With a picture, compact">
        <p><Code>compact</Code> drops the avatar from 76 to 56 for tighter places.</p>
        <Preview code={`<GroupBanner compact look={{ name: "Weekend in Vienna", description, tone: "sage", photo }} />`}><GroupBannerDemo compact photo /></Preview>
      </Section>

      <Section title="Role badges">
        <p>Who does what in a group: Admin for whoever made it or was made one, then each role they hold, each in its colour. Members have no badge. They sit on the right of a member&apos;s row.</p>
        <Preview code={ROLES} minHeight={360}><RoleBadgesDemo /></Preview>
      </Section>

      <Section title="Guidelines">
        <Guidance
          dos={[
            "Write the description as what the group is for, in a sentence.",
            "Keep role names short, one word if you can: Design, Engineering.",
          ]}
          donts={[
            "Add a cover image behind the banner.",
            "Badge everyone as Member. No badge means member.",
          ]}
        />
      </Section>

      <Section title="API reference">
        <ApiTable name="GroupBanner" props={[
          ["look", "{ name; description; tone; photo? }", "—", "What it shows. An empty name reads Group name."],
          ["compact", "boolean", "false", "A smaller avatar."],
          ["children", "ReactNode", "—", "Under the description."],
        ]} />
        <ApiTable name="RoleBadges" props={[
          ["group", "Chat", "—", "The group whose roles to read."],
          ["userId", "string", "—", "The person. Renders nothing when they hold no role."],
        ]} />
      </Section>
    </>
  );
}

/* ===========================================================================
   Profile
   =========================================================================== */

const PROFILE = `const [draft, setDraft] = useState<ProfileDraft>({
  fullName: "Sara Haddad", username: "sara_h", tone: "clay",
  bio: "Events at the venue. Ask me about Hall B.",
})
const patch = (p: Partial<ProfileDraft>) => setDraft((d) => ({ ...d, ...p }))

<AvatarPicker draft={draft} onChange={patch} />
<ProfileFields draft={draft} onChange={patch} withBio />`;

export function ProfilePage() {
  return (
    <>
      <Preview code={PROFILE} minHeight={520}><ProfileDemo /></Preview>

      <Source slug="profile" />
      <Usage slug="profile" code={`<AvatarPicker draft={draft} onChange={patch} />
<ProfileFields draft={draft} onChange={patch} userId={me} withBio />`}>
        <p>Two pieces over one draft, used in onboarding and in Settings › Profile. <Code>AvatarPicker</Code> is the big avatar: tap it for a photo, which is cropped to a square and shrunk to 256px; the swatches colour the initials when there&apos;s no photo. <Code>ProfileFields</Code> are the name, the username and, with <Code>withBio</Code>, a line about you. Both send patches; you hold the draft and save it.</p>
      </Usage>

      <Section title="Without the swatches or bio">
        <p>Onboarding asks for less: <Code>tones=&#123;false&#125;</Code> hides the colours and the bio stays off.</p>
        <Preview code={`<AvatarPicker draft={draft} onChange={patch} tones={false} />
<ProfileFields draft={draft} onChange={patch} />`} minHeight={420}><ProfileDemo bio={false} tones={false} /></Preview>
      </Section>

      <Section title="The username">
        <p>Typed in lower case as you go: spaces become underscores, anything else is dropped, 20 at most. If it&apos;s taken or too short the field says so under it. Pass <Code>userId</Code> so your own username doesn&apos;t count as taken. Names stop at 40, bios at 70.</p>
      </Section>

      <Section title="Guidelines">
        <Guidance
          dos={[
            "Show the initials the moment a name is typed.",
            "Say why a username won't do, under the field.",
          ]}
          donts={[
            "Make a photo required.",
            "Stop people typing a capital: just lower it.",
          ]}
        />
      </Section>

      <Section title="API reference">
        <ApiTable name="AvatarPicker" props={[
          ["draft", "ProfileDraft", "—", "{ fullName, username, tone, photo?, bio? }"],
          ["onChange", "(patch: Partial<ProfileDraft>) => void", "—", "A new photo or tone."],
          ["tones", "boolean", "true", "Shows the six colours."],
        ]} />
        <ApiTable name="ProfileFields" props={[
          ["draft", "ProfileDraft", "—", "The same draft."],
          ["onChange", "(patch: Partial<ProfileDraft>) => void", "—", "Each keystroke."],
          ["userId", "string", "—", "Yours, so your own username isn't taken."],
          ["withBio", "boolean", "false", "Adds the bio."],
          ["namePlaceholder", "string", `"How people see you"`, "The name field's hint."],
        ]} />
      </Section>
    </>
  );
}

/* ===========================================================================
   Invite
   =========================================================================== */

export function InvitePage() {
  return (
    <>
      <Preview code={`<InviteSheet onClose={close} onToast={toast} />`}><InviteDemo /></Preview>

      <Source slug="invite" />
      <Usage slug="invite" code={`<InviteSheet onClose={close} onToast={toast} />`}>
        <p>From New chat and Settings. Your code with your face in the middle, your link to copy or send through another app, and the people in your contacts who aren&apos;t on nod yet, each with Invite. It reads you from the store.</p>
      </Usage>

      <Section title="The code">
        <p><Code>QrPattern</Code> draws a code-like pattern from a seed, the same seed always the same pattern. It isn&apos;t a real QR code and won&apos;t scan: it stands in for one in the prototype.</p>
        <Preview code={`<QrPattern seed="nod.chat/alae" />`} minHeight={220}><QrDemo /></Preview>
      </Section>

      <Section title="Guidelines">
        <Guidance
          dos={[
            "Put the person's face in the middle of their code.",
            "Mark an invite as sent, so it isn't sent twice.",
          ]}
          donts={[
            "Ship QrPattern as a working code. Swap in a real encoder first.",
            "Message contacts without a tap from the person.",
          ]}
        />
      </Section>

      <Section title="API reference">
        <ApiTable name="InviteSheet" props={[
          ["onClose", "() => void", "—", "After it has animated out."],
          ["onToast", "(text: string) => void", "—", "Copied, sent."],
        ]} />
        <ApiTable name="QrPattern" props={[
          ["seed", "string", "—", "What the pattern is drawn from: a username, a link."],
        ]} />
      </Section>
    </>
  );
}

/* ===========================================================================
   Logo mark
   =========================================================================== */

export function LogoMarkPage() {
  return (
    <>
      <Preview code={`<Logo size={12} />
<Logo size={24} />
<Logo size={36} />
<Logo size={64} />`} minHeight={200}><LogoMarkDemo /></Preview>

      <Source slug="logo-mark">
        <p>Already in the app; nothing to install. For the mark&apos;s rules (clear space, colours, what not to do) see the Logo page under Brand.</p>
      </Source>
      <Usage slug="logo-mark" code={`<Logo size={36} />`}>
        <p>An inline SVG on a 48 grid, drawn in <Code>currentColor</Code>, so it takes the colour of the text around it. It&apos;s decorative (<Code>aria-hidden</Code>): put the name next to it, or a label on its button.</p>
      </Usage>

      <Section title="Where it shows">
        <p>As the face of a group with no picture, on its colour, and as the small badge on your avatar in the inbox.</p>
        <Preview code={`<span className={styles.spaceAvatar} style={{ background: TONES[tone] }}><Logo size={36} /></span>

<span className={styles.orgBadge}><Logo size={12} /></span>`} minHeight={200}><LogoInPlaceDemo /></Preview>
      </Section>

      <Section title="Guidelines">
        <Guidance
          dos={["Let it take the text colour.", "Use it at 12 and up; under that the dots run together."]}
          donts={["Recolour single dots.", "Use it as a loading spinner."]}
        />
      </Section>

      <Section title="API reference">
        <ApiTable name="Logo" props={[
          ["size", "number", "24", "Width and height, in pixels."],
          ["className", "string", "—", "For colour or placement."],
        ]} />
      </Section>
    </>
  );
}

/* ===========================================================================
   Channels
   =========================================================================== */

const CHANNEL_BAR = `<ChannelBar
  group={group}
  current={channelId}
  unread={{ "general--announcements": 2 }}
  onSwitch={setChannelId}
  onAdd={canManage ? () => openSheet(<ChannelSheet groupId={group.id} onClose={closeSheet} />) : undefined}
/>`;

export function ChannelsPage() {
  return (
    <>
      <Preview code={CHANNEL_BAR}><ChannelBarDemo /></Preview>

      <Source slug="channels" />
      <Usage slug="channels" code={`<ChannelBar group={group} current={id} unread={unread} onSwitch={setId} />`}>
        <p>Chips under a group&apos;s chat header, one per channel you can see. The open one is filled and always scrolled into view. A lock marks a channel only some roles see, a megaphone one only some can post in, and a dot one with unread messages. It swipes on touch and drags with a mouse. Pass <Code>onAdd</Code> to show the plus.</p>
      </Usage>

      <Section title="Making a channel">
        <p><Code>ChannelSheet</Code> names it (typed as a channel name: lower case, dashes), gives it a topic, and says who can see it and who can post. Pass <Code>channelId</Code> to edit one.</p>
        <Preview code={`<ChannelSheet groupId="general" onClose={close} onCreated={setChannelId} onToast={toast} />`}><ChannelSheetDemo /></Preview>
      </Section>

      <Section title="Guidelines">
        <Guidance
          dos={["Name channels for a topic: #design, #announcements.", "Make announcements read-only for most people."]}
          donts={["Make a channel for each person.", "Hide #general. It's the group's own chat."]}
        />
      </Section>

      <Section title="API reference">
        <ApiTable name="ChannelBar" props={[
          ["group", "Chat", "—", "The group."],
          ["current", "string", "—", "The open channel's id."],
          ["unread", "Record<string, number>", "—", "Unread counts by channel id."],
          ["onSwitch", "(channelId: string) => void", "—", "A chip was tapped."],
          ["onAdd", "() => void", "—", "Shows the plus."],
        ]} />
        <ApiTable name="ChannelSheet" props={[
          ["groupId", "string", "—", "The group, read live from the store."],
          ["channelId", "string", "—", "Edit this channel instead of making one."],
          ["onClose", "() => void", "—", "After it has animated out."],
          ["onCreated", "(id: string) => void", "—", "The new channel: open it."],
          ["onToast", "(text: string) => void", "—", "Short notes."],
        ]} />
      </Section>
    </>
  );
}

/* ===========================================================================
   Group settings
   =========================================================================== */

export function GroupSettingsPage() {
  return (
    <>
      <Preview code={`<GroupSettings groupId="general" leaving={leaving} onBack={close} onToast={toast} onLeft={closeAll} />`}><GroupSettingsDemo /></Preview>

      <Source slug="group-settings" />
      <Usage slug="group-settings" code={`<GroupSettings groupId={group.id} leaving={leaving} onBack={close} onToast={toast} onLeft={closeAll} />`}>
        <p>A full screen that pushes in over the chat, built from Settings rows. The overview shows the banner, notifications and the pages under it; each opens as its own page. What you can change depends on your roles. It reads and writes the group in the store, so in these docs nothing you change leaves the page.</p>
      </Usage>

      <Section title="Composition">
        <Tree lines={[
          "GroupSettings",
          "├── overview       banner, notifications, pages",
          "├── Channels       order, edit, add",
          "├── Roles          names, colours, permissions",
          "├── Members        RoleBadges, change roles, remove",
          "├── Invitations    pending, cancel",
          "└── Leave · Delete",
        ]} />
      </Section>

      <Section title="Guidelines">
        <Guidance
          dos={["Show only what this person may change.", "Ask before leaving or deleting, saying what happens."]}
          donts={["Put the group's look behind a role nobody has.", "Leave the group open after Leave: onLeft closes it."]}
        />
      </Section>

      <Section title="API reference">
        <ApiTable name="GroupSettings" props={[
          ["groupId", "string", "—", "The group, read live from the store."],
          ["leaving", "boolean", "—", "Plays the slide out."],
          ["onBack", "() => void", "—", "Back was tapped."],
          ["onToast", "(text: string) => void", "—", "Short notes."],
          ["onLeft", "() => void", "—", "You left or deleted it: close everything that showed it."],
        ]} />
      </Section>
    </>
  );
}

/* ===========================================================================
   Palette editor
   =========================================================================== */

export function PalettePage() {
  return (
    <>
      <Preview code={`const [value, setValue] = useState(() => swatchesOf(["#1F2A44", "#3B5BA9", "#E7D8C9", "#C8553D", "#F2B134"]))

<PaletteEditor value={value} onChange={setValue} />`} minHeight={320}><PaletteDemo /></Preview>

      <Source slug="palette" />
      <Usage slug="palette" code={`<PaletteEditor value={swatches} onChange={setSwatches} />`}>
        <p>Colours side by side, the way Coolors does it, stacked on a phone. Lock the ones you like and Generate (or Space) makes new ones for the rest. Each swatch can be retyped as hex, copied, or removed; add one between two and it takes the colour halfway. Two to eight. ⌘Z and ⇧⌘Z undo and redo. The keys never fire while you&apos;re typing.</p>
      </Usage>

      <Section title="Guidelines">
        <Guidance
          dos={["Show the hex on every swatch, ready to copy.", "Keep locked colours where they are when generating."]}
          donts={["Take Space from a field or a button.", "Let a palette drop under two colours."]}
        />
      </Section>

      <Section title="API reference">
        <ApiTable name="PaletteEditor" props={[
          ["value", "Swatch[]", "—", "{ id, hex, locked? }, in order."],
          ["onChange", "(next: Swatch[]) => void", "—", "Every change, undo included."],
        ]} />
      </Section>
    </>
  );
}

"use client";

import { useEffect, useState, type ReactNode } from "react";
import Avatar from "@/components/chat/Avatar";
import {
  ChannelBar, ChannelSheet, GroupBanner, GroupSettings, InvitationRow, InvitePeopleSheet, NewGroupSheet, RoleBadges, type Look,
} from "@/components/chat/Groups";
import { InviteSheet, QrPattern } from "@/components/chat/Invite";
import Logo from "@/components/chat/Logo";
import { MuteSheet } from "@/components/chat/Mute";
import NewChat from "@/components/chat/NewChat";
import PaletteEditor from "@/components/chat/PaletteEditor";
import { AvatarPicker, ProfileFields, type ProfileDraft } from "@/components/chat/Profile";
import { Group, Row, SubPage, Tile } from "@/components/chat/Settings";
import { Toggle, useChatUi } from "@/components/chat/ui";
import { IconBell, IconGlobe, IconLock, IconLogout, IconMoon } from "@/components/chat/Icons";
import styles from "@/components/chat/chat.module.css";
import account from "@/components/chat/account.module.css";
import { initials } from "@/lib/chat/avatar";
import { swatchesOf, type Swatch } from "@/lib/chat/palette";
import { useChat, userById } from "@/lib/chat/store";
import { ChatScreen, Sandbox } from "../Sandbox";
import c from "../components.module.css";
import b from "./browse.module.css";
import { useMounted } from "./browseInbox";

function Low({ label, onClick }: { label: string; onClick: () => void }) {
  return <button type="button" className={`${styles.pillBtn} ${styles.glass} ${b.lowBtn}`} onClick={onClick}>{label}</button>;
}

/** Opens what `render` returns on the screen's sheet layer. */
function Opener({ label, render, children }: { label: string; render: (ui: ReturnType<typeof useChatUi>) => ReactNode; children?: ReactNode }) {
  const ui = useChatUi();
  return <>{children}<Low label={label} onClick={() => ui.openSheet(render(ui))} /></>;
}

/** A quiet list behind the sheets, so they open over something. */
function Behind() {
  const { state, me } = useChat();
  const mounted = useMounted();
  if (!mounted) return null;
  const people = state.data.chats.filter((x) => x.kind === "dm" && x.memberIds.includes(me)).slice(0, 5);
  return (
    <div className={account.groupBody}>
      {people.map((x) => {
        const u = userById(x.memberIds.find((m) => m !== me) ?? me);
        return <Row key={x.id} icon={<Avatar glyph={initials(u.fullName)} tone={u.tone} photo={u.photo} size={36} shape="circle" />} title={u.fullName} sub={u.username ? `@${u.username}` : undefined} />;
      })}
    </div>
  );
}

/* ---------------------------------------------------------------------------
   Group banner and role badges
--------------------------------------------------------------------------- */

export function GroupBannerDemo({ compact, photo }: { compact?: boolean; photo?: boolean }) {
  const look: Look = photo
    ? { name: "Weekend in Vienna", description: "Coffee houses, the Naschmarkt and one very long museum day.", tone: "sage", photo: "https://images.unsplash.com/photo-1516550893923-42d28e5677af?w=240&h=240&fit=crop" }
    : { name: "NOD Team", description: "The people building NOD. Launch planning, design reviews and the occasional lunch vote.", tone: "ochre" };
  return <div className={b.phoneCard}><GroupBanner look={look} compact={compact} /></div>;
}

export function RoleBadgesDemo() {
  return <Sandbox><RoleList /></Sandbox>;
}
function RoleList() {
  const { state } = useChat();
  const mounted = useMounted();
  const group = state.data.chats.find((x) => x.id === "general");
  if (!mounted || !group) return <div className={b.loading} />;
  return (
    <div className={`${b.phoneCard} ${account.groupBody}`}>
      {group.memberIds.map((id) => {
        const u = userById(id);
        return (
          <Row key={id} icon={<Avatar glyph={initials(u.fullName)} tone={u.tone} photo={u.photo} size={36} shape="circle" />} title={u.fullName} sub={u.username ? `@${u.username}` : undefined} trailing={<RoleBadges group={group} userId={id} />} />
        );
      })}
    </div>
  );
}

/* ---------------------------------------------------------------------------
   Channels
--------------------------------------------------------------------------- */

function Channels() {
  const { state } = useChat();
  const ui = useChatUi();
  const [current, setCurrent] = useState("general");
  const group = state.data.chats.find((x) => x.id === "general");
  if (!group) return null;
  return (
    <>
      <ChannelBar
        group={group}
        current={current}
        unread={{ "general--announcements": 2 }}
        onSwitch={setCurrent}
        onAdd={() => ui.openSheet(<ChannelSheet groupId="general" onClose={ui.closeSheet} onCreated={setCurrent} onToast={ui.toast} />)}
      />
      <p className={b.cap} style={{ marginTop: 24 }}>Open: #{group.group?.channels.find((x) => x.id === current)?.name ?? current}</p>
    </>
  );
}
export function ChannelBarDemo() {
  return <Sandbox><ChatScreen height={560}><Channels /></ChatScreen></Sandbox>;
}
export function ChannelSheetDemo() {
  return (
    <Sandbox>
      <ChatScreen height={600}>
        <Opener label="New channel" render={(ui) => <ChannelSheet groupId="general" onClose={ui.closeSheet} onToast={ui.toast} />}><Channels /></Opener>
      </ChatScreen>
    </Sandbox>
  );
}

/* ---------------------------------------------------------------------------
   Making a group, its settings, invitations
--------------------------------------------------------------------------- */

export function NewGroupDemo({ operation }: { operation?: boolean }) {
  return (
    <Sandbox>
      <ChatScreen height={640}>
        <Opener
          label={operation ? "New Operation" : "New group"}
          render={(ui) => <NewGroupSheet startAs={operation ? "operation" : "group"} onClose={ui.closeSheet} onCreated={(chat) => ui.toast(`${chat.name} is ready`)} />}
        >
          <Behind />
        </Opener>
      </ChatScreen>
    </Sandbox>
  );
}

function Settings() {
  const ui = useChatUi();
  const [key, setKey] = useState(0);
  return <GroupSettings key={key} groupId="general" leaving={false} onBack={() => { ui.toast("Back to the chat"); setKey((k) => k + 1); }} onToast={ui.toast} onLeft={() => ui.toast("You left NOD Team")} />;
}
export function GroupSettingsDemo() {
  return <Sandbox><div className={c.screen} style={{ height: 640 }}><ChatScreen plain><SettingsInScreen /></ChatScreen></div></Sandbox>;
}
function SettingsInScreen() {
  const mounted = useMounted();
  return mounted ? <Settings /> : null;
}

function Invitation() {
  const { state } = useChat();
  const ui = useChatUi();
  const mounted = useMounted();
  const group = state.data.chats.find((x) => x.id === "vienna");
  if (!mounted || !group) return <div className={b.loading} />;
  const invited = group.group?.invites.length;
  return invited
    ? <InvitationRow group={group} onJoin={() => ui.toast(`You joined ${group.name}`)} />
    : <p className={b.cap}>You&apos;re in {group.name}. Reload the page to see the invitation again.</p>;
}
export function InvitationRowDemo() {
  return <Sandbox><ChatScreen height={280}><Invitation /></ChatScreen></Sandbox>;
}
export function InvitePeopleDemo() {
  return (
    <Sandbox>
      <ChatScreen height={600}>
        <Opener label="Invite people" render={(ui) => <InvitePeopleSheet groupId="general" onClose={ui.closeSheet} onToast={ui.toast} />}><Behind /></Opener>
      </ChatScreen>
    </Sandbox>
  );
}

/* ---------------------------------------------------------------------------
   New chat, Mute, Invite friends
--------------------------------------------------------------------------- */

function NewChatOpen({ onClose }: { onClose: () => void }) {
  const ui = useChatUi();
  const { state } = useChat();
  const invitations = state.data.chats.filter((x) => x.id === "vienna" && (x.group?.invites.length ?? 0) > 0);
  return (
    <NewChat
      onClose={onClose}
      onOpen={(chat) => { onClose(); ui.toast(`Opens ${chat.name}`); }}
      onInvite={() => ui.toast("Opens Invite friends")}
      onNewGroup={() => ui.toast("Opens New group")}
      onNewOperation={() => ui.toast("Opens New Operation")}
      onToast={ui.toast}
      invitations={invitations}
      onJoined={(g) => ui.toast(`You joined ${g.name}`)}
    />
  );
}
export function NewChatDemo() {
  return <Sandbox><ChatScreen height={640}><Opener label="New chat" render={(ui) => <NewChatOpen onClose={ui.closeSheet} />}><Behind /></Opener></ChatScreen></Sandbox>;
}

/*
 * MuteSheet saves its rule to localStorage itself. The demo uses a docs-only
 * identity and takes that key away again the moment the sheet has saved, so
 * nothing is left behind; what was chosen lives on in the demo's own state.
 */
const DOCS_ME = "docs-demo";
const DOCS_KEY = `nod.mutes.${DOCS_ME}`;
const forget = () => { try { localStorage.removeItem(DOCS_KEY); } catch { /* storage blocked */ } };

function MuteOpen({ channel }: { channel?: boolean }) {
  const ui = useChatUi();
  const [last, setLast] = useState<string | null>(null);
  useEffect(() => { forget(); return forget; }, []);
  return (
    <>
      <Behind />
      {last && <p className={b.cap} style={{ marginTop: 16 }}>{last}</p>}
      <Low
        label={channel ? "Mute #design" : "Mute NOD Team"}
        onClick={() => ui.openSheet(
          <MuteSheet
            me={DOCS_ME}
            chatId={channel ? "general--design" : "general"}
            name={channel ? "#design" : "NOD Team"}
            group={channel ? { id: "general", name: "NOD Team" } : undefined}
            onClose={ui.closeSheet}
            onToast={(t) => { forget(); setLast(t); ui.toast(t); }}
          />,
        )}
      />
    </>
  );
}
export function MuteDemo({ channel }: { channel?: boolean }) {
  return <Sandbox><ChatScreen height={600}><MuteOpen channel={channel} /></ChatScreen></Sandbox>;
}

export function InviteDemo() {
  return <Sandbox><ChatScreen height={640}><Opener label="Invite friends" render={(ui) => <InviteSheet onClose={ui.closeSheet} onToast={ui.toast} />}><Behind /></Opener></ChatScreen></Sandbox>;
}

export function QrDemo() {
  return (
    <div className={b.row}>
      {["nod.chat/alae", "nod.chat/charles", "nodteam"].map((seed) => (
        <div key={seed} className={b.col}>
          <div style={{ width: 120, color: "var(--ink)" }}><QrPattern seed={seed} /></div>
          <span className={b.cap}>{seed}</span>
        </div>
      ))}
    </div>
  );
}

/* ---------------------------------------------------------------------------
   Profile
--------------------------------------------------------------------------- */

export function ProfileDemo({ bio = true, tones = true }: { bio?: boolean; tones?: boolean }) {
  const [draft, setDraft] = useState<ProfileDraft>({ fullName: "Sara Haddad", username: "sara_h", tone: "clay", bio: "Events at the venue. Ask me about Hall B." });
  const patch = (p: Partial<ProfileDraft>) => setDraft((d) => ({ ...d, ...p }));
  return (
    <div className={`${b.phoneCard} ${b.pad} ${account.settings}`} style={{ position: "relative" }}>
      <AvatarPicker draft={draft} onChange={patch} tones={tones} />
      <ProfileFields draft={draft} onChange={patch} withBio={bio} />
    </div>
  );
}

/* ---------------------------------------------------------------------------
   Settings rows
--------------------------------------------------------------------------- */

export function SettingsRowsDemo() {
  const ui = () => {};
  const [notify, setNotify] = useState(true);
  return (
    <div className={`${b.phoneCard} ${account.settings}`} style={{ position: "relative" }}>
      <div className={b.pad}>
        <Group label="Notifications" note="Calls still ring when messages are muted.">
          <Row icon={<Tile tone="accent"><IconBell size={18} /></Tile>} title="Messages" trailing={<Toggle on={notify} onChange={setNotify} label="Messages" />} />
          <Row icon={<Tile tone="accent"><IconMoon size={18} /></Tile>} title="Appearance" value="System" onClick={ui} />
          <Row icon={<Tile tone="accent"><IconGlobe size={18} /></Tile>} title="Language" sub="Arabic and English" value="English" onClick={ui} />
        </Group>
        <Group>
          <Row icon={<Tile tone="danger"><IconLogout size={18} /></Tile>} title="Log out of all identities" danger onClick={ui} />
        </Group>
      </div>
    </div>
  );
}

function SubPageInScreen() {
  const [shown, setShown] = useState(true);
  const [readReceipts, setReadReceipts] = useState(true);
  if (!shown) return <Low label="Open Privacy" onClick={() => setShown(true)} />;
  return (
    <SubPage title="Privacy" onBack={() => setShown(false)}>
      <Group label="Who can see" note="Turn read receipts off and you won't see other people's either.">
        <Row icon={<Tile tone="accent"><IconLock size={18} /></Tile>} title="Read receipts" trailing={<Toggle on={readReceipts} onChange={setReadReceipts} label="Read receipts" />} />
        <Row icon={<Tile tone="accent"><IconGlobe size={18} /></Tile>} title="Last seen" value="My contacts" onClick={() => {}} />
      </Group>
    </SubPage>
  );
}
export function SubPageDemo() {
  return <div className={c.screen} style={{ height: 420 }}><SubPageInScreen /></div>;
}

/* ---------------------------------------------------------------------------
   Logo mark and palette editor
--------------------------------------------------------------------------- */

export function LogoMarkDemo() {
  return (
    <div className={b.row} style={{ alignItems: "flex-end" }}>
      {[12, 24, 36, 64].map((size) => (
        <div key={size} className={b.col}>
          <span style={{ color: "var(--ink)" }}><Logo size={size} /></span>
          <span className={b.cap}>{size}</span>
        </div>
      ))}
    </div>
  );
}

export function LogoInPlaceDemo() {
  return (
    <div className={b.row}>
      <div className={b.col}>
        <span className={styles.spaceAvatar} style={{ background: "var(--tone-ochre, #b4862e)" }}><Logo size={36} /></span>
        <span className={b.cap}>A group with no picture</span>
      </div>
      <div className={b.col}>
        <span className={`${styles.profileAvatar}`} style={{ position: "relative" }}>
          <Avatar glyph="SH" tone="clay" size={40} shape="circle" />
          <span className={styles.orgBadge}><Logo size={12} /></span>
        </span>
        <span className={b.cap}>On your avatar</span>
      </div>
    </div>
  );
}

export function PaletteDemo() {
  const [value, setValue] = useState<Swatch[]>(() => swatchesOf(["#1F2A44", "#3B5BA9", "#E7D8C9", "#C8553D", "#F2B134"]));
  return <div className={b.wide}><PaletteEditor value={value} onChange={setValue} /></div>;
}

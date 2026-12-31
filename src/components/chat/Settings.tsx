"use client";

import { useMemo, useState } from "react";
import { useSay } from "@/lib/chat/words";
import { useBlocked } from "@/lib/chat/safety";
import { chatIdentity, initials } from "@/lib/chat/avatar";
import {
  accountIds, LANGUAGES, readThemePref, removeAccount, requestTheme, resetDemoData, usePrefs, type ThemePref,
} from "@/lib/chat/account";
import { Emoji } from "@/lib/chat/emoji";
import { clearMedia } from "@/lib/chat/media";
import { currencyFlag, currencyName, MAIN_CURRENCIES } from "@/lib/chat/money";
import { describe, ruleFor, useMutes } from "@/lib/chat/mutes";
import { formatPhone, updatePerson } from "@/lib/chat/people";
import { useChat, userById } from "@/lib/chat/store";
import type { AvatarTone } from "@/lib/chat/types";
import Avatar from "./Avatar";
import {
  IconBack, IconBell, IconBellOff, IconCamera, IconCheck, IconChevron, IconChevronDown, IconContacts, IconGlobe, IconHelp, IconImage,
  IconInfo, IconKeyboard, IconLocation, IconLock, IconLogout, IconMic, IconPalette, IconPlus, IconShare, IconShield, IconStorage,
  IconWallet,
} from "./Icons";
import Logo from "./Logo";
import { AvatarPicker, ProfileFields, profileReady, type ProfileDraft } from "./Profile";
import { BlockedPage, DeleteAccountPage, LegalPage, type LegalId } from "./Safety";
import StatusBar from "./StatusBar";
import { getPermission, PermissionAlert, Segmented, setPermission, Sheet, Toggle, useNow, type PermissionKind } from "./ui";
import styles from "./chat.module.css";
import s from "./account.module.css";

/**
 * Settings: who you are, which identities are signed in on this device, and
 * how NOD behaves for you. Opened from your avatar on the home screen. Each
 * group pushes in as its own page, the way a chat does.
 */

type Page = "profile" | "notifications" | "privacy" | "chats" | "language" | "currency" | "storage" | "about" | "blocked" | "deleteAccount" | LegalId;

/**
 * A settings row's icon. Neutral, the way WhatsApp's settings are: a plain line icon in the text
 * colour, no coloured square, so the rows read as one calm list. Only a row that removes or ends
 * something (Log out) keeps the warning red. `tone` is kept so callers don't change; only "danger" shows.
 */
export function Tile({ tone, children }: { tone: AvatarTone | "accent" | "danger"; children: React.ReactNode }) {
  return <span className={`${s.tile} ${tone === "danger" ? s.tileDanger : ""}`}>{children}</span>;
}

export function Row({ icon, title, sub, value, onClick, trailing, danger }: {
  icon?: React.ReactNode; title: string; sub?: string; value?: string; onClick?: () => void; trailing?: React.ReactNode; danger?: boolean;
}) {
  const say = useSay();
  const inner = (
    <>
      {icon}
      <span className={s.rowText}>
        <b className={danger ? s.danger : undefined}>{say(title)}</b>
        {sub && <small>{say(sub)}</small>}
      </span>
      {value && <span className={s.rowValue}>{say(value)}</span>}
      {trailing ?? (onClick ? <IconChevron size={14} /> : null)}
    </>
  );
  return onClick
    ? <button className={s.row} onClick={onClick}>{inner}</button>
    : <div className={s.row}>{inner}</div>;
}

export function Group({ label, note, children }: { label?: string; note?: string; children: React.ReactNode }) {
  const say = useSay();
  return (
    <section className={s.group}>
      {label && <p className={s.groupLabel}>{say(label)}</p>}
      <div className={s.groupBody}>{children}</div>
      {note && <p className={s.groupNote}>{say(note)}</p>}
    </section>
  );
}

/** A page that slides in over Settings, with Back and an optional action. */
export function SubPage({ title, onBack, action, children, leaving }: { title: string; onBack: () => void; action?: React.ReactNode; children: React.ReactNode; leaving?: boolean }) {
  const say = useSay();
  return (
    <div className={`${styles.screen} ${styles.chatScreen} ${s.settings} ${s.subPage} ${leaving ? styles.leaving : ""}`}>
      <StatusBar />
      <header className={s.bar}>
        <button className={`${styles.iconBtn} ${styles.glass}`} onClick={onBack} aria-label="Back"><IconBack /></button>
        <h2>{say(title)}</h2>
        <span className={s.barAction}>{action}</span>
      </header>
      <div className={s.scroll}>{children}</div>
    </div>
  );
}

/** The identities on this phone, overlapping, so "all" has faces. */
function Stack({ ids, size }: { ids: string[]; size: number }) {
  return (
    <span className={s.stack} style={{ ["--av" as string]: `${size}px` }} aria-hidden="true">
      {ids.slice(0, 3).map((id) => {
        const u = userById(id);
        return <span key={id}><Avatar glyph={initials(u.fullName)} tone={u.tone} photo={u.photo} size={size} shape="circle" /></span>;
      })}
    </span>
  );
}

export default function Settings({ leaving, onBack, onAddIdentity, onInvite, onToast }: {
  leaving: boolean;
  onBack: () => void;
  onAddIdentity: () => void;
  onInvite: () => void;
  onToast: (text: string) => void;
}) {
  const { me, setMe } = useChat();
  const user = userById(me);
  const [page, setPage] = useState<{ id: Page; leaving: boolean } | null>(null);
  // A page opened from another one (Privacy › Blocked people) slides over it, and Back returns there.
  const [deeper, setDeeper] = useState<{ id: Page; leaving: boolean } | null>(null);
  const openDeeper = (id: Page) => setDeeper({ id, leaving: false });
  const closeDeeper = () => {
    setDeeper((p) => (p ? { ...p, leaving: true } : p));
    setTimeout(() => setDeeper((p) => (p?.leaving ? null : p)), 220);
  };
  const [sheet, setSheet] = useState<"logout" | "logoutAll" | "help" | null>(null);
  const [prefs] = usePrefs(me);
  const accounts = accountIds();
  const open = (id: Page) => setPage({ id, leaving: false });
  const close = () => {
    setPage((p) => (p ? { ...p, leaving: true } : p));
    setTimeout(() => setPage((p) => (p?.leaving ? null : p)), 220);
  };
  const theme = readThemePref();
  const say = useSay();

  const switchTo = (id: string) => {
    setMe(id);
    onToast(`Signed in as ${userById(id).name}`);
    onBack();
  };
  const logOut = () => {
    const name = user.username ? `@${user.username}` : user.name;
    removeAccount(me);
    const next = accountIds()[0];
    try { sessionStorage.removeItem("nod.chat.me"); } catch { /* private mode */ }
    if (next) { setMe(next); onToast(`Logged out of ${name}`); onBack(); }
    // With no identity left on the device, the app goes back to its welcome.
  };
  /** Every identity off this phone at once: the app goes back to its welcome. */
  const logOutAll = () => {
    accounts.forEach(removeAccount);
    try { sessionStorage.removeItem("nod.chat.me"); } catch { /* private mode */ }
  };
  const names = accounts.map((id) => userById(id).name);
  const listed = names.length > 1 ? `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}` : names[0];

  return (
    <div className={`${styles.screen} ${styles.chatScreen} ${s.settings} ${leaving ? styles.leaving : ""}`} role="dialog" aria-label="Settings">
      <StatusBar />
      <header className={s.bar}>
        <button className={`${styles.iconBtn} ${styles.glass}`} onClick={onBack} aria-label="Back to chats"><IconBack /></button>
        <h2>{say("Settings")}</h2>
        <span className={s.barAction} />
      </header>

      <div className={s.scroll}>
        {/* One button for the whole card (like iOS's Apple Account row), named so VoiceOver says
            "Edit profile" first instead of reading the Edit pill as loose text (E2E 2.2.6). */}
        <button className={s.profileCard} onClick={() => open("profile")} aria-label={`Edit profile, ${user.fullName}${user.username ? `, @${user.username}` : ""}`}>
          <Avatar glyph={initials(user.fullName)} tone={user.tone} photo={user.photo} size={64} shape="circle" />
          <span className={s.rowText}>
            <b className={s.profileName}>{user.fullName}</b>
            <small>{[user.username && `@${user.username}`, user.fullName !== formatPhone(user.phone) && formatPhone(user.phone)].filter(Boolean).join(" · ") || "No username yet"}</small>
            {user.bio && <small className={s.bio}>{user.bio}</small>}
            {user.phone && user.fullName === formatPhone(user.phone) && <small className={s.bio}>Add a photo, a name and a username</small>}
          </span>
          <span className={s.editPill} aria-hidden="true">Edit</span>
        </button>

        <Group label="Identities on this device" note="Each identity has its own chats, Mind and settings. Switch any time.">
          {accounts.map((id) => {
            const u = userById(id);
            const on = id === me;
            return (
              <Row
                key={id}
                icon={<Avatar glyph={initials(u.fullName)} tone={u.tone} photo={u.photo} size={32} shape="circle" />}
                title={u.fullName}
                sub={u.username ? `@${u.username}` : formatPhone(u.phone)}
                onClick={on ? undefined : () => switchTo(id)}
                trailing={on ? <span className={s.check}><IconCheck size={12} /></span> : <span className={s.switch}>Switch</span>}
              />
            );
          })}
          <Row icon={<span className={s.addTile}><IconPlus size={16} /></span>} title="Add an identity" sub="Sign in with another number" onClick={onAddIdentity} />
        </Group>

        <Group>
          <Row icon={<Tile tone="accent"><IconShare size={16} /></Tile>} title="Invite friends" sub="Share a link to nod" onClick={onInvite} />
        </Group>

        <Group label="Preferences">
          <Row icon={<Tile tone="clay"><IconBell size={16} /></Tile>} title="Notifications" value={getPermission("notifications") === "granted" ? "On" : "Off"} onClick={() => open("notifications")} />
          <Row icon={<Tile tone="denim"><IconShield size={16} /></Tile>} title="Privacy & security" onClick={() => open("privacy")} />
          <Row icon={<Tile tone="plum"><IconPalette size={16} /></Tile>} title="Chats & appearance" value={theme === "system" ? "Automatic" : theme === "dark" ? "Dark" : "Light"} onClick={() => open("chats")} />
          <Row icon={<Tile tone="sage"><IconGlobe size={16} /></Tile>} title="Language" value={LANGUAGES.find((l) => l.id === prefs.language)?.native ?? "English"} onClick={() => open("language")} />
          <Row icon={<Tile tone="accent"><IconWallet size={16} /></Tile>} title="Currency" value={prefs.currency} onClick={() => open("currency")} />
          <Row icon={<Tile tone="ochre"><IconStorage size={16} /></Tile>} title="Data & storage" onClick={() => open("storage")} />
        </Group>

        <Group label="Help">
          <Row icon={<Tile tone="graphite"><IconHelp size={16} /></Tile>} title="Help & feedback" onClick={() => setSheet("help")} />
          <Row icon={<Tile tone="graphite"><IconInfo size={16} /></Tile>} title="About nod" onClick={() => open("about")} />
        </Group>

        {/* Log out only leaves this identity (you switch to the next one), so it stays plain. Logging out of
            every identity is the one that ends everything on this phone: it alone is red, and shows whose. */}
        <Group>
          <Row icon={<Tile tone="graphite"><IconLogout size={16} /></Tile>} title="Log out" sub={user.username ? `@${user.username}` : user.fullName} onClick={() => setSheet("logout")} trailing={<span />} />
          {accounts.length > 1 && (
            <Row
              icon={<Tile tone="danger"><IconLogout size={16} /></Tile>}
              title="Log out of all identities"
              sub={`${accounts.length} on this device`}
              danger
              onClick={() => setSheet("logoutAll")}
              trailing={<Stack ids={accounts} size={24} />}
            />
          )}
        </Group>
        <p className={s.version}>nod · Interactive prototype · 0.1.0</p>
      </div>

      {page?.id === "profile" && <ProfilePage leaving={page.leaving} onBack={close} onSaved={() => { close(); onToast("Profile updated"); }} />}
      {page?.id === "notifications" && <NotificationsPage leaving={page.leaving} onBack={close} />}
      {page?.id === "privacy" && <PrivacyPage leaving={page.leaving} onBack={close} onToast={onToast} onOpen={openDeeper} />}
      {page?.id === "chats" && <ChatsPage leaving={page.leaving} onBack={close} />}
      {page?.id === "language" && <LanguagePage leaving={page.leaving} onBack={close} />}
      {page?.id === "currency" && <CurrencyPage leaving={page.leaving} onBack={close} />}
      {page?.id === "storage" && <StoragePage leaving={page.leaving} onBack={close} onToast={onToast} />}
      {page?.id === "about" && <AboutPage leaving={page.leaving} onBack={close} onOpen={openDeeper} />}
      {deeper?.id === "blocked" && <BlockedPage leaving={deeper.leaving} onBack={closeDeeper} onToast={onToast} />}
      {deeper?.id === "deleteAccount" && <DeleteAccountPage leaving={deeper.leaving} onBack={closeDeeper} onToast={(t) => { onToast(t); onBack(); }} />}
      {(deeper?.id === "terms" || deeper?.id === "privacy" || deeper?.id === "licences") && <LegalPage id={deeper.id} leaving={deeper.leaving} onBack={closeDeeper} />}

      {sheet === "logout" && (
        <Sheet title="Log out" onClose={() => setSheet(null)}>
          {(closeSheet) => (
            <div className={s.logout}>
              <Avatar glyph={initials(user.fullName)} tone={user.tone} photo={user.photo} size={56} shape="circle" />
              <b>Log out of {user.username ? `@${user.username}` : user.fullName}?</b>
              <p>
                Your chats and Mind stay in nod. Log back in with {formatPhone(user.phone) || "your number"}
                {accounts.length > 1 ? `, and you’ll switch to ${userById(accounts.find((x) => x !== me)!).name} now.` : "."}
              </p>
              <button className={`${styles.primaryWide} ${s.dangerBtn}`} onClick={() => closeSheet(logOut)}>Log out</button>
            </div>
          )}
        </Sheet>
      )}
      {sheet === "logoutAll" && (
        <Sheet title="Log out of all" onClose={() => setSheet(null)}>
          {(closeSheet) => (
            <div className={s.logout}>
              <Stack ids={accounts} size={48} />
              <b>Log out of all {accounts.length} identities?</b>
              <p>{listed} will be logged out on this device. Their chats and Mind stay in nod; log back in with each number.</p>
              <button className={`${styles.primaryWide} ${s.dangerBtn}`} onClick={() => closeSheet(logOutAll)}>Log out of all</button>
            </div>
          )}
        </Sheet>
      )}
      {sheet === "help" && <HelpSheet onClose={() => setSheet(null)} onSent={() => onToast("Sent to the nod team")} />}
    </div>
  );
}

/* ===========================================================================
   Pages
   =========================================================================== */

function ProfilePage({ leaving, onBack, onSaved }: { leaving: boolean; onBack: () => void; onSaved: () => void }) {
  const { me } = useChat();
  const user = userById(me);
  // Known only by the number so far: the name field starts empty rather than holding it.
  const unnamed = !!user.phone && user.fullName === formatPhone(user.phone);
  const [initial] = useState<ProfileDraft>(() => ({ fullName: unnamed ? "" : user.fullName, username: user.username ?? "", tone: user.tone, photo: user.photo, bio: user.bio ?? "" }));
  const [draft, setDraft] = useState<ProfileDraft>(initial);
  const changed = (Object.keys(initial) as (keyof ProfileDraft)[]).some((k) => (draft[k] ?? "") !== (initial[k] ?? ""));
  const ready = profileReady(draft, me) && changed;
  const save = () => {
    if (!ready) return;
    updatePerson(me, { fullName: draft.fullName, username: draft.username, tone: draft.tone, photo: draft.photo, bio: draft.bio?.trim() || undefined });
    onSaved();
  };
  return (
    <SubPage
      title="Edit profile"
      onBack={onBack}
      leaving={leaving}
      action={<button className={s.barSave} disabled={!ready} onClick={save}>Save</button>}
    >
      <AvatarPicker draft={draft} onChange={(p) => setDraft((d) => ({ ...d, ...p }))} />
      <ProfileFields draft={draft} userId={me} withBio onChange={(p) => setDraft((d) => ({ ...d, ...p }))} />
      {/* Shown like the fields above but switched off: flat, dimmed, a lock, nothing to tap or type. */}
      <section className={s.group}>
        <p className={s.groupLabel}>Your ID</p>
        <div className={`${s.field} ${s.fieldLocked}`} aria-disabled="true">
          <span>Phone number</span>
          <span className={s.lockedValue}>
            <input value={formatPhone(user.phone) || "No number"} disabled readOnly tabIndex={-1} aria-label="Your nod ID, can't be changed" />
            <IconLock size={15} />
          </span>
        </div>
        <p className={s.groupNote}>Your phone number is your nod ID. People with it in their contacts can find you. It can’t be changed in the demo.</p>
      </section>
    </SubPage>
  );
}

function NotificationsPage({ leaving, onBack }: { leaving: boolean; onBack: () => void }) {
  const { me, state } = useChat();
  const [prefs, set] = usePrefs(me);
  const [perm, setPerm] = useState(getPermission("notifications"));
  const [asking, setAsking] = useState(false);
  // The same rules the inbox and chats use (lib/chat/mutes), so a mute set anywhere shows here.
  const { rules, set: setRule } = useMutes(me);
  const now = useNow(60_000);
  const muted = Object.keys(rules).filter((id) => ruleFor(rules, id, now));
  const on = perm === "granted";
  const unmute = (id: string) => setRule(id, null);
  const flip = (v: boolean) => {
    if (v && perm === "prompt") { setAsking(true); return; }
    setPermission("notifications", v ? "granted" : "denied");
    setPerm(v ? "granted" : "denied");
  };
  return (
    <SubPage title="Notifications" onBack={onBack} leaving={leaving}>
      <Group note={on ? "Banners show even when nod is in the background." : "No banners. Reminders, plan stops and tasks still show in the chat and on the Dashboard."}>
        <Row icon={<Tile tone="clay"><IconBell size={16} /></Tile>} title="Allow notifications" trailing={<Toggle on={on} onChange={flip} label="Allow notifications" />} />
      </Group>
      <div className={on ? undefined : s.dimmed}>
        <Group label="Show a banner for">
          <Row title="Reminders" sub="When a reminder for you comes due" trailing={<Toggle on={prefs.notifyReminders} onChange={(v) => set({ notifyReminders: v })} label="Reminders" />} />
          <Row title="Plan stops" sub="10 minutes before a stop you’re part of" trailing={<Toggle on={prefs.notifyPlans} onChange={(v) => set({ notifyPlans: v })} label="Plan stops" />} />
          <Row title="Tasks due" sub="When a task on a board is due for you" trailing={<Toggle on={prefs.notifyTasks} onChange={(v) => set({ notifyTasks: v })} label="Tasks due" />} />
        </Group>
        <Group note={prefs.previews ? "Banners say what it’s about, e.g. “Send the investor preview”." : "Banners only say something’s due, and where."}>
          <Row title="Show previews" trailing={<Toggle on={prefs.previews} onChange={(v) => set({ previews: v })} label="Show previews" />} />
        </Group>
      </div>
      <Group label="Muted chats" note={muted.length ? "Muted chats never show a banner or count towards Unread." : "Swipe a chat left in your inbox to mute it."}>
        {muted.length === 0 ? <Row title="Nothing muted" trailing={<span />} /> : muted.map((id) => {
          const chat = state.data.chats.find((c) => c.id === id);
          if (!chat) return null;
          const idn = chatIdentity(chat, me, userById);
          return (
            <Row
              key={id}
              icon={<Avatar glyph={idn.glyph} tone={idn.tone} photo={idn.photo} size={32} shape="circle" />}
              title={idn.label}
              sub={describe(ruleFor(rules, id, now), now)}
              trailing={<button className={s.pill} onClick={() => unmute(id)}><IconBellOff size={13} /> Unmute</button>}
            />
          );
        })}
      </Group>
      {asking && <PermissionAlert kind="notifications" onResolve={(g) => { setPermission("notifications", g ? "granted" : "denied"); setPerm(g ? "granted" : "denied"); setAsking(false); }} />}
    </SubPage>
  );
}

const PERMS: { kind: PermissionKind; label: string; icon: React.ReactNode; tone: AvatarTone }[] = [
  { kind: "notifications", label: "Notifications", icon: <IconBell size={16} />, tone: "clay" },
  { kind: "contacts", label: "Contacts", icon: <IconContacts size={16} />, tone: "sage" },
  { kind: "photos", label: "Photos", icon: <IconImage size={16} />, tone: "ochre" },
  { kind: "camera", label: "Camera", icon: <IconCamera size={16} />, tone: "graphite" },
  { kind: "microphone", label: "Microphone", icon: <IconMic size={16} />, tone: "plum" },
  { kind: "location", label: "Location", icon: <IconLocation size={16} />, tone: "denim" },
];

function PrivacyPage({ leaving, onBack, onToast, onOpen }: { leaving: boolean; onBack: () => void; onToast: (t: string) => void; onOpen: (id: Page) => void }) {
  const { me } = useChat();
  const blocked = Object.keys(useBlocked(me)).length;
  const [prefs, set] = usePrefs(me);
  const [, bump] = useState(0);
  // The phone only asks once: after that, a permission changes in its Settings app, which this stands in for.
  const [system, setSystem] = useState<(typeof PERMS)[number] | null>(null);
  return (
    <SubPage title="Privacy & security" onBack={onBack} leaving={leaving}>
      <Group label="Online status" note={prefs.lastSeen === "everyone" ? "People you chat with see a green dot when you’re here." : "Nobody sees when you’re online, even in a chat you have open."}>
        <div className={s.segRow}><Segmented value={prefs.lastSeen} options={[{ id: "everyone", label: "Everyone" }, { id: "nobody", label: "Nobody" }]} onChange={(v) => set({ lastSeen: v })} /></div>
      </Group>
      <Group note="Turned off, people see “Delivered” instead of “Read” on what they send you.">
        <Row title="Read receipts" trailing={<Toggle on={prefs.readReceipts} onChange={(v) => set({ readReceipts: v })} label="Read receipts" />} />
        <Row title="Typing indicator" sub="Let people see when you’re writing" trailing={<Toggle on={prefs.typing} onChange={(v) => set({ typing: v })} label="Typing indicator" />} />
      </Group>
      <Group label="Who can invite me to groups" note={prefs.spaceInvites === "everyone" ? "Anyone can invite you to a group. You choose whether to join." : "Nobody can invite you to a group. You can still join with an invite link."}>
        <div className={s.segRow}><Segmented value={prefs.spaceInvites} options={[{ id: "everyone", label: "Everyone" }, { id: "nobody", label: "Nobody" }]} onChange={(v) => set({ spaceInvites: v })} /></div>
      </Group>
      <Group>
        <Row title="Blocked people" value={blocked ? String(blocked) : "Nobody"} onClick={() => onOpen("blocked")} />
      </Group>
      <Group label="App permissions" note="What you allowed when nod asked. Your phone lets nod ask only once, so you change these in your phone’s Settings.">
        {PERMS.map((p) => {
          const st = getPermission(p.kind);
          return (
            <Row
              key={p.kind}
              icon={<Tile tone={p.tone}>{p.icon}</Tile>}
              title={p.label}
              sub={st === "granted" ? "Allowed" : st === "denied" ? "Not allowed" : "Not asked yet"}
              trailing={st === "prompt" ? <span /> : <button className={s.pill} onClick={() => setSystem(p)}>Settings</button>}
            />
          );
        })}
      </Group>
      <Group>
        <Row title="Privacy policy" onClick={() => onOpen("privacy")} />
        <Row title="Delete account" danger onClick={() => onOpen("deleteAccount")} />
      </Group>
      {system && (
        <Sheet title="Settings" onClose={() => setSystem(null)}>
          <Group label="nod" note="On a phone this is the Settings app. Back in nod, the change is already there.">
            <Row
              icon={<Tile tone={system.tone}>{system.icon}</Tile>}
              title={system.label}
              trailing={(
                <Toggle
                  on={getPermission(system.kind) === "granted"}
                  onChange={(v) => { setPermission(system.kind, v ? "granted" : "denied"); bump((n) => n + 1); onToast(`${system.label} ${v ? "allowed" : "turned off"} in Settings`); }}
                  label={`Allow ${system.label.toLowerCase()}`}
                />
              )}
            />
          </Group>
        </Sheet>
      )}
    </SubPage>
  );
}

function ChatsPage({ leaving, onBack }: { leaving: boolean; onBack: () => void }) {
  const { me } = useChat();
  const [prefs, set] = usePrefs(me);
  const [theme, setTheme] = useState<ThemePref>(readThemePref);
  const pick = (t: ThemePref) => { setTheme(t); requestTheme(t); };
  const say = useSay();
  return (
    <SubPage title="Chats & appearance" onBack={onBack} leaving={leaving}>
      <Group label="Appearance">
        <div className={s.themes} role="radiogroup" aria-label="Appearance">
          {([["light", "Light"], ["dark", "Dark"], ["system", "Automatic"]] as const).map(([id, label]) => (
            <button key={id} role="radio" aria-checked={theme === id} className={`${s.themeCard} ${theme === id ? s.themeOn : ""}`} onClick={() => pick(id)}>
              <span className={`${s.themePreview} ${s[`theme_${id}`]}`} aria-hidden="true"><i /><i /><i /></span>
              <b>{say(label)}</b>
            </button>
          ))}
        </div>
      </Group>
      <Group note={prefs.enterToSend ? "Return sends; Shift+Return starts a new line. On a phone keyboard Return is always a new line." : "Return starts a new line; send with the arrow, or ⌘/Ctrl+Return."}>
        <Row icon={<Tile tone="graphite"><IconKeyboard size={16} /></Tile>} title="Return sends" trailing={<Toggle on={prefs.enterToSend} onChange={(v) => set({ enterToSend: v })} label="Return sends" />} />
      </Group>
    </SubPage>
  );
}

function LanguagePage({ leaving, onBack }: { leaving: boolean; onBack: () => void }) {
  const { me } = useChat();
  const [prefs, set] = usePrefs(me);
  return (
    <SubPage title="Language" onBack={onBack} leaving={leaving}>
      <Group note="Arabic turns the whole app around to read from the right, with its main screens in Arabic. The other languages show in English until they’re translated.">
        {LANGUAGES.map((l) => (
          <Row
            key={l.id}
            title={l.native}
            sub={l.native !== l.name ? l.name : undefined}
            onClick={() => set({ language: l.id })}
            trailing={prefs.language === l.id ? <span className={s.check}><IconCheck size={12} /></span> : <span />}
          />
        ))}
      </Group>
    </SubPage>
  );
}

function CurrencyPage({ leaving, onBack }: { leaving: boolean; onBack: () => void }) {
  const { me } = useChat();
  const [prefs, set] = usePrefs(me);
  return (
    <SubPage title="Currency" onBack={onBack} leaving={leaving}>
      <Group note="What Pay, Request and the Dashboard start with. Every amount keeps its own currency, and different currencies are never added together.">
        {MAIN_CURRENCIES.map((c) => (
          <Row
            key={c}
            icon={<span className={s.flag}><Emoji char={currencyFlag(c)} /></span>}
            title={currencyName(c)}
            sub={c}
            onClick={() => set({ currency: c })}
            trailing={prefs.currency === c ? <span className={s.check}><IconCheck size={12} /></span> : <span />}
          />
        ))}
      </Group>
    </SubPage>
  );
}

const kb = (n: number) => (n < 1024 ? `${n} B` : n < 1024 * 1024 ? `${(n / 1024).toFixed(n < 10 * 1024 ? 1 : 0)} KB` : `${(n / 1024 / 1024).toFixed(1)} MB`);

function StoragePage({ leaving, onBack, onToast }: { leaving: boolean; onBack: () => void; onToast: (t: string) => void }) {
  const { state } = useChat();
  const [confirm, setConfirm] = useState<"media" | "reset" | null>(null);
  const sizes = useMemo(() => {
    const out = { chats: 0, mind: 0, you: 0 };
    try {
      for (const k of Object.keys(localStorage)) {
        const n = (localStorage.getItem(k) ?? "").length * 2;
        if (k.startsWith("nod.chat")) out.chats += n;
        else if (k.startsWith("nod.mind")) out.mind += n;
        else if (/^nod\.(people|accounts|settings|perm|theme)/.test(k)) out.you += n;
      }
    } catch { /* storage blocked */ }
    return out;
  }, []);
  const files = useMemo(() => Object.values(state.data.messages).flat().flatMap((m) => m.attachments).filter((a) => a.stored === "idb"), [state.data.messages]);
  return (
    <SubPage title="Data & storage" onBack={onBack} leaving={leaving}>
      <Group label="On this device" note="nod keeps everything in this browser. Nothing leaves it except what you send.">
        <Row title="Chats and messages" value={kb(sizes.chats)} trailing={<span />} />
        <Row title="Mind" value={kb(sizes.mind)} trailing={<span />} />
        <Row title="Photos and files" value={`${files.length} ${files.length === 1 ? "file" : "files"}`} trailing={<span />} />
        <Row title="Profiles and settings" value={kb(sizes.you)} trailing={<span />} />
      </Group>
      <Group note="Photos and files you sent or saved are removed from this device. The messages themselves stay.">
        <Row title="Clear photos and files" danger onClick={() => setConfirm("media")} trailing={<span />} />
      </Group>
      <Group note="Back to the demo’s first run: chats, Mind, people, identities and settings.">
        <Row title="Reset demo data" danger onClick={() => setConfirm("reset")} trailing={<span />} />
      </Group>
      {confirm && (
        <Sheet title={confirm === "media" ? "Clear photos and files" : "Reset demo data"} onClose={() => setConfirm(null)}>
          {(close) => (
            <div className={s.logout}>
              <b>{confirm === "media" ? `Remove ${files.length} ${files.length === 1 ? "file" : "files"} from this device?` : "Start the demo over?"}</b>
              <p>{confirm === "media" ? "This can’t be undone." : "Everything nod keeps in this browser is removed, and the app starts from the welcome screen."}</p>
              <button
                className={`${styles.primaryWide} ${s.dangerBtn}`}
                onClick={() => close(async () => {
                  if (confirm === "media") { await clearMedia(); onToast("Photos and files removed"); }
                  else await resetDemoData();
                })}
              >
                {confirm === "media" ? "Remove files" : "Reset demo"}
              </button>
            </div>
          )}
        </Sheet>
      )}
    </SubPage>
  );
}

function AboutPage({ leaving, onBack, onOpen }: { leaving: boolean; onBack: () => void; onOpen: (id: Page) => void }) {
  return (
    <SubPage title="About nod" onBack={onBack} leaving={leaving}>
      <div className={s.about}>
        <span className={s.aboutLogo}><Logo size={40} /></span>
        <b>nod</b>
        <p>Talk it through. Keep what matters.</p>
        <small>Interactive prototype · 0.1.0</small>
      </div>
      <Group>
        <Row title="Chats and groups" sub="One-to-one, or a group with channels for any team or trip" trailing={<span />} />
        <Row title="Decide in the chat" sub="Polls, checklists, plans, boards and requests" trailing={<span />} />
        <Row title="Mind" sub="Your own collections, filled from any chat" trailing={<span />} />
        <Row title="Dashboard" sub="Your widgets: spending, boards, and everything that needs you" trailing={<span />} />
      </Group>
      <Group label="Legal">
        <Row title="Terms of use" onClick={() => onOpen("terms")} />
        <Row title="Privacy policy" onClick={() => onOpen("privacy")} />
        <Row title="Licences" onClick={() => onOpen("licences")} />
      </Group>
    </SubPage>
  );
}

/** What to write, per topic. The hint stays above the box once you start typing (a placeholder wouldn't). */
const HELP_TOPICS = {
  idea: { hint: "Tell us what you were trying to do, and what would make it easier.", placeholder: "It would help if…" },
  bug: { hint: "Say what you tapped, what happened, and what you expected instead.", placeholder: "I tapped… and then…" },
  question: { hint: "Ask us anything. The nod team replies to you here in nod.", placeholder: "What would you like to know?" },
} as const;
type HelpTopic = keyof typeof HELP_TOPICS;

/** The questions people ask most, answered before they have to write in. */
const FAQ = [
  { q: "Who can see my phone number?", a: "Your number is only how you sign in. People see your name and, if you set one, your username." },
  { q: "How do I mute a chat?", a: "Hold the chat in your inbox and choose Mute, then pick how long for." },
  { q: "How do I leave a group?", a: "Open the group, tap its name at the top, then the gear. Leave group is at the bottom." },
  { q: "What is Mind?", a: "Your own place for what matters: save a message, link or photo from any chat and arrange it into collections." },
];

function HelpSheet({ onClose, onSent }: { onClose: () => void; onSent: () => void }) {
  const [text, setText] = useState("");
  const [topic, setTopic] = useState<HelpTopic>("idea");
  const t = HELP_TOPICS[topic];
  return (
    <Sheet title="Help & feedback" onClose={onClose} action={{ label: "Send", disabled: !text.trim(), onClick: onSent }}>
      <Segmented label="What it’s about" value={topic} options={[{ id: "idea", label: "An idea" }, { id: "bug", label: "Something’s off" }, { id: "question", label: "A question" }]} onChange={(v) => setTopic(v as HelpTopic)} />
      <p className={s.helpHint} id="help-hint">{t.hint}</p>
      <textarea className={`${styles.plainInput} ${s.helpText}`} data-autofocus rows={5} aria-label="Your message" aria-describedby="help-hint" placeholder={t.placeholder} value={text} onChange={(e) => setText(e.target.value)} />
      <p className={s.helpLabel}>Common questions</p>
      <div className={s.faq}>
        {FAQ.map((f) => (
          <details key={f.q}>
            <summary>{f.q}<IconChevronDown size={16} /></summary>
            <p>{f.a}</p>
          </details>
        ))}
      </div>
      <p className={s.helpFoot}>Not here? Choose <b>A question</b> above and write to us.</p>
      <p className={styles.demoNote}>Demo only: nothing is sent.</p>
    </Sheet>
  );
}

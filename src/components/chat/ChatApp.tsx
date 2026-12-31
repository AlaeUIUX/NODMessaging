"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { getForceFailure, getForceNetFailure, getSimulatedOffline, setForceFailure, setForceNetFailure, setSimulatedOffline } from "@/lib/chat/api";
import { getPrefs, resetDemoData, THEME_EVENT, useAccounts, type ThemePref } from "@/lib/chat/account";
import { openOnExplore } from "@/lib/chat/exploreFlags";
import { groupInfo } from "@/lib/chat/groups";
import { setLocked, isLocked, useLocked } from "@/lib/chat/lock";
import { emojify } from "@/lib/chat/emoji";
import { isUnassigned, mindOf } from "@/lib/chat/mind";
import { effectiveRule, isQuiet, readMutes } from "@/lib/chat/mutes";
import { findLink, zoneById } from "@/lib/chat/operation";
import { allPeople } from "@/lib/chat/people";
import { NO_SHARING, parseShareToken, requestAccess, shareToken, type ShareRef } from "@/lib/chat/share";
import { ChatProvider, useChat, userById } from "@/lib/chat/store";
import type { Chat, User } from "@/lib/chat/types";
import ChatView from "./ChatView";
import { DEFAULT_PHONE, phoneById, phoneVars } from "@/components/brand/devices";
import { LandingHero, LandingMore, StageNotes } from "@/components/brand/Landing";
import SiteBar from "@/components/brand/SiteBar";
import site from "@/components/brand/site.module.css";
import { ThemeScript } from "@/components/brand/theme";
import Inbox from "./Inbox";
import LockScreen, { type LockNote } from "./LockScreen";
import Logo from "./Logo";
import Onboarding from "./Onboarding";
import { setFault, useFault } from "@/lib/chat/faults";
import { useLayout } from "@/lib/chat/layout";
import { GOTO_CHAT } from "@/lib/chat/goto";
import { fireNudge, readNudges } from "@/lib/chat/nudges";
import { ScreenBoundary } from "./Boundary";
import { RepeatKeeper } from "./CardActions";
import { SettleWatcher } from "./SettleUp";
import { OperationOverlays } from "./operation/Overlays";
import { PersonaSwitcher, personGroups, SecondWindowMenu } from "./operation/Personas";
import { OperationSimulator } from "./operation/Simulator";
import { AccessRequestWatcher, MIND_CARD_STYLES, setMindCardStyle, SharedLink, ShareSettingsLink, useMindCardStyle } from "./Share";
import StageField from "./StageField";
import { getPermission, JUMP_EVENT } from "./ui";
import styles from "./chat.module.css";

const LEAVE_MS = 220;
/** The screens stacked on a chat, each with its own history entry (see useBackLayer). */
const LAYER_KEYS = ["nodContact", "nodTrip", "nodBoard", "nodOp", "nodOpsBoard", "nodZone", "nodRadio"] as const;
function stripLayers(s: Record<string, unknown>) {
  const out = { ...s };
  for (const k of LAYER_KEYS) delete out[k];
  return out;
}
const THEME_KEY = "nod.theme";
// v5: the stage is the page itself (light or dark), so the phone floats on it with its own soft shadow.
const STAGE_KEY = "nod.stage.v5";
const PAGE_STAGE = "var(--page)";
const STUDIO_STAGE = "#0B0B0B";
/** Which phone the prototype sits in on the page (components/brand/devices). */
const PHONE_KEY = "nod.phone";

type Theme = "light" | "dark";

/** What "Automatic" resolves to right now. */
const systemTheme = (): Theme => (typeof window !== "undefined" && window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");

/** The hero stage is one solid colour; swap it here or from the Developer drawer. */
export const STAGE_COLORS = [
  { name: "Page", value: PAGE_STAGE },
  { name: "Studio", value: STUDIO_STAGE },
  { name: "Oat", value: "#E8E2D8" },
  { name: "Sage", value: "#CBD5C3" },
  { name: "Mist", value: "#D3DCE6" },
  { name: "Clay", value: "#E4C9B9" },
  { name: "Ink", value: "#1C1917" },
];

function readPref(key: string, fallback: string) {
  try { return localStorage.getItem(key) ?? fallback; } catch { return fallback; }
}
function writePref(key: string, value: string) {
  try { localStorage.setItem(key, value); } catch { /* private mode */ }
}

/** Takes a one-time parameter (an invite or share code) out of the address, without a new history entry. */
function dropParam(name: string) {
  const url = new URL(window.location.href);
  url.searchParams.delete(name);
  window.history.replaceState(window.history.state, "", url);
}

/** The ?invite=<username> an invite link opened the app with (null on the server, which can't know). */
const readInvite = () => new URLSearchParams(window.location.search).get("invite")?.trim().toLowerCase() || null;
const INVITE_EVENT = "nod:invite";
const onInviteChange = (cb: () => void) => {
  window.addEventListener(INVITE_EVENT, cb);
  window.addEventListener("popstate", cb);
  return () => { window.removeEventListener(INVITE_EVENT, cb); window.removeEventListener("popstate", cb); };
};
/** Opens the app as an invite link from this person would (or, with null, closes it), without a reload. */
function setInvite(username: string | null) {
  const url = new URL(window.location.href);
  if (username) url.searchParams.set("invite", username);
  else url.searchParams.delete("invite");
  window.history.replaceState(window.history.state, "", url);
  window.dispatchEvent(new Event(INVITE_EVENT));
}

/** Each demo person organises their Mind differently (see lib/chat/mind seeds). */
const MIND_PERSONAS: Record<string, string> = {
  me: "Alae keeps three collections: German, Work and Trip ideas.",
  charles: "Charles keeps a collection per client, plus Money.",
  reema: "Reema keeps one collection of home ideas, mostly pictures.",
  jamshad: "Jamshad starts with a blank Mind, for trying everything from scratch.",
  salman: "Salman starts with a blank Mind.",
};

function DevDrawer({ stage, onStage }: { stage: string; onStage: (v: string) => void }) {
  const { state, me, setMe, peers } = useChat();
  const [failing, setFailing] = useState(getForceFailure());
  const [netFailing, setNetFailing] = useState(getForceNetFailure());
  const [offline, setOffline] = useState(getSimulatedOffline());
  // Everyone in the demo (29 people), by their crew at EWC.
  const people = personGroups(state.data.chats);
  // How a Mind collection or item shows in a chat: four styles to compare.
  const mindCard = useMindCardStyle();
  const brokenCards = useFault("card");
  const brokenScreen = useFault("screen");
  const locked = useLocked();

  // Someone asks for one of your collections, from another phone: the shared one first, by someone who hasn't got it yet.
  const askForAccess = () => {
    const mind = mindOf(me);
    const own = mind.collections.filter((c) => !isUnassigned(c));
    const col = own.find((c) => c.sharing && Object.keys(c.sharing.people).some((id) => id !== me)) ?? own[0];
    if (!col) return;
    const s = { ...NO_SHARING, ...col.sharing };
    const asked = new Set(s.requests.map((r) => r.userId));
    const who = ["reema", "jamshad", "charles", "salman", "maya"].find((id) => id !== me && s.people[id] !== "edit" && !asked.has(id));
    if (who) requestAccess({ owner: me, collectionId: col.id }, who, "edit");
  };

  return (
    <details className={styles.dev}>
      <summary className={styles.glassStrong}>
        <span className={`${styles.devDot} ${peers.length ? styles.live : ""}`} />
        Developer
      </summary>
      <div className={`${styles.devPanel} ${styles.glassStrong}`}>
        <p>
          {peers.length === 0
            ? "No other tab connected. Replies are simulated."
            : `${peers.length} tab${peers.length > 1 ? "s" : ""} live: ${peers.map((p) => userById(p.userId).name).join(", ")}`}
        </p>
        <div>
          <span className={styles.devLabel}>Signed in as</span>
          <div className={styles.devGroups}>
            {people.map((g) => (
              <div key={g.id} role="group" aria-label={g.label}>
                <span className={styles.devGroupLabel}>{g.label}</span>
                <div className={styles.devIds}>
                  {g.ids.map((id) => (
                    <button key={id} className={me === id ? styles.devOn : undefined} aria-pressed={me === id} onClick={() => setMe(id)}>
                      {userById(id).name}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
          <p className={styles.devPersona}>
            <b>Mind:</b> {MIND_PERSONAS[me] ?? "A fresh, empty Mind"}
          </p>
        </div>
        <div>
          <span className={styles.devLabel}>Phone</span>
          <div className={styles.devIds}>
            <button className={locked ? styles.devOn : undefined} aria-pressed={locked} onClick={() => setLocked(!locked)}>
              {locked ? "Unlock" : "Lock the phone"}
            </button>
            <button onClick={askForAccess}>Someone asks for access</button>
            {/* The welcome someone new sees from a friend's invite link: from Reema, or Charles when you're Reema. */}
            <button onClick={() => setInvite(userById(me === "reema" ? "charles" : "reema").username ?? "reema")}>Open an invite</button>
          </div>
          <p className={styles.devPersona}>
            Locked counts as closed: notifications go to the lock screen, if allowed. Access requests wait in Mind › Asking for access either way. Open an invite shows the welcome from a friend&apos;s invite link; Not now closes it.
          </p>
        </div>
        <div>
          <span className={styles.devLabel}>Stage colour</span>
          <div className={styles.swatches}>
            {STAGE_COLORS.map((c) => (
              <button aria-pressed={stage === c.value}
                key={c.value}
                className={stage === c.value ? styles.swatchOn : undefined}
                style={{ background: c.value }}
                onClick={() => onStage(c.value)}
                aria-label={c.name}
                title={c.name}
              />
            ))}
          </div>
        </div>
        <div>
          <span className={styles.devLabel}>Mind card in chat</span>
          <div className={styles.devIds}>
            {MIND_CARD_STYLES.map((m) => (
              <button key={m.id} className={mindCard === m.id ? styles.devOn : undefined} aria-pressed={mindCard === m.id} onClick={() => setMindCardStyle(m.id)}>
                {m.label}
              </button>
            ))}
          </div>
        </div>
        <label className={styles.devToggle}>
          <input
            type="checkbox"
            checked={failing}
            onChange={(e) => { setFailing(e.target.checked); setForceFailure(e.target.checked); }}
          />
          Force send failure
        </label>
        {/* Saving to Mind, link previews, book search, Explore and publishing: each fails as it would offline. */}
        <label className={styles.devToggle}>
          <input
            type="checkbox"
            checked={netFailing}
            onChange={(e) => { setNetFailing(e.target.checked); setForceNetFailure(e.target.checked); }}
          />
          Force Mind &amp; network failure
        </label>
        {/* The phone acts offline: Mind shows what's on it, new items wait, everything else is refused. */}
        <label className={styles.devToggle}>
          <input
            type="checkbox"
            checked={offline}
            onChange={(e) => { setOffline(e.target.checked); setSimulatedOffline(e.target.checked); }}
          />
          Go offline
        </label>
        {/* Fresh seed for demos: conversations, drafts, identities, profiles, settings, permission answers and stored files. */}
        <label className={styles.devToggle}>
          <input type="checkbox" checked={brokenCards} onChange={(e) => setFault("card", e.target.checked)} />
          <span><b>Break the cards</b><small>See what shows when a card can’t be drawn</small></span>
        </label>
        <label className={styles.devToggle}>
          <input type="checkbox" checked={brokenScreen} onChange={(e) => setFault("screen", e.target.checked)} />
          <span><b>Break the screen</b><small>“Something went wrong”, with a way back</small></span>
        </label>
        <button className={styles.devReset} onClick={() => { void resetDemoData(); }}>
          Reset demo data
        </button>
      </div>
    </details>
  );
}

interface Banner {
  id: number;
  chatId: string;
  title: string;
  body: string;
  /** The card it's about (a reminder, a plan stop, a task): the chat opens on it and flashes it. */
  messageId?: string;
  /** Opens this share's settings instead of a chat. */
  share?: ShareRef;
}

/**
 * Fires reminders when they come due, in whichever chat they live (and the
 * ones kept in your Mind), and raises a system-style banner — but only if
 * notifications were allowed.
 */
function ReminderWatcher({ onBanner }: { onBanner: (b: Banner) => void }) {
  const { state, me, updateCard } = useChat();
  const latest = useRef(state.data);
  useEffect(() => { latest.current = state.data; }, [state.data]);

  // Plan stops and task due dates are announced once per tab; whatever was
  // already due when the tab opened counts as seen, so a reload doesn't replay it.
  const announced = useRef<Set<string> | null>(null);

  useEffect(() => {
    const tick = () => {
      const now = Date.now();
      const first = announced.current === null;
      const seen = (announced.current ??= new Set());
      const prefs = getPrefs(me);
      // `started`: already under way when this tab opened, so it was due before we could say so.
      const notify = (key: string, chat: Chat | null, title: string, body: string, started: boolean, messageId?: string) => {
        if (seen.has(key)) return;
        seen.add(key);
        if (first && started) return;
        // Muted chats are left out by onBanner (showBanner), from the same rules the inbox uses.
        if (getPermission("notifications") === "granted") onBanner({ id: Date.now(), chatId: chat?.id ?? "", messageId, title, body: prefs.previews ? body : chat ? "Tap to open the chat" : "Open Mind to see it" });
      };
      // Reminders kept in Mind: once, when they come due, unless they were ticked off first.
      if (prefs.notifyReminders) {
        for (const b of Object.values(mindOf(me).blocks)) {
          if (b.kind !== "reminder" || b.done || !b.at || b.at > now) continue;
          notify(`mind:${b.id}:${b.at}`, null, "Reminder", b.title, true);
        }
      }
      // "Remind me about this": rings once, only for this person, and goes to the message.
      for (const n of readNudges(me)) {
        if (n.firedAt !== null || n.at > now) continue;
        fireNudge(me, n.id);
        const chat = latest.current.chats.find((c) => c.id === n.chatId && c.memberIds.includes(me));
        const m = latest.current.messages[n.chatId]?.find((x) => x.id === n.messageId);
        if (!chat || !m || m.deletedAt || getPermission("notifications") !== "granted") continue;
        onBanner({ id: now, chatId: chat.id, messageId: n.messageId, title: "You asked to be reminded", body: prefs.previews ? n.text : "Tap to open the chat" });
      }
      for (const chat of latest.current.chats) {
        if (!chat.memberIds.includes(me)) continue;
        for (const m of latest.current.messages[chat.id] ?? []) {
          const c = m.card;
          if (c && !m.deletedAt && c.type === "plan") {
            const going = c.rsvps[me] === "going";
            for (const stop of c.days.flatMap((d) => d.stops)) {
              // Ten minutes ahead, for stops you're responsible for or plans you're going to.
              if (stop.doneBy || stop.at === null || stop.at - now > 10 * 60_000 || stop.at < now - 60_000) continue;
              if (prefs.notifyPlans && (stop.owner === me || (going && !stop.owner))) {
                notify(`plan:${stop.id}`, chat, `${c.title} · ${new Date(stop.at).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" })}`, stop.place ? `${stop.title} at ${stop.place}` : stop.title, stop.at <= now, m.id);
              }
            }
          }
          if (c && !m.deletedAt && c.type === "project") {
            const done = c.columns[c.columns.length - 1]?.id;
            for (const task of Object.values(c.tasks)) {
              if (!prefs.notifyTasks || task.deleted || task.assignee !== me || task.column === done || task.due === null || task.due > now) continue;
              notify(`task:${task.id}:${task.due}`, chat, `Due now · ${c.name}`, task.title, true, m.id);
            }
          }
          if (!c || c.type !== "reminder" || c.firedAt !== null || c.at > now) continue;
          updateCard(m, (x) => (x.type === "reminder" ? { ...x, firedAt: Date.now() } : x));
          const forMe = c.audience === "everyone" || m.authorId === me;
          if (forMe && prefs.notifyReminders && getPermission("notifications") === "granted") {
            onBanner({ id: Date.now(), chatId: chat.id, messageId: m.id, title: `Reminder · ${chat.kind === "group" ? chat.name : userById(m.authorId).name}`, body: prefs.previews ? c.text : "Tap to open the chat" });
          }
        }
      }
    };
    const t = setInterval(tick, 1000);
    return () => clearInterval(t);
  }, [me, onBanner, updateCard]);
  return null;
}

/** iPhone 16 Pro-style shell: titanium band, side keys, black bezel, Dynamic Island. */
function Device() {
  const [openChat, setOpenChat] = useState<Chat | null>(null);
  const [focusMessageId, setFocusMessageId] = useState<string | null>(null);
  // A channel switch swaps the chat in place, without sliding a new screen in.
  const [instant, setInstant] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [banner, setBanner] = useState<Banner | null>(null);
  // The phone locked (Developer): what arrived meanwhile, as lock-screen notifications.
  const locked = useLocked();
  const [lockNotes, setLockNotes] = useState<(LockNote & { banner: Banner })[]>([]);
  const [wasLocked, setWasLocked] = useState(locked);
  if (wasLocked !== locked) {
    setWasLocked(locked);
    if (locked) setBanner(null);
    else setLockNotes([]);
  }
  const leaveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const deviceRef = useRef<HTMLDivElement>(null);
  // Another identity: whatever chat was open belongs to the previous one.
  const [shownFor, setShownFor] = useState<string | null>(null);
  const { state, saveFailed, me, setMe, joinByCode, openDm } = useChat();
  const reads = useLayout(me);
  const accounts = useAccounts();
  // Nobody signed in on this device: the app starts at its welcome.
  const signedIn = !!accounts?.includes(me);
  if (shownFor !== me) {
    setShownFor(me);
    if (openChat) setOpenChat(null);
  }
  // The layers the old identity had open (Operation page, zone, radio, board, contact page) are about to
  // unmount, and each would step back through history for its own entry. Clear their keys first, before
  // their cleanups run, so the entry stays the chat's and nothing pops twice.
  useLayoutEffect(() => {
    const s = window.history.state;
    if (s && typeof s === "object" && LAYER_KEYS.some((k) => k in s)) window.history.replaceState(stripLayers(s), "");
  }, [me]);
  const latestChats = useRef(state.data.chats);
  useEffect(() => { latestChats.current = state.data.chats; }, [state.data.chats]);

  // On a phone the device is the page. iOS Safari lays the keyboard over the
  // page instead of resizing it, so follow the visual viewport: the composer
  // then sits right above the keyboard rather than behind it.
  useEffect(() => {
    const vv = window.visualViewport;
    const el = deviceRef.current;
    if (!vv || !el) return;
    const phone = window.matchMedia("(max-width: 520px)");
    const fit = () => {
      if (!phone.matches) {
        el.style.removeProperty("--vv-h");
        el.style.removeProperty("--vv-top");
        return;
      }
      el.style.setProperty("--vv-h", `${vv.height}px`);
      el.style.setProperty("--vv-top", `${vv.offsetTop}px`);
    };
    fit();
    vv.addEventListener("resize", fit);
    vv.addEventListener("scroll", fit);
    phone.addEventListener("change", fit);
    return () => {
      vv.removeEventListener("resize", fit);
      vv.removeEventListener("scroll", fit);
      phone.removeEventListener("change", fit);
    };
  }, []);

  // The open chat as it is now: leaving a group (or losing a channel) closes it.
  const openLive = openChat ? state.data.chats.find((c) => c.id === openChat.id) ?? openChat : null;
  // Whether it can be shown to this person: a zone channel can close under them, or belong to someone else.
  const showing = !!openLive && openLive.memberIds.includes(me) && !openLive.removedAt;

  // Say so once if storage fills up: nothing new would survive a reload.
  const [storageWarned, setStorageWarned] = useState(false);
  if (saveFailed && !storageWarned) {
    setStorageWarned(true);
    setBanner({ id: -1, chatId: "", title: "Storage is full", body: "New messages are kept only until you reload this tab." });
  }

  /** Drops a banner in for five seconds, whatever the mutes say (see showBanner). Locked, it goes to the lock screen instead. */
  const flash = useCallback((b: Banner) => {
    if (isLocked()) {
      setLockNotes((ns) => [{ id: b.id, title: b.title, body: b.body, at: Date.now(), banner: b }, ...ns]);
      return;
    }
    setBanner(b);
    setTimeout(() => setBanner((cur) => (cur?.id === b.id ? null : cur)), 5000);
  }, []);

  const showBanner = useCallback((b: Banner) => {
    // A chat you've quietened (or its group) doesn't banner; storage warnings always do.
    const chat = latestChats.current.find((c) => c.id === b.chatId);
    if (chat && isQuiet(effectiveRule(readMutes(me), chat, Date.now()))) return;
    flash(b);
  }, [me, flash]);

  // Operation banners (a normal broadcast, an All-call on the radio). Critical
  // broadcasts don't come through here: they take over the screen, mute or not.
  const bannerSeq = useRef(0);
  const opBanner = useCallback((b: Omit<Banner, "id">) => {
    bannerSeq.current += 1;
    showBanner({ ...b, id: Date.now() + bannerSeq.current });
  }, [showBanner]);

  // Someone asked for access to something in your Mind: a notification, if they're allowed.
  const accessBanner = useCallback((r: { share: ShareRef; title: string; body: string }) => {
    if (getPermission("notifications") !== "granted") return;
    bannerSeq.current += 1;
    flash({ id: Date.now() + bannerSeq.current, chatId: "", title: r.title, body: getPrefs(me).previews ? r.body : "Tap to answer", share: r.share });
  }, [flash, me]);

  const show = useCallback((chat: Chat, messageId?: string) => {
    if (leaveTimer.current) clearTimeout(leaveTimer.current);
    setLeaving(false);
    setOpenChat(chat);
    setInstant(false);
    // Cleared when not given, so reopening the same chat later doesn't replay an old jump.
    setFocusMessageId(messageId ?? null);
  }, []);

  // Another channel of the open group: same history entry, no slide.
  const switchChannel = useCallback((chat: Chat) => {
    setOpenChat(chat);
    setInstant(true);
    setFocusMessageId(null);
    if (window.history.state?.nodChat) window.history.replaceState({ ...window.history.state, nodChat: chat.id }, "");
  }, []);

  const hide = useCallback((immediate?: boolean) => {
    if (immediate) {
      // A swipe-back already slid the screen away; just unmount it.
      setOpenChat(null);
      setLeaving(false);
      return;
    }
    setLeaving(true);
    leaveTimer.current = setTimeout(() => {
      setOpenChat(null);
      setLeaving(false);
    }, LEAVE_MS);
  }, []);
  // A chat that can't be shown any more (its channel closed, or it isn't this person's) would leave the
  // inbox pushed aside and inert behind nothing: let go of it, and of its history entry.
  useEffect(() => {
    if (!openChat || showing) return;
    if (window.history.state?.nodChat) window.history.back();
    // eslint-disable-next-line react-hooks/set-state-in-effect
    else hide(true);
  }, [openChat, showing, hide]);

  // An open chat is a history entry, so the phone's Back (or a browser back
  // swipe) closes the chat instead of leaving the site. Next.js keeps its own
  // router state inside these entries.
  const openRef = useRef<Chat | null>(null);
  const popImmediate = useRef(false);
  useEffect(() => { openRef.current = openChat; }, [openChat]);
  const switching = useRef(false);
  const meRef = useRef(me);
  useEffect(() => { meRef.current = me; }, [me]);
  const open = (chat: Chat, messageId?: string) => {
    const s = window.history.state;
    const layers = s && typeof s === "object" ? LAYER_KEYS.filter((k) => k in s).length : 0;
    if (layers && s?.nodChat) {
      // Switching chats (a banner tap, a move request) while layers are open: each layer has its own
      // history entry on top of the chat's. Step back over them to the chat's entry, then make that
      // entry the new chat's, so Back from here leaves the chat and nothing stale is left behind.
      // The popstate for the chat's entry would reopen the old chat; `switching` makes it a no-op.
      switching.current = true;
      const settle = () => {
        switching.current = false;
        window.removeEventListener("popstate", settle);
        window.history.replaceState({ ...stripLayers(window.history.state ?? {}), nodChat: chat.id }, "");
        show(chat, messageId);
      };
      window.addEventListener("popstate", settle);
      setTimeout(() => { if (switching.current) settle(); }, 500);
      window.history.go(-layers);
      return;
    }
    show(chat, messageId);
    if (s?.nodChat) {
      window.history.replaceState({ ...stripLayers(s), nodChat: chat.id }, "");
    } else {
      // A chat is a screen inside the phone: Back shouldn't scroll the page around it.
      window.history.scrollRestoration = "manual";
      window.history.pushState({ nodChat: chat.id }, "");
    }
  };
  // For the Operation overlays (a move prompt's "open the chat"): a stable callback that opens by id.
  const openById = useRef<(chatId: string) => void>(() => {});
  const gotoRef = useRef<(chat: Chat, messageId?: string) => void>(() => {});
  useEffect(() => {
    gotoRef.current = (chat, messageId) => {
      if (chat.id !== openRef.current?.id) open(chat, messageId);
      else if (messageId) window.dispatchEvent(new CustomEvent(JUMP_EVENT, { detail: { chatId: chat.id, messageId } }));
    };
    openById.current = (chatId) => {
      const chat = latestChats.current.find((c) => c.id === chatId);
      if (chat && chat.id !== openRef.current?.id) open(chat);
    };
  });
  const openChatById = useCallback((chatId: string) => openById.current(chatId), []);
  // From a person's page, an answer in Mind, a forwarded message: open that chat (one just started may take a moment to exist).
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const go = (e: Event) => {
      const { chatId, messageId } = (e as CustomEvent<{ chatId: string; messageId?: string }>).detail;
      const attempt = (left: number) => {
        const chat = latestChats.current.find((c) => c.id === chatId);
        if (!chat) { if (left) timer = setTimeout(() => attempt(left - 1), 60); return; }
        gotoRef.current(chat, messageId);
      };
      clearTimeout(timer);
      attempt(12);
    };
    window.addEventListener(GOTO_CHAT, go);
    return () => { window.removeEventListener(GOTO_CHAT, go); clearTimeout(timer); };
  }, []);
  // An invite link (nod.app/g/<code>, here ?join=<code>) joins the group and opens it, once loaded and signed in.
  const joined = useRef(false);
  useEffect(() => {
    if (joined.current || !state.hydrated || !signedIn) return;
    const code = new URLSearchParams(window.location.search).get("join");
    if (!code) return;
    joined.current = true;
    // Used once: a reload after leaving the group mustn't join it again.
    dropParam("join");
    // An Operation's crew link also hands out a crew (and maybe a zone): say which (to someone new to it).
    const crew = findLink(state.data.chats, code);
    const wasMember = !!crew && crew.group.memberIds.includes(me);
    const group = joinByCode(code);
    if (group === "dead" || group === "removed") {
      const why = group === "dead"
        ? { title: "This invite link doesn’t work any more", body: "Ask someone in the group for a new one." }
        : { title: "You can’t join with this link", body: "An admin removed you from this group. They can invite you again." };
      setTimeout(() => flash({ id: Date.now(), chatId: "", ...why }), 300);
      return;
    }
    let joinedAs: Banner | null = null;
    if (crew && !wasMember) {
      const info = groupInfo(crew.group);
      const roles = crew.link.roleIds.map((r) => info.roles.find((x) => x.id === r)?.name).filter((n): n is string => !!n);
      const as = roles.length > 1 ? `${roles.slice(0, -1).join(", ")} and ${roles[roles.length - 1]}` : roles[0];
      const zone = info.operation && crew.link.zoneId ? zoneById(info.operation, crew.link.zoneId) : undefined;
      joinedAs = {
        id: Date.now(),
        chatId: group.id,
        title: `Joined ${crew.group.name}${as ? ` as ${as}` : ""}`,
        body: zone ? `You’re checked in to ${zone.code} · ${zone.name}.` : `From the crew link “${crew.link.label}”.`,
      };
    }
    setTimeout(() => {
      open(group);
      if (joinedAs) flash(joinedAs);
    }, 300);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.hydrated, signedIn, joinByCode]);

  // A friend's invite link (nod.app/i/<username>, here ?invite=<username>) opens on that friend: the
  // welcome for someone new. On a phone already signed in it shows over the app, as a new identity would.
  // Developer › Open an invite sets it too, without a reload.
  const inviteParam = useSyncExternalStore(onInviteChange, readInvite, () => null);
  // People made on this phone load with the rest of the data, so wait for it before looking the friend up.
  const invitePending = !!inviteParam && !state.hydrated;
  const invitedBy: User | null = inviteParam && state.hydrated
    ? allPeople().find((u) => u.username?.toLowerCase() === inviteParam || u.id === inviteParam) ?? null
    : null;
  /** Once in, the chat with the friend who invited you opens. */
  const inviteDm = useRef<string | null>(null);
  const endInvite = (signedInAs?: string) => {
    if (signedInAs && invitedBy && invitedBy.id !== signedInAs) inviteDm.current = invitedBy.id;
    // Used once: the link leaves the address, so a reload doesn't open it again.
    setInvite(null);
  };
  useEffect(() => {
    const friend = inviteDm.current;
    if (!friend || !signedIn || !state.hydrated) return;
    inviteDm.current = null;
    const chat = openDm(friend);
    setTimeout(() => open(chat), 300);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [me, signedIn, state.hydrated, openDm]);

  // A share link from Mind (nod.app/m/<token>, here ?mind=<token>) opens what it points at, or asks for access.
  const [linkShare, setLinkShare] = useState<ShareRef | null>(null);
  /** Your own share's settings, opened from an access-request notification. */
  const [requestShare, setRequestShare] = useState<ShareRef | null>(null);
  const shareOpened = useRef(false);
  useEffect(() => {
    if (shareOpened.current || !state.hydrated || !signedIn) return;
    const ref = parseShareToken(new URLSearchParams(window.location.search).get("mind") ?? "");
    if (!ref) return;
    shareOpened.current = true;
    dropParam("mind");
    setTimeout(() => setLinkShare(ref), 300);
  }, [state.hydrated, signedIn]);

  // A link to a public collection (nod.app/e/<id>, here ?explore=<id>) opens it on Explore.
  const exploreOpened = useRef(false);
  useEffect(() => {
    if (exploreOpened.current || !state.hydrated || !signedIn) return;
    const id = new URLSearchParams(window.location.search).get("explore");
    if (!id) return;
    exploreOpened.current = true;
    dropParam("explore");
    setTimeout(() => openOnExplore(id), 300);
  }, [state.hydrated, signedIn]);

  const back = (immediate?: boolean) => {
    if (!window.history.state?.nodChat) { hide(immediate); return; }
    popImmediate.current = !!immediate;
    window.history.back();
  };
  useEffect(() => {
    const onPop = () => {
      // A same-page #anchor adds an entry with no state; it isn't a Back out of the chat.
      if (window.history.state === null) return;
      // open() is stepping back over layer entries to switch chats; it handles this one itself.
      if (switching.current) return;
      const id: string | undefined = window.history.state?.nodChat;
      if (!id && openRef.current) {
        // In an Operation, Back from a zone's or a crew's channel goes to its lobby (#general), not out of
        // the Operation; Back again leaves. A swipe from the edge has already slid out to the inbox: it leaves.
        const open = openRef.current;
        const lobby = !popImmediate.current && open.groupId
          ? latestChats.current.find((c) => c.id === open.groupId && !c.removedAt && c.memberIds.includes(meRef.current))
          : undefined;
        if (lobby && groupInfo(lobby).operation) {
          window.history.pushState({ nodChat: lobby.id }, "");
          switchChannel(lobby);
          return;
        }
        hide(popImmediate.current);
        popImmediate.current = false;
      } else if (id && openRef.current?.id !== id) {
        // Forward again: reopen the chat this entry belongs to, if it's still this person's to see.
        const chat = latestChats.current.find((c) => c.id === id);
        if (chat && chat.memberIds.includes(meRef.current) && !chat.removedAt) show(chat);
        else if (!openRef.current) window.history.replaceState(stripLayers({ ...window.history.state, nodChat: undefined }), "");
      }
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, [hide, show, switchChannel]);

  /** A banner or lock-screen notification, tapped: a request opens its share settings; anything else, its chat on the card it's about. */
  const openBanner = (b: Banner) => {
    if (b.share) { setRequestShare(b.share); return; }
    const chat = state.data.chats.find((c) => c.id === b.chatId);
    if (!chat) return;
    // On the card it's about: opening the chat there, or, when that chat is already open, scrolling to it.
    if (chat.id !== openChat?.id) open(chat, b.messageId);
    else if (b.messageId) window.dispatchEvent(new CustomEvent(JUMP_EVENT, { detail: { chatId: chat.id, messageId: b.messageId } }));
  };

  return (
    <div ref={deviceRef} className={styles.device} data-device>
      <i className={`${styles.key} ${styles.keyAction}`} />
      <i className={`${styles.key} ${styles.keyVolUp}`} />
      <i className={`${styles.key} ${styles.keyVolDown}`} />
      <i className={`${styles.key} ${styles.keyPower}`} />
      <div className={styles.bezel}>
        <div className={styles.screenBox} dir={reads} lang={reads === "rtl" ? "ar" : undefined}>
          <div className={styles.island} />
          {accounts === null || (!signedIn && invitePending) ? null : !signedIn ? (
            <Onboarding
              key={invitedBy ? `invited-${invitedBy.id}` : "welcome"}
              mode="first"
              invitedBy={invitedBy ?? undefined}
              onDone={(id) => { endInvite(id); setMe(id); }}
            />
          ) : (
            <>
              <ScreenBoundary key={`inbox-${me}`}><Inbox key={me} onOpen={open} pushed={showing && !leaving} /></ScreenBoundary>
              {showing && openLive && (
                <ScreenBoundary key={`chat-${openLive.id}`} onBack={() => back(true)}>
                <ChatView
                  key={openLive.id}
                  chat={openLive}
                  leaving={leaving}
                  onBack={back}
                  focusMessageId={focusMessageId}
                  onSwitchChannel={switchChannel}
                  instant={instant}
                />
                </ScreenBoundary>
              )}
              <RepeatKeeper />
              <SettleWatcher />
              {linkShare && <SharedLink key={shareToken(linkShare)} share={linkShare} onClose={() => setLinkShare(null)} />}
              {requestShare && <ShareSettingsLink key={shareToken(requestShare)} share={requestShare} onClose={() => setRequestShare(null)} />}
              <ReminderWatcher onBanner={showBanner} />
              <AccessRequestWatcher key={`req-${me}`} me={me} onRequest={accessBanner} />
              {/* Live Operations: the critical takeover and move prompts for this person, and the venue's own life. */}
              <OperationOverlays key={`op-${me}`} onBanner={opBanner} onOpenChat={openChatById} />
              <OperationSimulator />
              {invitedBy && (
                <Onboarding
                  key={`invited-${invitedBy.id}`}
                  mode="add"
                  invitedBy={invitedBy}
                  onCancel={() => endInvite()}
                  onDone={(id) => { endInvite(id); setMe(id); }}
                />
              )}
            </>
          )}
          <div role="status" style={{ display: "contents" }}>{banner && (
            <button
              key={banner.id}
              className={`${styles.banner} ${styles.glassStrong}`}
              onClick={() => { setBanner(null); openBanner(banner); }}
            >
              <span className={styles.bannerIcon}><Logo size={18} /></span>
              <span className={styles.bannerText}>
                <b>{banner.title}</b>
                <span>{emojify(banner.body)}</span>
              </span>
              <small>now</small>
            </button>
          )}</div>
          {locked && (
            <LockScreen
              notes={lockNotes}
              onUnlock={() => setLocked(false)}
              onOpen={(n) => { setLocked(false); openBanner((n as LockNote & { banner: Banner }).banner); }}
            />
          )}
          <div className={styles.homeBar} />
        </div>
      </div>
    </div>
  );
}

export default function ChatApp() {
  // The page follows the device until you pick light or dark (here, in Settings, or in the docs).
  // The inline ThemeScript has already painted the right theme before this hydrates.
  const [pref, setPref] = useState<ThemePref>("system");
  const [system, setSystem] = useState<Theme>("light");
  const theme: Theme = pref === "system" ? system : pref;
  const [stage, setStage] = useState(STAGE_COLORS[0].value);
  const [phoneId, setPhoneId] = useState(DEFAULT_PHONE);
  const phone = phoneById(phoneId);

  useEffect(() => {
    // Restoring saved preferences after mount keeps server and client HTML identical.
    const saved = readPref(THEME_KEY, "system");
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setPref(saved === "dark" || saved === "light" ? saved : "system");
    setSystem(systemTheme());
    setStage(readPref(STAGE_KEY, STAGE_COLORS[0].value));
    setPhoneId(readPref(PHONE_KEY, DEFAULT_PHONE));
    // Settings → Appearance asks for a theme; "Automatic" follows the device.
    const onPick = (e: Event) => { const t = (e as CustomEvent<ThemePref>).detail; setPref(t); writePref(THEME_KEY, t); };
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const onSystem = () => setSystem(systemTheme());
    window.addEventListener(THEME_EVENT, onPick);
    mq.addEventListener("change", onSystem);
    return () => { window.removeEventListener(THEME_EVENT, onPick); mq.removeEventListener("change", onSystem); };
  }, []);

  // The page sits inside the global <body>; keep its backdrop and scrollbars in step.
  useEffect(() => {
    document.documentElement.style.colorScheme = theme;
    document.body.style.background = theme === "dark" ? "#141210" : "#FAFAF9";
  }, [theme]);

  const pickTheme = (p: ThemePref) => {
    setPref(p);
    writePref(THEME_KEY, p);
  };

  const pickStage = (value: string) => {
    setStage(value);
    writePref(STAGE_KEY, value);
  };

  const pickPhone = (id: string) => {
    setPhoneId(id);
    writePref(PHONE_KEY, id);
  };

  // A dark stage colour (Studio, Ink) whatever the page's theme; the phone itself keeps the page's.
  const stageIsDark = stage === STUDIO_STAGE || stage === "#1C1917";
  // What the stage reads as: the page's own theme when it is the page, else its colour's.
  const stageTheme: Theme = stageIsDark ? "dark" : stage === PAGE_STAGE ? theme : "light";

  return (
    <ChatProvider>
      <div
        className={`${styles.theme} ${styles.page}`}
        data-theme={theme}
        style={{ ["--stage" as string]: stage }}
        suppressHydrationWarning
      >
        <ThemeScript />
        <SiteBar
          className={styles.siteBar}
          active="prototype"
          pref={pref}
          onPref={pickTheme}
          // A second window signs in as someone else, so the two can talk (or run an Operation together).
          action={<SecondWindowMenu className={site.cta} />}
        />

        <LandingHero />

        <section
          id="demo"
          className={`${styles.stage} ${stageIsDark ? styles.stageDark : ""}`}
          style={phoneVars(phone)}
          data-cut={phone.cut}
        >
          <StageField dark={stageTheme === "dark"} />
          {/* The stage's own chrome takes the stage's theme (dark on the studio), while the phone keeps the page's. */}
          <div className={`${styles.theme} ${styles.stageChrome}`} data-theme={stageTheme}>
            {/* Which phone this is (pick another), guide lines clear of it, and a note on each of nod's pages (signals from the field land on these). */}
            <StageNotes phone={phone} onPhone={pickPhone} />

            {/* Whose phone this is: switch to anyone at EWC, or open them in a window of their own. */}
            <PersonaSwitcher />
          </div>
          <Device />
        </section>

        <LandingMore />

        <DevDrawer stage={stage} onStage={pickStage} />
      </div>
    </ChatProvider>
  );
}

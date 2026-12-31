"use client";

import { useEffect, useRef, useState } from "react";
import { initials } from "@/lib/chat/avatar";
import { eventPhase } from "@/lib/chat/open";
import { money, requestOwed } from "@/lib/chat/ops";
import { useChat, userById } from "@/lib/chat/store";
import type { Card, Message, Rsvp } from "@/lib/chat/types";
import Avatar from "./Avatar";
import { SketchCard, TicTacToeCard, WheelCard } from "./Artifacts";
import { BillCardView } from "./Bill";
import { CardMore, RINGS_FOR, snooze, snoozeChoices } from "./CardActions";
import { CancelledTag, CardNotes, clock, dayClock, markPaid, nudge, NudgeFoot } from "./CardBits";
import { PlanCardView } from "./Plans";
import { ProjectCardView } from "./Project";
import { ConfirmPay } from "./CardBuilders";
import { InvoiceCardView } from "./Invoice";
import { IconBell, IconCheck, IconChecklist, IconClock, IconLock, IconMoneyReceive, IconPlus, IconPoll } from "./Icons";
import MiniMap from "./MiniMap";
import { MindShareCard } from "./Share";
import { SwipeLine } from "./SwipeLine";
import { OpRefCard } from "./operation/OpCards";
import { getPermission, relative, Sheet, Toggle, uid, useChatUi, useNow } from "./ui";
import styles from "./chat.module.css";
import a from "./cardactions.module.css";

type Of<T extends Card["type"]> = Extract<Card, { type: T }>;

interface Props {
  message: Message;
  interactive: boolean;
}

/** A payment's amount (whole units), in its own currency. */
const paymentText = (card: Of<"payment">) => money(Math.round(card.amount * 100), card.currency);

function Faces({ ids, size = 18 }: { ids: string[]; size?: number }) {
  if (!ids.length) return null;
  return (
    <span className={styles.faces}>
      {ids.slice(0, 3).map((id) => {
        const u = userById(id);
        return <Avatar key={id} glyph={initials(u.fullName)} tone={u.tone} photo={u.photo} size={size} shape="circle" />;
      })}
      {ids.length > 3 && <em>+{ids.length - 3}</em>}
    </span>
  );
}

export default function CardView({ message, interactive }: Props) {
  const card = message.card!;
  switch (card.type) {
    case "poll": return <PollCard message={message} card={card} interactive={interactive} />;
    case "checklist": return <ChecklistCard message={message} card={card} interactive={interactive} />;
    case "reminder": return <ReminderCard message={message} card={card} interactive={interactive} />;
    case "location": return <LocationCard message={message} card={card} interactive={interactive} />;
    case "event": return <EventCard message={message} card={card} interactive={interactive} />;
    case "payment": return <PaymentCard message={message} card={card} interactive={interactive} />;
    case "sketch": return <SketchCard message={message} card={card} interactive={interactive} />;
    case "tictactoe": return <TicTacToeCard message={message} card={card} interactive={interactive} />;
    case "wheel": return <WheelCard message={message} card={card} interactive={interactive} />;
    case "plan": return <PlanCardView message={message} card={card} interactive={interactive} />;
    case "bill": return <BillCardView message={message} card={card} interactive={interactive} more={interactive && <CardMore message={message} />} />;
    case "project": return <ProjectCardView message={message} card={card} interactive={interactive} />;
    case "mind": return <MindShareCard message={message} card={card} interactive={interactive} />;
    case "opRef": return <OpRefCard message={message} card={card} interactive={interactive} />;
  }
}

/* ---------------------------------------------------------------------------
   Poll — vote, change your mind, see who (unless anonymous), creator can end it
--------------------------------------------------------------------------- */

function PollCard({ message, card, interactive }: { message: Message; card: Of<"poll">; interactive: boolean }) {
  const { me, updateCard } = useChat();
  const now = useNow(1000);
  const closed = card.closedAt !== null || now >= card.closesAt;
  const total = card.options.reduce((n, o) => n + o.votes.length, 0);
  const voters = new Set(card.options.flatMap((o) => o.votes)).size;
  const top = Math.max(...card.options.map((o) => o.votes.length));
  const mine = card.options.filter((o) => o.votes.includes(me)).map((o) => o.id);
  const isOwner = message.authorId === me;

  const vote = (id: string) => {
    if (!interactive || closed) return;
    updateCard(message, (c) => {
      if (c.type !== "poll") return c;
      return {
        ...c,
        options: c.options.map((o) => {
          const has = o.votes.includes(me);
          if (o.id === id) return { ...o, votes: has ? o.votes.filter((v) => v !== me) : [...o.votes, me] };
          return c.multiple ? o : { ...o, votes: o.votes.filter((v) => v !== me) };
        }),
      };
    });
  };

  return (
    <div className={styles.card}>
      <p className={styles.cardKicker}>
        <span><IconPoll size={14} /> Poll</span>
        {card.multiple && <span>Multiple choice</span>}
        {card.anonymous && <span>Anonymous</span>}
      </p>
      <h4 className={styles.cardTitle}>{card.question}</h4>
      <div className={styles.pollOptions} aria-label={card.question} role={card.multiple ? "group" : "radiogroup"}>
        {card.options.map((o) => {
          const pct = total ? Math.round((o.votes.length / total) * 100) : 0;
          const picked = o.votes.includes(me);
          const winner = closed && o.votes.length === top && top > 0;
          return (
            <button
              key={o.id}
              className={`${styles.pollOption} ${picked ? styles.pollPicked : ""} ${winner ? styles.pollWinner : ""}`}
              onClick={() => vote(o.id)}
              disabled={!interactive || closed}
              role={card.multiple ? "checkbox" : "radio"}
              aria-checked={picked}
            >
              <span className={styles.pollFill} style={{ width: `${pct}%` }} />
              <span className={`${styles.pollMark} ${card.multiple ? styles.pollMarkSquare : ""}`}>{picked && <IconCheck size={10} />}</span>
              <span className={styles.pollLabel}>{o.label}</span>
              {!card.anonymous && <Faces ids={o.votes} size={16} />}
              <span className={styles.pollPct}>{total ? `${pct}%` : ""}</span>
            </button>
          );
        })}
      </div>
      <div className={styles.cardFoot}>
        <span>
          {voters} {voters === 1 ? "vote" : "votes"} · {closed ? "Final results" : `Closes in ${relative(card.closesAt - now)}`}
        </span>
        {interactive && isOwner && !closed && (
          <button className={styles.cardLink} onClick={() => updateCard(message, (c) => (c.type === "poll" ? { ...c, closedAt: Date.now() } : c))}>
            End poll
          </button>
        )}
        {!closed && mine.length > 0 && <span className={styles.cardMuted}>Tap again to change</span>}
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------------------
   Checklist — edit permission, access requests, approvals
--------------------------------------------------------------------------- */

/**
 * Reads the checklist live rather than from when it opened: an approval (or
 * a request from another tab) shows up while the sheet is still on screen.
 */
function AccessSheet({ message, ownerName, onClose, onRequest, onWithdraw }: {
  message: Message;
  ownerName: string;
  onClose: () => void;
  onRequest: () => void;
  onWithdraw: () => void;
}) {
  const { state, me } = useChat();
  const live = state.data.messages[message.chatId]?.find((m) => m.id === message.id)?.card;
  const card = live?.type === "checklist" ? live : null;
  const pending = !!card?.requests.includes(me);
  const approved = !!card && (card.everyoneCanEdit || card.editors.includes(me));
  return (
    <Sheet title="Edit access" onClose={onClose}>
      {(close) => (
        <div className={styles.accessSheet}>
          <span className={styles.accessIcon}><IconLock size={22} /></span>
          {approved ? (
            <>
              <b>You can edit this checklist now</b>
              <p>{ownerName} gave you access.</p>
              <button className={styles.primaryWide} onClick={() => close()}>Done</button>
            </>
          ) : (
            <>
              <b>Only {ownerName} can edit this checklist</b>
              <p>{ownerName} turned off editing for everyone. Once you’re approved, you can tick and add items.</p>
              {pending ? (
                <>
                  <p className={styles.pendingNote}>You asked {ownerName} for access.</p>
                  <button className={styles.secondaryWide} onClick={() => close(onWithdraw)}>Stop asking</button>
                </>
              ) : (
                <button className={styles.primaryWide} onClick={() => close(onRequest)}>Ask {ownerName} for access</button>
              )}
            </>
          )}
        </div>
      )}
    </Sheet>
  );
}

function ChecklistCard({ message, card, interactive }: { message: Message; card: Of<"checklist">; interactive: boolean }) {
  const { me, updateCard } = useChat();
  const ui = useChatUi();
  const [draft, setDraft] = useState("");
  /** The one line swiped open, if any. */
  const [swiped, setSwiped] = useState<string | null>(null);
  const owner = userById(message.authorId);
  const isOwner = message.authorId === me;
  const canEdit = card.everyoneCanEdit || isOwner || card.editors.includes(me);
  const done = card.items.filter((i) => i.doneBy).length;
  const pending = card.requests.includes(me);

  const set = (fn: (c: Of<"checklist">) => Of<"checklist">) => updateCard(message, (c) => (c.type === "checklist" ? fn(c) : c));

  // Approval is always a person's decision: the owner approves from their own
  // session (another tab, or "Signed in as" in the Developer drawer).
  const requestAccess = () => {
    set((c) => ({ ...c, requests: c.requests.includes(me) ? c.requests : [...c.requests, me] }));
    ui.toast(`Asked ${owner.name} for access.`);
  };
  const withdraw = () => {
    set((c) => ({ ...c, requests: c.requests.filter((r) => r !== me) }));
    ui.toast("No longer asking for access.");
  };

  // The owner hears about new requests, and requesters hear the answer.
  const seenRequests = useRef(card.requests);
  const wasEditor = useRef(card.editors.includes(me));
  const lastMe = useRef(me);
  useEffect(() => {
    if (!interactive) return;
    // Switching identity (demo "Signed in as") re-baselines instead of toasting.
    if (lastMe.current !== me) {
      lastMe.current = me;
      seenRequests.current = card.requests;
      wasEditor.current = card.editors.includes(me);
      return;
    }
    if (isOwner) {
      card.requests.filter((r) => !seenRequests.current.includes(r))
        .forEach((r) => ui.toast(`${userById(r).name} asked to edit “${card.title}”`));
    }
    const nowEditor = card.editors.includes(me);
    if (!isOwner && nowEditor && !wasEditor.current) ui.toast(`${owner.name} gave you edit access`);
    seenRequests.current = card.requests;
    wasEditor.current = nowEditor;
  }, [card.requests, card.editors, interactive, isOwner, me, owner.name, card.title, ui]);

  const askForAccess = () => ui.openSheet(
    <AccessSheet message={message} ownerName={owner.name} onClose={ui.closeSheet} onRequest={requestAccess} onWithdraw={withdraw} />,
  );

  const toggle = (id: string) => {
    if (!interactive) return;
    if (!canEdit) { askForAccess(); return; }
    set((c) => ({ ...c, items: c.items.map((it) => (it.id === id ? { ...it, doneBy: it.doneBy ? null : me } : it)) }));
  };

  const add = () => {
    const label = draft.trim();
    if (!label) return;
    set((c) => ({ ...c, items: [...c.items, { id: uid(), label, doneBy: null }] }));
    setDraft("");
  };

  // Whoever can tick can take a line off, with a swipe left (SwipeLine). No confirm: Undo on the toast puts it back where it was.
  const remove = (it: Of<"checklist">["items"][number]) => {
    const at = card.items.findIndex((x) => x.id === it.id);
    set((c) => ({ ...c, items: c.items.filter((x) => x.id !== it.id) }));
    ui.toast(`Removed “${it.label}”`, [{
      label: "Undo",
      run: () => set((c) => (c.items.some((x) => x.id === it.id) ? c : { ...c, items: [...c.items.slice(0, at), it, ...c.items.slice(at)] })),
    }]);
  };

  const line = (it: Of<"checklist">["items"][number]) => (
    <button
      className={`${styles.checkItem} ${it.doneBy ? styles.checkDone : ""}`}
      onClick={() => toggle(it.id)}
      // With a keyboard, Delete takes the line off (on a phone it's a swipe left).
      onKeyDown={(e) => { if (interactive && canEdit && (e.key === "Delete" || e.key === "Backspace")) { e.preventDefault(); remove(it); } }}
      disabled={!interactive}
      aria-pressed={!!it.doneBy}
      aria-keyshortcuts={interactive && canEdit ? "Delete" : undefined}
    >
      <span className={styles.checkBox}>{it.doneBy && <IconCheck size={12} />}</span>
      <span className={styles.checkText}>
        <span className={styles.checkLabel}>{it.label}</span>
        {it.doneBy && (
          <span className={styles.checkBy}>
            <Avatar glyph={initials(userById(it.doneBy).fullName)} tone={userById(it.doneBy).tone} photo={userById(it.doneBy).photo} size={20} shape="circle" />
            Done by {it.doneBy === me ? "you" : userById(it.doneBy).name}
          </span>
        )}
      </span>
    </button>
  );

  return (
    <div className={styles.card}>
      <p className={styles.cardKicker}>
        <span><IconChecklist size={14} /> Checklist</span>
        <span>{done} of {card.items.length}</span>
        {interactive && isOwner && card.requests.length > 0 && (
          <em className={styles.requestCount}>{card.requests.length} asking for access</em>
        )}
        {interactive && <CardMore message={message} />}
      </p>
      <h4 className={styles.cardTitle}>{card.title}</h4>
      <CardNotes repeat={card.repeat} at={card.nextAt} />
      <div className={styles.progress}><span style={{ width: `${card.items.length ? (done / card.items.length) * 100 : 0}%` }} /></div>
      {card.items.length === 0 && (
        <p className={styles.checkEmpty}>{interactive && canEdit ? "Nothing left on the list. Add what’s next below." : "Nothing on the list yet."}</p>
      )}
      <ul className={styles.checkList}>
        {card.items.map((it) => (
          <li key={it.id} className={styles.checkRow}>
            {interactive && canEdit ? (
              <SwipeLine
                label={it.label}
                open={swiped === it.id}
                onOpenChange={(o) => setSwiped((cur) => (o ? it.id : cur === it.id ? null : cur))}
                onDelete={() => remove(it)}
              >
                {line(it)}
              </SwipeLine>
            ) : line(it)}
          </li>
        ))}
      </ul>
      {interactive && canEdit && (
        <form className={styles.checkAdd} onSubmit={(e) => { e.preventDefault(); add(); }}>
          <IconPlus size={14} />
          <input value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Add item" aria-label="Add checklist item" />
        </form>
      )}

      {interactive && isOwner && card.requests.length > 0 && (
        <div className={styles.requests}>
          {card.requests.map((rid) => (
            <div key={rid} className={styles.requestRow}>
              <div className={styles.requestWho}>
                <Faces ids={[rid]} size={32} />
                <span><b>{userById(rid).name}</b><small>wants to edit this checklist</small></span>
              </div>
              <div className={styles.requestActions}>
                <button onClick={() => set((c) => ({ ...c, requests: c.requests.filter((r) => r !== rid) }))}>Decline</button>
                <button className={styles.requestApprove} onClick={() => set((c) => ({ ...c, requests: c.requests.filter((r) => r !== rid), editors: [...c.editors, rid] }))}>Approve</button>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className={styles.cardFoot}>
        {isOwner && interactive ? (
          <label className={styles.cardSetting}>
            <span>Allow everyone to edit</span>
            <Toggle on={card.everyoneCanEdit} onChange={(v) => set((c) => ({ ...c, everyoneCanEdit: v }))} label="Allow everyone to edit" />
          </label>
        ) : card.everyoneCanEdit ? (
          <span>Everyone can edit</span>
        ) : canEdit ? (
          <span><IconLock size={11} /> You can edit · shared by {owner.name}</span>
        ) : (
          <>
            <span><IconLock size={11} /> Only {owner.name} can edit</span>
            {interactive && <button className={styles.cardLink} onClick={askForAccess}>{pending ? "Asked for access" : "Ask for access"}</button>}
          </>
        )}
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------------------
   Reminder — the same shape as the other cards: kicker, what, when. It rings
   in the chat for everyone it's for; a notification only if they allow one.
--------------------------------------------------------------------------- */

function ReminderCard({ message, card, interactive }: { message: Message; card: Of<"reminder">; interactive: boolean }) {
  const { me, updateCard } = useChat();
  const now = useNow(1000);
  const ui = useChatUi();
  const [perm, setPerm] = useState(() => getPermission("notifications"));
  const fired = card.firedAt !== null || now >= card.at;
  const author = userById(message.authorId);
  const mine = message.authorId === me;
  const forMe = card.audience === "everyone" || mine;
  const who = card.audience === "everyone" ? "Everyone here" : mine ? "Only you" : `Only ${author.name}`;
  // Just rung: snooze is right there. Later on it's in the menu.
  const ringing = interactive && forMe && fired && now - (card.firedAt ?? card.at) < RINGS_FOR;
  // One quiet offer, only to the people it rings for, only while it's still to come, and
  // only when it can be answered here (a browser that said no is changed in Settings, not on a card).
  const offer = interactive && forMe && !fired && perm === "prompt";
  const allow = async () => {
    const ok = await ui.ask("notifications");
    setPerm(ok ? "granted" : "denied");
    if (ok) ui.toast(`You’ll get a notification at ${clock(card.at)}`);
  };
  if (card.cancelledAt) {
    return (
      <div className={`${styles.card} ${a.cancelled}`}>
        <p className={styles.cardKicker}><span><IconBell size={14} /> Reminder</span><CancelledTag /></p>
        <h4 className={styles.cardTitle}>{card.text}</h4>
      </div>
    );
  }
  return (
    <div className={`${styles.card} ${fired && !ringing ? styles.cardDim : ""}`}>
      <p className={styles.cardKicker}>
        <span><i className={`${styles.kickerIcon} ${!fired ? styles.bellLive : ""}`}><IconBell size={14} /></i> Reminder</span>
        <span>{who}</span>
        {interactive && <CardMore message={message} />}
      </p>
      <h4 className={styles.cardTitle}>{card.text}</h4>
      <p className={styles.reminderWhen}>
        {fired ? `Rang at ${clock(card.firedAt ?? card.at)}` : `${dayClock(card.at)} · in ${relative(card.at - now)}`}
      </p>
      <CardNotes repeat={card.repeat} at={card.seriesAt ?? card.at}>
        {!fired && card.snoozedBy && <span>Snoozed by {card.snoozedBy === me ? "you" : userById(card.snoozedBy).name}</span>}
      </CardNotes>
      {ringing && (
        <div className={a.snooze}>
          <small>{card.audience === "everyone" ? "Snooze for everyone" : "Snooze"}</small>
          {snoozeChoices(now).map((s) => (
            <button key={s.id} className={styles.pillBtn} onClick={() => snooze(message, snoozeChoices().find((x) => x.id === s.id)!.at, me, { updateCard, toast: ui.toast })}>{s.label}</button>
          ))}
        </div>
      )}
      {offer && (
        <div className={styles.cardFoot}>
          <button className={`${styles.cardLink} ${styles.cardLinkStart}`} onClick={allow}>Notify me too</button>
        </div>
      )}
    </div>
  );
}

/* ---------------------------------------------------------------------------
   Location — static or live, with a clear end
--------------------------------------------------------------------------- */

function LocationCard({ message, card, interactive }: { message: Message; card: Of<"location">; interactive: boolean }) {
  const { me, updateCard } = useChat();
  const now = useNow(15000);
  const live = card.live && card.until !== null && now < card.until;
  const mine = message.authorId === me;
  const directions = card.lat !== undefined && card.lng !== undefined ? `${card.lat},${card.lng}` : card.address;
  return (
    <div className={`${styles.card} ${styles.cardFlush}`}>
      <div className={styles.mapFrame}><MiniMap x={card.x} y={card.y} live={live} /></div>
      <div className={styles.cardPad}>
        <h4 className={styles.cardTitle}>{card.place}</h4>
        <p className={styles.cardSub}>
          {card.live ? (live ? <><i className={styles.liveDot} />Live · {relative((card.until ?? now) - now)} left</> : "Live location ended") : card.address}
        </p>
        {live && (
          <p className={styles.locNote}>
            {mine ? "Moves while nod is open." : `Moves while ${userById(message.authorId).name} has nod open.`}
          </p>
        )}
        <div className={styles.cardActions}>
          <a className={styles.pillBtn} href={`https://maps.google.com/?q=${encodeURIComponent(directions)}`} target="_blank" rel="noopener noreferrer">Directions</a>
          {interactive && live && mine && (
            <button className={styles.pillBtn} onClick={() => updateCard(message, (c) => (c.type === "location" ? { ...c, until: Date.now() } : c))}>Stop sharing</button>
          )}
        </div>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------------------
   Event — RSVP and add to calendar (.ics)
--------------------------------------------------------------------------- */

function icsFor(card: Of<"event">) {
  const stamp = (t: number) => new Date(t).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const body = [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//NOD//Prototype//EN", "BEGIN:VEVENT",
    `UID:${uid()}@nod`, `DTSTAMP:${stamp(Date.now())}`, `DTSTART:${stamp(card.startsAt)}`,
    `DTEND:${stamp(card.startsAt + 3_600_000)}`, `SUMMARY:${card.title}`, `LOCATION:${card.place}`,
    "END:VEVENT", "END:VCALENDAR",
  ].join("\r\n");
  return body;
}

/** Builds the file only when asked, so no object URLs pile up per render. */
function downloadIcs(card: Of<"event">) {
  const url = URL.createObjectURL(new Blob([icsFor(card)], { type: "text/calendar" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = `${card.title.replace(/\W+/g, "-").toLowerCase() || "event"}.ics`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function EventCard({ message, card, interactive }: { message: Message; card: Of<"event">; interactive: boolean }) {
  const { me, updateCard } = useChat();
  const now = useNow(15_000);
  const off = !!card.cancelledAt;
  const phase = eventPhase(card, now);
  const over = phase === "over";
  const d = new Date(card.startsAt);
  const counts = (r: Rsvp) => Object.entries(card.rsvps).filter(([, v]) => v === r).map(([k]) => k);
  const choices: { id: Rsvp; label: string }[] = [
    { id: "going", label: "Going" },
    { id: "maybe", label: "Maybe" },
    { id: "no", label: "Can’t" },
  ];
  const going = counts("going").length;
  return (
    <div className={`${styles.card} ${off ? a.cancelled : over ? styles.cardDim : ""}`}>
      <div className={styles.eventHead}>
        <span className={styles.dateTile}>
          <small>{d.toLocaleDateString(undefined, { month: "short" })}</small>
          <b>{d.getDate()}</b>
        </span>
        <div>
          <h4 className={styles.cardTitle}>{card.title}</h4>
          <p className={styles.cardSub}>{d.toLocaleDateString(undefined, { weekday: "long" })} · {clock(card.startsAt)} · {card.place}</p>
        </div>
        {interactive && <CardMore message={message} />}
      </div>
      <CardNotes repeat={off ? undefined : card.repeat} at={card.startsAt} changedAt={off ? undefined : card.changedAt}>
        {off ? <CancelledTag /> : phase === "now" ? <span><IconClock size={13} />On now</span> : null}
      </CardNotes>
      {/* Called off, or over: the answers close and only what came of it is left. */}
      {!off && !over && <div className={styles.rsvp}>
        {choices.map((c) => {
          const who = counts(c.id);
          const on = card.rsvps[me] === c.id;
          return (
            <button
              key={c.id}
              className={on ? styles.rsvpOn : undefined}
              aria-pressed={on}
              disabled={!interactive}
              onClick={() => updateCard(message, (x) => {
                if (x.type !== "event" || x.cancelledAt || eventPhase(x) === "over") return x;
                const rsvps = { ...x.rsvps };
                if (rsvps[me] === c.id) delete rsvps[me]; else rsvps[me] = c.id;
                return { ...x, rsvps };
              })}
            >
              {c.label}<em>{who.length || ""}</em>
            </button>
          );
        })}
      </div>}
      {!off && (
        <div className={styles.cardFoot}>
          <Faces ids={counts("going")} />
          <span>{over ? `Over${going ? ` · ${going} said yes` : ""}` : going ? `${going} going` : "No answers yet"}</span>
          {interactive && !over && (
            <button className={styles.cardLink} onClick={() => downloadIcs(card)}>Add to calendar</button>
          )}
        </div>
      )}
    </div>
  );
}

/* ---------------------------------------------------------------------------
   Payment — requests track who paid; paying needs a confirmation
--------------------------------------------------------------------------- */

/** "2 bills and 1 request": what a payment from Settle up covered. */
function settledText({ bills, requests }: { bills: number; requests: number }) {
  const some = (n: number, one: string) => (n ? `${n} ${one}${n === 1 ? "" : "s"}` : "");
  return [some(bills, "bill"), some(requests, "request")].filter(Boolean).join(" and ");
}

/**
 * Pay a request. Reads the card live, so an amount that changes, or a request
 * that's called off, while Face ID is still scanning is never paid by mistake.
 */
function PayRequestSheet({ message }: { message: Message }) {
  const { state, me, updateCard } = useChat();
  const ui = useChatUi();
  const cancelled = useRef(false);
  const [opened] = useState(message.card);
  const live = state.data.messages[message.chatId]?.find((m) => m.id === message.id) ?? message;
  const card = live.card;
  if (card?.type !== "payment" || opened?.type !== "payment") return null;
  const author = userById(message.authorId);
  const owed = requestOwed(live, me);
  const changed = card.amount !== opened.amount || card.currency !== opened.currency;
  const amount = paymentText(card);
  return (
    <Sheet title="Pay request" onClose={ui.closeSheet} onClosing={() => { cancelled.current = true; }}>
      <div className={styles.accessSheet}>
        <b className={styles.payAmount}>{amount}</b>
        <p>To {author.fullName}{card.note ? ` · ${card.note}` : ""}</p>
        {owed > 0 && !changed ? (
          <ConfirmPay amount={amount} onDone={() => {
            if (cancelled.current) return;
            updateCard(message, (c) => (c.type === "payment" && !c.cancelledAt && !c.paidBy.includes(me) ? { ...c, paidBy: [...c.paidBy, me] } : c));
            ui.closeSheet();
            ui.toast(`Paid ${amount} to ${author.name}`);
          }} />
        ) : (
          <p role="status">{card.cancelledAt ? `${author.name} cancelled this request. Nothing was paid.` : owed ? `${author.name} changed this request. Nothing was paid. Close this to see the new amount.` : "There’s nothing left to pay."}</p>
        )}
        <p className={styles.demoNote}>Demo payments. No real money moves.</p>
      </div>
    </Sheet>
  );
}

function PaymentCard({ message, card, interactive }: { message: Message; card: Of<"payment">; interactive: boolean }) {
  const { me, updateCard, cardOp } = useChat();
  const ui = useChatUi();
  const author = userById(message.authorId);
  const isAuthor = message.authorId === me;

  if (card.mode === "sent") {
    const to = userById(card.from[0]);
    return (
      <div className={`${styles.card} ${styles.payCard}`}>
        <span className={styles.paySent}><IconCheck size={16} /></span>
        <div>
          <p className={styles.cardSub}>{isAuthor ? `You sent ${to.name}` : `${author.name} sent ${card.from[0] === me ? "you" : to.name}`}</p>
          <b className={styles.payAmount}>{paymentText(card)}</b>
          {card.note && <p className={styles.cardSub}>{card.note}</p>}
          {card.settles && card.settles.bills + card.settles.requests > 0 && <p className={styles.cardSub}>Settles {settledText(card.settles)}</p>}
        </div>
      </div>
    );
  }

  if (card.invoice) return <InvoiceCardView message={message} card={card} invoice={card.invoice} interactive={interactive} more={interactive && <CardMore message={message} />} />;

  if (card.cancelledAt) {
    return (
      <div className={`${styles.card} ${a.cancelled}`}>
        <p className={styles.cardKicker}><span><IconMoneyReceive size={14} /> Request</span><CancelledTag /></p>
        <b className={`${styles.payAmount} ${a.struck}`}>{paymentText(card)}</b>
        {card.note && <p className={styles.cardSub}>{card.note}</p>}
        {card.paidBy.length > 0 && <p className={styles.cardSub}>{card.paidBy.length} of {card.from.length} had paid</p>}
      </div>
    );
  }

  const owes = requestOwed(message, me) > 0;
  const left = card.from.length - card.paidBy.length;
  const does = { updateCard, cardOp, toast: ui.toast };

  return (
    <div className={styles.card}>
      <p className={styles.cardKicker}><span><IconMoneyReceive size={14} /> Request</span><span>{card.paidBy.length} of {card.from.length} paid</span>{interactive && <CardMore message={message} />}</p>
      <b className={styles.payAmount}>{paymentText(card)}</b>
      {card.note && <p className={styles.cardSub}>{card.note}</p>}
      <CardNotes repeat={card.repeat} at={card.nextAt} changedAt={card.changedAt} />
      <ul className={styles.payList}>
        {card.from.map((id) => {
          const u = userById(id);
          const paid = card.paidBy.includes(id);
          return (
            <li key={id}>
              <Avatar glyph={initials(u.fullName)} tone={u.tone} photo={u.photo} size={22} shape="circle" />
              <span>{id === me ? "You" : u.name}</span>
              {isAuthor && interactive && !paid
                ? <button className={a.rowBtn} onClick={() => markPaid(message, id, does)} aria-label={`Mark ${u.name} as paid`}>Mark paid</button>
                : <em className={paid ? styles.paidTag : undefined}>{paid ? "Paid" : "Pending"}</em>}
            </li>
          );
        })}
      </ul>
      {interactive && owes && <button className={styles.primaryWide} onClick={() => ui.openSheet(<PayRequestSheet message={message} />)}>Pay {paymentText(card)}</button>}
      {interactive && left > 0 && <NudgeFoot message={message} mine={isAuthor} owes={owes} left={isAuthor ? `${left} still to pay` : ""} onNudge={() => nudge(message, does)} />}
      {isAuthor && left === 0 && <p className={styles.cardSub}><IconCheck size={14} /> Everyone has paid</p>}
    </div>
  );
}

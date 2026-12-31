"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { flow, fromEdge } from "@/lib/chat/layout";
import { chatIdentity, initials } from "@/lib/chat/avatar";
import { billShares, money } from "@/lib/chat/ops";
import { allStops, canEditPlan, costPerPerson, dayLabel, euros, focusDayIndex, planStatus, rangeLabel, timeParts } from "@/lib/chat/plan";
import { netText, openAll } from "@/lib/chat/settle";
import { useChat, userById } from "@/lib/chat/store";
import { tripCountdown, tripLists, tripMoney, tripPhotos, tripPlaces } from "@/lib/chat/trip";
import type { Message, PlanCard, PlanStop } from "@/lib/chat/types";
import Avatar from "./Avatar";
import { IconBack, IconCheck, IconChecklist, IconChevron, IconImage, IconLocation, IconReceipt, IconRoute } from "./Icons";
import { Photo } from "./Media";
import { SettleUpSheet } from "./SettleUp";
import StatusBar from "./StatusBar";
import { reducedMotion, useChatUi, useDialog, useNow } from "./ui";
import a from "./activity.module.css";
import styles from "./chat.module.css";
import c from "./contact.module.css";
import p from "./plans.module.css";
import s from "./trip.module.css";

export { tripOf } from "@/lib/chat/trip";

/**
 * Trip mode: a chat's plan as a page of its own, pushed over the thread. The
 * days and stops, what the bills come to, the places, the photos and the
 * lists, all read live from the chat's messages (lib/chat/trip.ts).
 */

type TripTab = "plan" | "money" | "places" | "photos" | "lists";
const TABS: { id: TripTab; label: string }[] = [
  { id: "plan", label: "Plan" }, { id: "money", label: "Money" }, { id: "places", label: "Places" }, { id: "photos", label: "Photos" }, { id: "lists", label: "Lists" },
];

const LEAVE_MS = 220;
const EDGE = 24;
const directions = (query: string) => `https://maps.google.com/?q=${encodeURIComponent(query)}`;

export function TripPage({ chatId, planMessageId, onClose, onJump }: {
  chatId: string;
  /** The plan's message (tripOf finds it). */
  planMessageId: string;
  onClose: () => void;
  /** Closes the page and scrolls the thread to this message. */
  onJump: (messageId: string) => void;
}) {
  const { state, me, cardOp, updateCard } = useChat();
  const ui = useChatUi();
  const now = useNow(30_000);
  const rootRef = useRef<HTMLDivElement>(null);
  const topRef = useRef<HTMLElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const nameRef = useRef<HTMLHeadingElement>(null);
  const tabsRef = useRef<HTMLDivElement>(null);
  const [tab, setTab] = useState<TripTab>("plan");
  const [leaving, setLeaving] = useState(false);
  const [compact, setCompact] = useState(false);

  const chat = state.data.chats.find((x) => x.id === chatId);
  const messages = useMemo(() => (state.data.messages[chatId] ?? []).filter((m) => !m.deletedAt), [state.data.messages, chatId]);
  const found = messages.find((m) => m.id === planMessageId);
  const plan = found?.card?.type === "plan" ? (found as Message & { card: PlanCard }) : null;

  // Leaves with the same push in reverse, once, however fast the taps.
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const closing = useRef(false);
  const close = (after: () => void = onClose) => {
    if (closing.current) return;
    closing.current = true;
    setLeaving(true);
    timer.current = setTimeout(after, reducedMotion() ? 0 : LEAVE_MS);
  };
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);
  const jump = (id: string) => close(() => onJump(id));

  useDialog(rootRef, () => close());
  useEffect(() => { rootRef.current?.focus({ preventScroll: true }); }, []);

  // The name moves into the top bar once the big one scrolls under it.
  useEffect(() => {
    const root = scrollRef.current;
    const name = nameRef.current;
    if (!root || !name) return;
    const io = new IntersectionObserver(([e]) => setCompact(!e.isIntersecting), { root, rootMargin: `-${topRef.current?.offsetHeight ?? 0}px 0px 0px 0px` });
    io.observe(name);
    return () => io.disconnect();
  }, []);

  // Swipe from the edge to go back, like any pushed screen.
  const drag = useRef<{ x: number; dx: number; t: number } | null>(null);
  const onPointerDown = (e: React.PointerEvent) => {
    const el = rootRef.current;
    if (!el || e.button !== 0 || closing.current || fromEdge(e, el) > EDGE) return;
    e.stopPropagation();
    drag.current = { x: flow() * e.clientX, dx: 0, t: performance.now() };
    el.setPointerCapture(e.pointerId);
    el.style.animation = "none";
    el.style.transition = "none";
  };
  const onPointerMove = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d || !rootRef.current) return;
    d.dx = Math.max(0, flow() * e.clientX - d.x);
    rootRef.current.style.transform = `translateX(${flow() * d.dx}px)`;
  };
  const onPointerUp = () => {
    const d = drag.current;
    const el = rootRef.current;
    drag.current = null;
    if (!d || !el) return;
    const back = d.dx > (el.offsetWidth || 400) * 0.35 || (d.dx / Math.max(1, performance.now() - d.t) > 0.5 && d.dx > 24);
    const ms = reducedMotion() ? 0 : 280;
    el.style.transition = `transform ${ms}ms cubic-bezier(.22, 1, .36, 1)`;
    el.style.transform = back ? `translateX(${flow() * 100}%)` : "";
    if (back) closing.current = true;
    timer.current = setTimeout(back ? onClose : () => { el.style.transition = ""; }, ms);
  };

  // Switching tabs keeps the tab bar where it is instead of jumping back to the top.
  const pick = (next: TripTab) => {
    setTab(next);
    const scroller = scrollRef.current;
    if (!scroller || !tabsRef.current) return;
    const pinnedAt = tabsRef.current.offsetTop - (topRef.current?.offsetHeight ?? 0);
    if (scroller.scrollTop > pinnedAt) scroller.scrollTop = pinnedAt;
  };

  const settle = (userId: string, currency: string) => ui.openSheet(<SettleUpSheet userId={userId} currency={currency} onClose={ui.closeSheet} onToast={ui.toast} />);

  /* ---- Money ---- */

  const cash = useMemo(() => tripMoney(messages, me), [messages, me]);
  const between = useMemo(() => openAll(state.data, me), [state.data, me]);

  const moneyPanel = () => {
    const each = plan ? costPerPerson(plan.card) : 0;
    const open = cash.people.flatMap((id) => between.get(id) ?? []);
    if (!cash.bills.length && !cash.totals.length && !each) {
      return <Empty icon={<IconReceipt size={22} />} title="No bills yet">Split a bill in this chat and it adds up here.</Empty>;
    }
    return (
      <>
        {cash.totals.map((t) => (
          <div key={t.currency} className={s.sums}>
            <div><span>Bills</span><b>{money(t.total, t.currency)}</b></div>
            <div><span>Your share</span><b>{money(t.mine, t.currency)}</b></div>
            <div>
              <span>{t.owe || !t.owed ? "You owe" : "Owed to you"}</span>
              <b style={t.owe ? { color: "var(--warn)" } : undefined}>{money(t.owe || t.owed, t.currency)}</b>
            </div>
          </div>
        ))}
        {each > 0 && <p className={s.note}>The plan’s own costs come to {euros(each)} each.</p>}
        {open.length > 0 && (
          <section className={c.section}>
            <h3 className={c.sectionHead}>Settle up</h3>
            <div className={a.list}>
              {open.map((w) => {
                const u = userById(w.userId);
                return (
                  <button key={`${w.userId}-${w.currency}`} className={a.row} onClick={() => settle(w.userId, w.currency)}>
                    <Avatar glyph={initials(u.fullName)} tone={u.tone} photo={u.photo} size={32} shape="circle" />
                    <span className={a.rowText}><b>{u.name}</b><small>{netText(w)} in all your chats</small></span>
                    <span className={a.actPill}>Settle up</span>
                  </button>
                );
              })}
            </div>
          </section>
        )}
        {cash.bills.length > 0 && (
          <section className={c.section}>
            <h3 className={c.sectionHead}>Bills<em>{cash.bills.length}</em></h3>
            <div className={a.list}>
              {cash.bills.map((m) => (
                <button key={m.id} className={a.row} onClick={() => jump(m.id)}>
                  <span className={a.rowIcon}><IconReceipt size={15} /></span>
                  <span className={a.rowText}>
                    <b>{m.card.merchant}</b>
                    <small>{m.card.paidBy === me ? "You" : userById(m.card.paidBy).name} paid · your share {money(billShares(m.card)[me] ?? 0, m.card.currency)}</small>
                  </span>
                  <span className={a.figure}>{money(m.card.total, m.card.currency)}</span>
                </button>
              ))}
            </div>
          </section>
        )}
      </>
    );
  };

  /* ---- Plan ---- */

  const planPanel = () => {
    if (!plan) return null;
    const status = planStatus(plan.card, now);
    const canEdit = canEditPlan(plan.card, plan.authorId, me);
    const lead = focusDayIndex(plan.card, now);
    const row = (stop: PlanStop) => {
      const isNow = stop.id === status.nowId;
      const isNext = stop.id === status.next?.id && !isNow;
      const t = stop.at === null ? null : timeParts(stop.at);
      return (
        <li key={stop.id} className={`${p.stop} ${stop.doneBy ? p.done : ""} ${isNow || isNext ? p.live : ""}`}>
          <button
            className={p.check}
            role="checkbox"
            aria-checked={!!stop.doneBy}
            aria-label={stop.title}
            disabled={!canEdit}
            onClick={() => cardOp(plan, { kind: "plan.tick", stopId: stop.id, by: stop.doneBy ? null : me })}
          >
            <span className={p.box}>{stop.doneBy && <IconCheck size={12} />}</span>
          </button>
          {t ? <span className={p.time}>{t.main}{t.period && <small>{t.period}</small>}</span> : <span className={`${p.time} ${p.anytime}`}>Anytime</span>}
          <button className={`${p.body} ${p.bodyBtn}`} onClick={() => jump(plan.id)} aria-label={`${stop.title}, show the plan in the chat`}>
            <span className={p.title}>{stop.title}</span>
            {stop.place && <span className={p.place}>{stop.place}</span>}
            {stop.note && <span className={p.note}>{stop.note}</span>}
            {(isNow || isNext || !!stop.cost || !!stop.owner) && (
              <span className={p.facts}>
                {isNow && <b className={p.flagNow}><i />Now</b>}
                {isNext && <b className={p.flag}>Next</b>}
                {!!stop.cost && <span>{euros(stop.cost)} each</span>}
                {stop.owner && <span>{stop.owner === me ? "You’re on it" : `${userById(stop.owner).name} is on it`}</span>}
              </span>
            )}
          </button>
        </li>
      );
    };
    return plan.card.days.map((day, i) => (
      <section key={day.id} className={c.section}>
        <h3 className={c.sectionHead}>
          {plan.card.days.length > 1 ? `Day ${i + 1}` : "The day"}<em>{dayLabel(day.date)}{i === lead && plan.card.days.length > 1 && trip?.on ? " · today" : ""}</em>
        </h3>
        {day.stops.length ? <ul className={s.card}>{day.stops.map(row)}</ul> : <p className={s.note}>Nothing planned yet.</p>}
      </section>
    ));
  };

  /* ---- Places, photos, lists ---- */

  const placesPanel = () => {
    const places = plan ? tripPlaces(messages, plan, now) : [];
    if (!places.length) return <Empty icon={<IconLocation size={22} />} title="No places yet">Stops with a place, and locations shared in this chat, show up here.</Empty>;
    return (
      <ul className={`${c.list} ${c.group}`}>
        {places.map((x) => (
          <li key={x.key} className={s.place}>
            <button className={s.placeMain} onClick={() => jump(x.messageId)} aria-label={`${x.name}, show in chat`}>
              <span className={a.rowIcon}><IconLocation size={15} /></span>
              <span className={a.rowText}><b>{x.name}</b><small>{x.live && <i className={styles.liveDot} />}{x.detail}</small></span>
            </button>
            <a className={styles.pillBtn} href={directions(x.query)} target="_blank" rel="noopener noreferrer" aria-label={`Directions to ${x.name}`}>Directions</a>
          </li>
        ))}
      </ul>
    );
  };

  const photosPanel = () => {
    if (!plan) return null;
    const { photos, during } = tripPhotos(messages, plan.card);
    if (!photos.length) return <Empty icon={<IconImage size={22} />} title="No photos yet">Photos sent in this chat during the trip collect here.</Empty>;
    return (
      <>
        <h3 className={c.sectionHead}>{during ? "From the trip" : "From this chat"}<em>{photos.length}</em></h3>
        <div className={c.grid}>
          {photos.map((x) => (
            <button
              key={`${x.message.id}-${x.a.id}`}
              className={c.tile}
              onClick={() => ui.openMedia(x.message, x.index)}
              aria-label={`Photo from ${x.message.authorId === me ? "you" : userById(x.message.authorId).name}`}
            >
              <Photo a={x.a} className={c.tileImg} />
            </button>
          ))}
        </div>
      </>
    );
  };

  const listsPanel = () => {
    const lists = tripLists(messages);
    if (!lists.length) return <Empty icon={<IconChecklist size={22} />} title="No lists yet">Checklists from this chat, like what to pack, show up here.</Empty>;
    return lists.map((m) => {
      const canEdit = m.card.everyoneCanEdit || m.authorId === me || m.card.editors.includes(me);
      const done = m.card.items.filter((i) => i.doneBy).length;
      return (
        <section key={m.id} className={c.section}>
          <div className={s.listHead}>
            <h3 className={c.sectionHead}>{m.card.title}<em>{done} of {m.card.items.length}</em></h3>
            <button className={c.textBtn} onClick={() => jump(m.id)}>Show in chat</button>
          </div>
          <ul className={s.card}>
            {m.card.items.map((it) => (
              <li key={it.id} className={it.doneBy ? p.done : undefined}>
                <button
                  className={s.item}
                  role="checkbox"
                  aria-checked={!!it.doneBy}
                  disabled={!canEdit}
                  onClick={() => updateCard(m, (x) => (x.type === "checklist"
                    ? { ...x, items: x.items.map((y) => (y.id === it.id ? { ...y, doneBy: y.doneBy ? null : me } : y)) }
                    : x))}
                >
                  <span className={p.box}>{it.doneBy && <IconCheck size={12} />}</span>
                  <span className={p.title}>{it.label}</span>
                </button>
              </li>
            ))}
            {!m.card.items.length && <li className={s.note}>Nothing on the list yet.</li>}
          </ul>
        </section>
      );
    });
  };

  const trip = plan ? tripCountdown(plan.card, now) : null;
  const panels: Record<TripTab, () => ReactNode> = { plan: planPanel, money: moneyPanel, places: placesPanel, photos: photosPanel, lists: listsPanel };
  const going = plan ? Object.entries(plan.card.rsvps).filter(([, r]) => r === "going").map(([id]) => id) : [];
  const stops = plan ? allStops(plan.card) : [];
  const done = stops.filter((x) => x.doneBy).length;
  const title = plan?.card.title ?? "Trip";

  return (
    <div
      ref={rootRef}
      className={`${c.page} ${leaving ? c.leaving : ""}`}
      role="dialog"
      aria-modal="true"
      aria-label={`${title}, trip`}
      tabIndex={-1}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
    >
      <StatusBar />
      <header ref={topRef} className={`${c.top} ${compact ? c.topCompact : ""}`}>
        <button className={`${styles.iconBtn} ${styles.glass}`} onClick={() => close()} aria-label="Back to chat"><IconBack /></button>
        <span className={c.topTitle} aria-hidden={!compact}>{title}</span>
        <span className={c.topSpacer} />
      </header>

      <div ref={scrollRef} className={c.scroll}>
        <div className={s.hero}>
          <h2 ref={nameRef} className={s.name}>{title}</h2>
          {plan && trip && (
            <>
              <p className={s.dates}>{rangeLabel(plan.card.days)}{chat ? ` · ${chatIdentity(chat, me, userById).label}` : ""}</p>
              <p className={`${s.count} ${trip.on ? s.countOn : ""}`}>{trip.on && <i aria-hidden="true" />}{trip.text}</p>
              <div className={s.facts}>
                {going.length > 0 && (
                  <span className={s.faces}>
                    {going.slice(0, 5).map((id) => {
                      const u = userById(id);
                      return <span key={id}><Avatar glyph={initials(u.fullName)} tone={u.tone} photo={u.photo} size={24} shape="circle" /></span>;
                    })}
                    <em>{going.length} going</em>
                  </span>
                )}
                <span>{done} of {stops.length} {stops.length === 1 ? "stop" : "stops"} done</span>
              </div>
            </>
          )}
        </div>

        {!plan ? (
          <Empty icon={<IconRoute size={22} />} title="This plan is gone">It was deleted from the chat.</Empty>
        ) : (
          <>
            <div ref={tabsRef} />
            <section className={c.tabbed} aria-label="The trip">
              <div className={c.stick}>
                <div className={c.tabs} role="tablist" aria-label="Trip" style={{ ["--n" as string]: TABS.length }}>
                  <span className={c.lens} style={{ transform: `translateX(calc(${TABS.findIndex((t) => t.id === tab) * 100}% * var(--flow, 1)))` }} aria-hidden="true" />
                  {TABS.map((t) => (
                    <button
                      key={t.id}
                      id={`trip-tab-${t.id}`}
                      role="tab"
                      aria-selected={t.id === tab}
                      aria-controls="trip-panel"
                      className={t.id === tab ? c.tabOn : undefined}
                      onClick={() => pick(t.id)}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
              </div>
              <div key={tab} id="trip-panel" className={c.panel} role="tabpanel" aria-labelledby={`trip-tab-${tab}`}>
                {panels[tab]()}
              </div>
            </section>
            {tab === "plan" && (
              <button className={s.openPlan} onClick={() => jump(plan.id)}>
                <IconRoute size={18} /><span>Show the plan in the chat</span><IconChevron size={14} />
              </button>
            )}
          </>
        )}
      </div>
    </div>
  );
}

export default TripPage;

function Empty({ icon, title, children }: { icon: ReactNode; title: string; children: ReactNode }) {
  return (
    <div className={c.empty}>
      <span className={c.emptyIcon}>{icon}</span>
      <b>{title}</b>
      <p>{children}</p>
    </div>
  );
}

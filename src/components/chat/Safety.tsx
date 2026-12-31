"use client";

import { useMemo, useState } from "react";
import { accountIds, removeAccount } from "@/lib/chat/account";
import { chatIdentity, initials } from "@/lib/chat/avatar";
import { goToChat } from "@/lib/chat/goto";
import { adminIds, handOver, isGroupChat, removeMember } from "@/lib/chat/groups";
import { LICENCES, MIT_TEXT, PRIVACY, TERMS, type LegalDoc } from "@/lib/chat/legal";
import { deletePerson, formatPhone } from "@/lib/chat/people";
import { block, report, REPORT_REASONS, unblock, useBlocked, type ReportReason, type ReportTarget } from "@/lib/chat/safety";
import { netText, useOpenWith } from "@/lib/chat/settle";
import { useChat, userById } from "@/lib/chat/store";
import type { Chat } from "@/lib/chat/types";
import Avatar from "./Avatar";
import {
  IconAlert, IconBlock, IconCheck, IconChevron, IconClose, IconFlag, IconInfo, IconMessage, IconSettings, IconWallet,
} from "./Icons";
import { Group, Row, SubPage } from "./Settings";
import { SettleUpSheet } from "./SettleUp";
import { ConfirmAlert, Sheet, Toggle } from "./ui";
import styles from "./chat.module.css";
import a from "./account.module.css";
import s from "./safety.module.css";

type Toast = (text: string, actions?: { label: string; run: () => void }[]) => void;

/* ===========================================================================
   Reporting
   =========================================================================== */

/**
 * What's wrong, then anything to add. A report never tells the other side; it
 * can block them (or leave the group) in the same go, since that's what most
 * people want next.
 */
export function ReportSheet({ target, onClose, onToast, onLeave }: {
  target: ReportTarget;
  onClose: () => void;
  onToast: Toast;
  /** Groups: leaving it as part of the report. */
  onLeave?: () => void;
}) {
  const { me } = useChat();
  const blocked = useBlocked(me);
  const [reason, setReason] = useState<ReportReason | null>(null);
  const [note, setNote] = useState("");
  const [also, setAlso] = useState(false);
  const who = target.kind === "group" ? null : userById(target.userId);
  const what = target.kind === "group" ? target.name : target.kind === "person" ? who!.name : "this message";
  const chosen = REPORT_REASONS.find((r) => r.id === reason);
  const canBlock = !!who && blocked[who.id] === undefined;
  const send = () => {
    report(me, { target, reason: reason!, note: note.trim() });
    if (also && who) block(me, who.id);
    if (also && !who) onLeave?.();
    onToast(also && who ? `Reported. ${who.name} is blocked.` : "Reported. Thank you, we’ll look at it.");
  };
  return (
    <Sheet
      title={chosen ? chosen.label : `Report ${what}`}
      onClose={onClose}
      onStepBack={chosen ? () => setReason(null) : undefined}
      action={chosen ? { label: "Send", disabled: reason === "other" && !note.trim(), onClick: send } : undefined}
    >
      {!chosen ? (
        <>
          {target.kind === "message" && (
            <div className={s.reported}><small>{who!.name} wrote</small><span>{target.text}</span></div>
          )}
          <p className={styles.sheetLabel}>What’s wrong?</p>
          <div className={styles.listGroup}>
            {REPORT_REASONS.map((r) => (
              <button key={r.id} className={styles.contactRow} onClick={() => setReason(r.id)}>
                <span className={styles.contactText}><b>{r.label}</b><small>{r.sub}</small></span>
                <IconChevron size={14} />
              </button>
            ))}
          </div>
          <p className={styles.sheetNote}>{target.kind === "group" ? "Nobody in the group is told." : `${who!.name} isn’t told.`}</p>
        </>
      ) : (
        <>
          {reason === "danger" && (
            <p className={s.urgent}><IconAlert size={18} /><span>If someone is in danger right now, call your local emergency number first.</span></p>
          )}
          <p className={styles.sheetLabel}>{reason === "other" ? "What happened?" : "Anything to add? (optional)"}</p>
          <textarea className={`${styles.plainInput} ${s.note}`} rows={4} value={note} onChange={(e) => setNote(e.target.value.slice(0, 500))} placeholder="Say what happened, in your own words" data-autofocus aria-label="What happened" />
          {(canBlock || (!who && onLeave)) && (
            <div className={styles.listGroup}>
              <div className={styles.contactRow}>
                <span className={styles.contactText}>
                  <b>{who ? `Also block ${who.name}` : "Also leave the group"}</b>
                  <small>{who ? "They can’t message you any more" : "You won’t see it any more"}</small>
                </span>
                <Toggle on={also} onChange={setAlso} label={who ? `Also block ${who.name}` : "Also leave the group"} />
              </div>
            </div>
          )}
          <p className={styles.sheetNote}>
            {target.kind === "message" ? "A copy of this message goes to the nod team, nothing else from the chat." : "The nod team gets your report. Your messages stay private."}
          </p>
          <p className={styles.demoNote}>Demo only: nothing is sent.</p>
        </>
      )}
    </Sheet>
  );
}

/* ===========================================================================
   Blocking
   =========================================================================== */

export function BlockAlert({ userId, onClose, onToast }: { userId: string; onClose: () => void; onToast: Toast }) {
  const { me } = useChat();
  const p = userById(userId);
  return (
    <ConfirmAlert
      title={`Block ${p.name}?`}
      body={`${p.name} can’t message you or invite you to groups. In groups you share, their messages are folded away. ${p.name} isn’t told.`}
      confirm="Block"
      onConfirm={() => { block(me, userId); onToast(`${p.name} is blocked.`, [{ label: "Undo", run: () => unblock(me, userId) }]); }}
      onClose={onClose}
    />
  );
}

/** In place of the composer, in the chat with someone you blocked. */
export function BlockedBar({ userId, onToast }: { userId: string; onToast: Toast }) {
  const { me } = useChat();
  const p = userById(userId);
  return (
    <div className={`${s.blockedBar} ${styles.glassStrong}`}>
      <span>You blocked {p.name}</span>
      <button onClick={() => { unblock(me, userId); onToast(`${p.name} is unblocked.`); }}>Unblock</button>
    </div>
  );
}

/** A blocked person's messages in a shared group: one quiet line for the run, until you ask to see them. */
export function FoldedMessages({ count, onShow }: { count: number; onShow: () => void }) {
  return (
    <button className={s.folded} onClick={onShow}>
      <IconBlock size={14} />
      <span>{count === 1 ? "Message" : `${count} messages`} from someone you blocked · <b>Show</b></span>
    </button>
  );
}

export function BlockedPage({ leaving, onBack, onToast }: { leaving: boolean; onBack: () => void; onToast: Toast }) {
  const { me } = useChat();
  const blocked = useBlocked(me);
  const ids = Object.keys(blocked).sort((x, y) => blocked[y] - blocked[x]);
  return (
    <SubPage title="Blocked people" onBack={onBack} leaving={leaving}>
      <Group note="People you block can’t message you or invite you to groups, and aren’t told. To block someone, open their page from a chat.">
        {ids.length ? ids.map((id) => {
          const p = userById(id);
          return (
            <Row
              key={id}
              icon={<Avatar glyph={initials(p.fullName)} tone={p.tone} photo={p.photo} size={36} shape="circle" />}
              title={p.fullName}
              sub={`Blocked ${new Date(blocked[id]).toLocaleDateString(undefined, { day: "numeric", month: "long" })}`}
              trailing={<button className={a.pill} onClick={() => { unblock(me, id); onToast(`${p.name} is unblocked.`); }}>Unblock</button>}
            />
          );
        }) : <Row title="Nobody" sub="You haven’t blocked anyone" />}
      </Group>
    </SubPage>
  );
}

/* ===========================================================================
   A person: message them, what's between you, block and report
   =========================================================================== */

const bodyOf = (n: number) => `${n} ${n === 1 ? "group" : "groups"} in common`;

/** What you can do about someone: under their contact page in a direct chat, and in their sheet from a group. */
export function PersonActions({ userId, onToast, onSettle, onReport, onBlock }: {
  userId: string; onToast: Toast; onSettle: () => void; onReport: () => void; onBlock: () => void;
}) {
  const { me } = useChat();
  const blocked = useBlocked(me)[userId] !== undefined;
  const open = useOpenWith(userId);
  const p = userById(userId);
  return (
    <>
      {open.length > 0 && (
        <div className={styles.listGroup}>
          <button className={`${styles.contactRow} ${s.listAction}`} onClick={onSettle}>
            <IconWallet size={20} />
            <span>Settle up</span>
            <small>{open.map((w) => netText(w)).join(" · ")}</small>
            <IconChevron size={14} />
          </button>
        </div>
      )}
      <div className={styles.listGroup}>
        <button className={`${styles.contactRow} ${s.listAction}`} data-danger="" onClick={() => (blocked ? (unblock(me, userId), onToast(`${p.name} is unblocked.`)) : onBlock())}>
          <IconBlock size={20} /><span>{blocked ? `Unblock ${p.name}` : `Block ${p.name}`}</span>
        </button>
        <button className={`${styles.contactRow} ${s.listAction}`} data-danger="" onClick={onReport}>
          <IconFlag size={20} /><span>Report {p.name}</span>
        </button>
      </div>
    </>
  );
}

/** Someone from a group, tapped: who they are and a way to write to them. */
export function PersonSheet({ userId, onClose, onToast, openSheet, onRoles }: {
  userId: string;
  onClose: () => void;
  onToast: Toast;
  /** Replaces this sheet with another. */
  openSheet: (node: React.ReactNode) => void;
  /** For people who manage the group: their roles, and removing them. */
  onRoles?: () => void;
}) {
  const { state, me, openDm, isOnline } = useChat();
  const p = userById(userId);
  const shared = useMemo(
    () => state.data.chats.filter((c) => isGroupChat(c) && !c.removedAt && c.memberIds.includes(me) && c.memberIds.includes(userId)),
    [state.data.chats, me, userId],
  );
  return (
    <Sheet title={p.name} onClose={onClose}>
      {(close) => (
        <>
          <div className={s.personHead}>
            <Avatar glyph={initials(p.fullName)} tone={p.tone} photo={p.photo} size={80} shape="circle" online={isOnline(userId)} />
            <b>{p.fullName}</b>
            <small>{[p.username && `@${p.username}`, isOnline(userId) ? "Active now" : null, shared.length ? bodyOf(shared.length) : null].filter(Boolean).join(" · ")}</small>
            {p.bio && <p>{p.bio}</p>}
          </div>
          {!p.deleted && (
            <div className={s.personMain}>
              <button onClick={() => close(() => goToChat(openDm(userId).id))}><IconMessage size={22} />Message</button>
              {onRoles && <button onClick={() => close(onRoles)}><IconSettings size={22} />Roles</button>}
            </div>
          )}
          {shared.length > 1 && (
            <>
              <p className={styles.sheetLabel}>Groups in common</p>
              <div className={styles.listGroup}>
                {shared.map((c) => {
                  const id = chatIdentity(c, me, userById);
                  return (
                    <button key={c.id} className={styles.contactRow} onClick={() => close(() => goToChat(c.id))}>
                      <Avatar glyph={id.glyph} tone={id.tone} photo={id.photo} size={36} />
                      <span className={styles.contactText}><b>{id.label}</b><small>{c.memberIds.length} people</small></span>
                      <IconChevron size={14} />
                    </button>
                  );
                })}
              </div>
            </>
          )}
          {!p.deleted && (
            <PersonActions
              userId={userId}
              onToast={onToast}
              onSettle={() => close(() => openSheet(<SettleUpSheet userId={userId} onClose={onClose} onToast={onToast} />))}
              onBlock={() => close(() => openSheet(<BlockAlert userId={userId} onClose={onClose} onToast={onToast} />))}
              onReport={() => close(() => openSheet(<ReportSheet target={{ kind: "person", userId }} onClose={onClose} onToast={onToast} />))}
            />
          )}
        </>
      )}
    </Sheet>
  );
}

/* ===========================================================================
   Deleting an account
   =========================================================================== */

/** Says exactly what goes and what stays, hands groups over, then asks once more. */
export function DeleteAccountPage({ leaving, onBack, onToast }: { leaving: boolean; onBack: () => void; onToast: Toast }) {
  const { state, me, setMe, updateGroup } = useChat();
  const user = userById(me);
  const [asking, setAsking] = useState(false);
  const [choosing, setChoosing] = useState<Chat | null>(null);
  const [heirs, setHeirs] = useState<Record<string, string>>({});
  const mine = state.data.chats.filter((c) => isGroupChat(c) && !c.removedAt && c.memberIds.includes(me));
  // Groups that would be left without anyone in charge.
  const alone = mine.filter((c) => c.memberIds.length > 1 && adminIds(c).every((id) => id === me));
  const heirOf = (c: Chat) => heirs[c.id] ?? c.memberIds.find((id) => id !== me)!;

  const go = () => {
    const name = user.fullName;
    for (const c of mine) updateGroup(c.id, (x) => removeMember(alone.includes(c) ? handOver(x, heirOf(c)) : x, me));
    deletePerson(me);
    // Their own settings, Mind and lists on this phone.
    try {
      Object.keys(localStorage).filter((k) => k.startsWith("nod.") && k.endsWith(`.${me}`)).forEach((k) => localStorage.removeItem(k));
      const minds = JSON.parse(localStorage.getItem("nod.mind.v3") ?? "{}");
      delete minds[me];
      localStorage.setItem("nod.mind.v3", JSON.stringify(minds));
      sessionStorage.removeItem("nod.chat.me");
    } catch { /* storage blocked */ }
    removeAccount(me);
    const next = accountIds()[0];
    if (next) { setMe(next); onToast(`${name}’s account is deleted`); }
  };

  return (
    <SubPage title="Delete account" onBack={onBack} leaving={leaving}>
      <Group label="What goes">
        <ul className={s.goes}>
          {["Your profile, username and number", "Your Mind, with everything saved in it", "What you published on Explore", "Your Dashboard, lists and settings"].map((t) => (
            <li key={t} data-goes=""><IconClose size={18} />{t}</li>
          ))}
        </ul>
      </Group>
      <Group label="What stays">
        <ul className={s.goes}>
          <li><IconCheck size={18} />Messages you sent, for the people you sent them to. They come from “Deleted account”.</li>
          <li><IconCheck size={18} />Bills and requests you’re part of, so nobody loses track of what’s owed.</li>
        </ul>
      </Group>
      {alone.length > 0 && (
        <Group label="Your groups" note="You’re the only admin here, so someone takes over.">
          {alone.map((c) => (
            <Row
              key={c.id}
              icon={<Avatar glyph={initials(c.name)} tone={c.tone ?? "graphite"} photo={c.photo} size={32} />}
              title={c.name}
              sub={`${userById(heirOf(c)).fullName} becomes admin`}
              onClick={() => setChoosing(c)}
              trailing={<span className={a.switch}>Change</span>}
            />
          ))}
        </Group>
      )}
      <p className={s.inlineNote}>Only want a break? Log out instead: everything stays as it is until you’re back.</p>
      <button className={`${styles.primaryWide} ${a.dangerBtn} ${s.pageBtn}`} onClick={() => setAsking(true)}>Delete my account</button>

      {choosing && (
        <Sheet title={`Who runs ${choosing.name}?`} onClose={() => setChoosing(null)}>
          {(close) => (
            <div className={styles.listGroup}>
              {choosing.memberIds.filter((id) => id !== me).map((id) => {
                const p = userById(id);
                const on = heirOf(choosing) === id;
                return (
                  <button key={id} className={styles.contactRow} aria-pressed={on} onClick={() => { setHeirs((h) => ({ ...h, [choosing.id]: id })); close(); }}>
                    <Avatar glyph={initials(p.fullName)} tone={p.tone} photo={p.photo} size={36} shape="circle" />
                    <span className={styles.contactText}><b>{p.fullName}</b></span>
                    <span className={`${styles.pickCircle} ${on ? styles.pickOn : ""}`}>{on && <IconCheck size={12} />}</span>
                  </button>
                );
              })}
            </div>
          )}
        </Sheet>
      )}
      {asking && (
        <ConfirmAlert
          title="Delete your account?"
          body={`${user.fullName}${user.phone && user.fullName !== formatPhone(user.phone) ? `, ${formatPhone(user.phone)}` : ""}. This can’t be undone.`}
          confirm="Delete account"
          onConfirm={go}
          onClose={() => setAsking(false)}
        />
      )}
    </SubPage>
  );
}

/* ===========================================================================
   Terms, privacy, licences
   =========================================================================== */

export type LegalId = "terms" | "privacy" | "licences";

function Draft() {
  return <p className={s.draft}><IconInfo size={16} /><span>Draft. A lawyer still has to check this, and the parts in [brackets] need the company’s details.</span></p>;
}

function Doc({ doc }: { doc: LegalDoc }) {
  return (
    <article className={s.legal}>
      <header><p>{doc.lead}</p></header>
      {doc.sections.map((x) => (
        <section key={x.title}>
          <h3>{x.title}</h3>
          {x.text.map((t) => <p key={t}>{t}</p>)}
        </section>
      ))}
    </article>
  );
}

const LEGAL_TITLES: Record<LegalId, string> = { terms: TERMS.title, privacy: PRIVACY.title, licences: "Licences" };

export function LegalPage({ id, leaving, onBack }: { id: LegalId; leaving: boolean; onBack: () => void }) {
  return (
    <SubPage title={LEGAL_TITLES[id]} onBack={onBack} leaving={leaving}>
      {id === "licences" ? (
        <>
          <Group note="nod is built with the work of these people. Thank you.">
            {LICENCES.map((l) => (
              <div key={l.name} className={`${a.row} ${s.licence}`}><b>{l.name}{l.version && ` ${l.version}`}</b><small>{l.licence} · {l.by}</small></div>
            ))}
          </Group>
          <Group label="The MIT licence"><p className={s.licenceText}>{MIT_TEXT}</p></Group>
        </>
      ) : <><Draft /><Doc doc={id === "terms" ? TERMS : PRIVACY} /></>}
    </SubPage>
  );
}

/** The same, over the welcome screens, before there's an account. */
export function LegalSheet({ id, onClose }: { id: "terms" | "privacy"; onClose: () => void }) {
  return <Sheet solid title={LEGAL_TITLES[id]} onClose={onClose}><Draft /><Doc doc={id === "terms" ? TERMS : PRIVACY} /></Sheet>;
}


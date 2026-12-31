"use client";

import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { chatIdentity, initials } from "@/lib/chat/avatar";
import { Emoji, emojify } from "@/lib/chat/emoji";
import { collectionItems, isUnassigned, patchBlock, startShareDraft, UNASSIGNED, useMind, type Block, type Mind, type ShareRole, type Sharing } from "@/lib/chat/mind";
import { allPeople, usePeopleVersion } from "@/lib/chat/people";
import {
  accessOf, answerRequest, audienceLabel, cloneCollection, copyAllowed, copyIn, copyItem, grant, refOf, requestAccess, setRole as setPersonRole,
  resolveShare, shareLink, shareName, sharingOf, updateSharing, withdrawRequest,
  type Access, type Shared, type ShareRef,
} from "@/lib/chat/share";
import { useChat, userById } from "@/lib/chat/store";
import type { Card, Chat, Message } from "@/lib/chat/types";
import Avatar from "./Avatar";
import { IconBack, IconCheck, IconChevron, IconClose, IconCopy, IconEdit, IconFilter, IconGlobe, IconLink, IconMail, IconPadlock, IconMessage, IconSearch, IconShare } from "./Icons";
import { BlockEditor, KIND_EMOJI, MindEditor, toggleItem } from "./Mind";
import { LoadFailed, SharedSkeleton, useFirstLoad } from "./Loading";
import { BlockView, KIND_LABEL, toneFor } from "./MindBlocks";
import { FilterBar, FilterMenu, isFiltering, NO_FILTER, passes, type MindFilter } from "./MindFilter";
import { ConfirmAlert, Segmented, Sheet, Toggle, useChatUi, useNow, pressed } from "./ui";
import { ItemThumb, itemLine, itemTitle } from "./ItemThumb";
import styles from "./chat.module.css";
import x from "./explore.module.css";
import sh from "./share.module.css";
import { useGlide } from "./useGlide";

/**
 * Sharing from Mind, Drive-style: the share sheet (people, each who can view
 * or edit, or anyone with the link, and whether they may make a copy), the
 * send sheet that puts it in a chat, the card it becomes there, and what the
 * people it's shared with open: the collection's page or the item's sheet.
 */

type MindCard = Extract<Card, { type: "mind" }>;

const ROLES: { id: ShareRole; label: string }[] = [{ id: "view", label: "Can view" }, { id: "edit", label: "Can edit" }];
const roleLabel = (a: Access) => (a === "owner" ? "Yours" : a === "edit" ? "Can edit" : a === "view" ? "Can view" : "No access");
/** "Alae’s", or "your" for your own. */
const possessive = (owner: string, me: string) => (owner === me ? "your" : `${userById(owner).name}’s`);
/** The best name sharing has for someone (see shareName). */
const nameOf = (id: string) => shareName(id).name;

/** Someone in Mind's sharing: their face if they're a contact, else a silhouette. */
export function PersonAvatar({ id, size }: { id: string; size: number }) {
  const u = userById(id);
  return shareName(id).known
    ? <Avatar glyph={initials(u.fullName)} tone={u.tone} photo={u.photo} size={size} shape="circle" />
    : <Avatar glyph="" tone="graphite" size={size} shape="circle" />;
}

/** What a share is: its icon, its name, its kind, what's in it. */
function describe(s: Shared) {
  if (s.block) return { emoji: KIND_EMOJI[s.block.kind] ?? "📌", title: s.block.title || KIND_LABEL[s.block.kind], kind: KIND_LABEL[s.block.kind], meta: `In ${s.collection.emoji} ${s.collection.name}` };
  const items = collectionItems(s.mind, s.collection).length;
    return {
    emoji: s.collection.emoji, title: s.collection.name, kind: "Collection",
    meta: `${items} ${items === 1 ? "item" : "items"}`,
  };
}

/** Two choices in a pill, small enough to sit at the end of a row. */
function MiniRole({ value, onChange, label }: { value: ShareRole; onChange: (r: ShareRole) => void; label: string }) {
  return (
    <span className={sh.mini} role="radiogroup" aria-label={label}>
      {(["view", "edit"] as const).map((r) => (
        <button key={r} type="button" role="radio" aria-checked={value === r} className={value === r ? sh.miniOn : undefined} onClick={() => onChange(r)}>
          {r === "view" ? "View" : "Edit"}
        </button>
      ))}
    </span>
  );
}

/* ===========================================================================
   The share sheet: who has access, and how
   =========================================================================== */

/**
 * Like Drive's share dialog. Add people by name, @username, number or email,
 * each able to view or edit; or open it to anyone with the link. Requests
 * from people who asked for access wait at the top. Then copy the link, or
 * send it in a chat.
 */
export function ShareSheet({ share, onClose, onSend }: { share: ShareRef; onClose: () => void; onSend: () => void }) {
  usePeopleVersion();
  const { mind } = useMind(share.owner);
  const [q, setQ] = useState("");
  const [role, setRole] = useState<ShareRole>("view");
  const [copied, setCopied] = useState(false);
  // Allowing someone who isn't a contact: one confirm first.
  const [allowing, setAllowing] = useState<{ userId: string; role: ShareRole } | null>(null);
  const s = resolveShare(mind, share);
  if (!s) return null;
  const sharing = sharingOf(s);
  const what = describe(s);
  const set = (fn: (v: Sharing) => Sharing) => updateSharing(share, fn);

  const query = q.trim().toLowerCase().replace(/^@/, "");
  const digits = (v: string) => v.replace(/\D/g, "");
  const found = query ? allPeople().filter((u) => u.id !== share.owner && !sharing.people[u.id] && (
    u.fullName.toLowerCase().includes(query) || (u.username ?? "").toLowerCase().includes(query)
    || (digits(query).length >= 3 && digits(u.phone ?? "").includes(digits(query)))
  )).slice(0, 5) : [];
  const email = /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(q.trim()) && !sharing.emails[q.trim().toLowerCase()] ? q.trim().toLowerCase() : null;
  const setPerson = (id: string, r: ShareRole | null) => setPersonRole(share, id, r);
  const setEmail = (e: string, r: ShareRole | null) => set((v) => {
    const emails = { ...v.emails };
    if (r) emails[e] = r; else delete emails[e];
    return { ...v, emails };
  });
  const copyLink = async () => {
    try { await navigator.clipboard.writeText(shareLink(share)); } catch { return; }
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  };
  const people = Object.entries(sharing.people).sort(([a], [b]) => nameOf(a).localeCompare(nameOf(b)));
  const emails = Object.entries(sharing.emails);
  const owner = userById(share.owner);

  return (
    <>
    <Sheet title="Share" onClose={onClose} action={{ label: "Done", onClick: () => {} }}>
      {(close) => (
        <>
          <div className={sh.what}>
            <span className={sh.whatIcon} style={{ ["--tone" as string]: s.collection.tone }}><Emoji char={what.emoji} /></span>
            <span className={sh.whatText}><b>{what.title}</b><small>{what.kind} · {what.meta}</small></span>
          </div>

          <div className={sh.field}>
            <IconSearch size={18} />
            <input
              data-autofocus
              value={q}
              onChange={(e) => setQ(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter" && email) { setEmail(email, role); setQ(""); } }}
              placeholder="Name, @username or email"
              aria-label="Add people"
              autoComplete="off"
            />
            {q && <button type="button" className={sh.clear} onClick={() => setQ("")} aria-label="Clear"><IconClose size={12} /></button>}
          </div>
          {(found.length > 0 || email) && (
            <div className={sh.list}>
              {found.map((u) => (
                <button key={u.id} type="button" className={sh.row} onClick={() => { setPerson(u.id, role); setQ(""); }}>
                  <Avatar glyph={initials(u.fullName)} tone={u.tone} photo={u.photo} size={34} shape="circle" />
                  <span className={sh.rowText}><b>{u.fullName}</b><small>{u.username ? `@${u.username}` : "On nod"}</small></span>
                  <span className={sh.addPill}>Add</span>
                </button>
              ))}
              {email && (
                <button type="button" className={sh.row} onClick={() => { setEmail(email, role); setQ(""); }}>
                  <span className={sh.mailIcon}><IconMail size={17} /></span>
                  <span className={sh.rowText}><b>{email}</b><small>Not on nod yet. They get access when they join.</small></span>
                  <span className={sh.addPill}>Invite</span>
                </button>
              )}
              <div className={sh.addAs}><span>They can</span><Segmented value={role} options={ROLES} onChange={setRole} /></div>
            </div>
          )}

          {sharing.requests.length > 0 && (
            <>
              <p className={styles.sheetLabel}>Asking for access</p>
              <div className={sh.list}>
                {sharing.requests.map((r) => {
                  // Someone we can't name says so plainly, instead of a friendly placeholder.
                  const who = shareName(r.userId);
                  const wants = `Wants to ${r.role === "edit" ? "edit" : "view"}`;
                  return (
                    <div key={r.userId} className={sh.row}>
                      <PersonAvatar id={r.userId} size={34} />
                      <span className={sh.rowText}>
                        <b>{who.known || who.handle ? who.name : "Someone not in your contacts"}</b>
                        <small>{who.known ? wants : `${wants} · ${who.handle ? "Not in your contacts" : "You can’t see who this is yet"}`}</small>
                      </span>
                      <button type="button" className={sh.quiet} onClick={() => answerRequest(share, r.userId, false)}>Decline</button>
                      <button type="button" className={sh.addPill} onClick={() => (who.known ? answerRequest(share, r.userId, true) : setAllowing({ userId: r.userId, role: r.role }))}>
                        {who.known ? "Allow" : "Allow…"}
                      </button>
                    </div>
                  );
                })}
              </div>
            </>
          )}

          <p className={styles.sheetLabel}>People with access</p>
          <div className={sh.list}>
            <div className={sh.row}>
              <Avatar glyph={initials(owner.fullName)} tone={owner.tone} photo={owner.photo} size={34} shape="circle" />
              <span className={sh.rowText}><b>{owner.fullName} (you)</b><small>{owner.username ? `@${owner.username}` : "Owner"}</small></span>
              <span className={sh.ownerTag}>Owner</span>
            </div>
            {people.map(([id, r]) => {
              const who = shareName(id);
              return (
                <div key={id} className={sh.row}>
                  <PersonAvatar id={id} size={34} />
                  <span className={sh.rowText}><b>{who.name}</b><small>{who.handle ? "Not in your contacts" : r === "edit" ? "Can edit" : "Can view"}</small></span>
                  <MiniRole value={r} onChange={(v) => setPerson(id, v)} label={`What ${who.name} can do`} />
                  <button type="button" className={sh.remove} onClick={() => setPerson(id, null)} aria-label={`Remove ${who.name}`}><IconClose size={12} /></button>
                </div>
              );
            })}
            {emails.map(([e, r]) => (
              <div key={e} className={sh.row}>
                <span className={sh.mailIcon}><IconMail size={17} /></span>
                <span className={sh.rowText}><b>{e}</b><small>Invited · not on nod yet</small></span>
                <MiniRole value={r} onChange={(v) => setEmail(e, v)} label={`What ${e} can do`} />
                <button type="button" className={sh.remove} onClick={() => setEmail(e, null)} aria-label={`Remove ${e}`}><IconClose size={12} /></button>
              </div>
            ))}
          </div>

          <p className={styles.sheetLabel}>General access</p>
          {/* Two rows to pick from, as iOS lists a choice: the icon and a tick mark the one that's on. */}
          <div className={sh.accessList} role="radiogroup" aria-label="General access">
            {([
              { id: "off", icon: <IconPadlock size={17} />, title: "Restricted", note: "Only people with access. Others who get the link can ask you." },
              { id: "on", icon: <IconGlobe size={17} />, title: "Anyone with the link", note: "Anyone on nod, including everyone in a chat you send it to." },
            ] as const).map((o) => {
              const on = (sharing.link === "off") === (o.id === "off");
              return (
                <div key={o.id} className={sh.accessOpt}>
                  <button
                    type="button"
                    role="radio"
                    aria-checked={on}
                    className={`${sh.accessPick} ${on ? sh.accessOn : ""}`}
                    onClick={() => set((s0) => ({ ...s0, link: o.id === "off" ? "off" : s0.link === "off" ? "view" : s0.link }))}
                  >
                    <span className={sh.accessIcon}>{o.icon}</span>
                    <span className={sh.rowText}><b>{o.title}</b><small>{o.note}</small></span>
                    <span className={sh.accessTick} aria-hidden="true">{on && <IconCheck size={17} />}</span>
                  </button>
                  {o.id === "on" && sharing.link !== "off" && (
                    <div className={sh.accessRole}>
                      <span>They can</span>
                      <MiniRole value={sharing.link} onChange={(v) => set((s0) => ({ ...s0, link: v }))} label="What anyone with the link can do" />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
          <div className={styles.mindField}>
            <span>{s.block ? "Let people save a copy" : "Let people make a copy"}</span>
            <Toggle on={sharing.copy} onChange={(v) => set((s0) => ({ ...s0, copy: v }))} label="Let people make a copy" />
          </div>

          <div className={sh.buttons}>
            <button type="button" className={sh.btn} onClick={() => { void copyLink(); }}>
              {copied ? <IconCheck size={17} /> : <IconLink size={17} />}{copied ? "Link copied" : "Copy link"}
            </button>
            <button type="button" className={`${sh.btn} ${sh.btnPrimary}`} onClick={() => close(onSend)}>
              <IconMessage size={17} />Send to a chat
            </button>
          </div>
        </>
      )}
    </Sheet>
    {allowing && (() => {
      const who = shareName(allowing.userId);
      return (
        <ConfirmAlert
          title={who.handle ? `Allow ${who.name}?` : "Allow someone you can’t see?"}
          body={`${who.handle ? "They’re not in your contacts. " : ""}They’ll be able to ${allowing.role === "edit" ? "edit" : "view"} “${what.title}”. You can remove them later.`}
          confirm="Allow"
          danger={false}
          onConfirm={() => answerRequest(share, allowing.userId, true)}
          onClose={() => setAllowing(null)}
        />
      );
    })()}
    </>
  );
}

/* ===========================================================================
   Sending it into a chat
   =========================================================================== */

/**
 * Pick a chat (most recent first), add a line if you like, and send. Anyone
 * in that chat who couldn't open it yet gets access as you choose, the way
 * Drive asks "give access?" when you share a link with someone who has none.
 */
export function SendSheet({ share, onClose, onSent }: { share: ShareRef; onClose: () => void; onSent: (text: string) => void }) {
  const { me, state, send, sendCard } = useChat();
  const { mind } = useMind(share.owner);
  const [q, setQ] = useState("");
  const [pick, setPick] = useState<string | null>(null);
  const [text, setText] = useState("");
  const [role, setRole] = useState<ShareRole>("view");
  const s = resolveShare(mind, share);
  if (!s) return null;
  const what = describe(s);
  const lastAt = (c: Chat) => state.data.messages[c.id]?.at(-1)?.createdAt ?? 0;
  const label = (c: Chat) => chatIdentity(c, me, userById).label;
  // Your DMs and groups (a group's own chat, not each channel), most recent first.
  const chats = state.data.chats
    .filter((c) => c.memberIds.includes(me) && c.memberIds.length > 1 && !c.removedAt && !c.groupId)
    .sort((a, b) => lastAt(b) - lastAt(a));
  const shown = chats.filter((c) => !q.trim() || label(c).toLowerCase().includes(q.trim().toLowerCase()));
  const chat = chats.find((c) => c.id === pick) ?? null;
  const lacking = chat ? chat.memberIds.filter((id) => id !== me && !accessOf(share, s, id)) : [];
  const who = chat?.kind === "dm" ? label(chat).split(" ")[0] : `${lacking.length} ${lacking.length === 1 ? "person" : "people"} in ${chat?.name}`;

  const go = () => {
    if (!chat) return;
    if (lacking.length) grant(share, lacking, role);
    if (text.trim()) send(chat.id, text.trim());
    const card: MindCard = { type: "mind", owner: share.owner, collectionId: s.collection.id, blockId: s.block?.id, title: what.title, emoji: what.emoji };
    sendCard(chat.id, card, `${what.kind}: ${what.title}`);
    onSent(`Sent to ${label(chat)}`);
  };

  return (
    <Sheet title="Send to a chat" onClose={onClose} action={{ label: "Send", disabled: !chat, onClick: go }}>
      <div className={sh.what}>
        <span className={sh.whatIcon} style={{ ["--tone" as string]: s.collection.tone }}><Emoji char={what.emoji} /></span>
        <span className={sh.whatText}><b>{what.title}</b><small>{what.kind} · {what.meta}</small></span>
      </div>
      <div className={sh.field}>
        <IconSearch size={18} />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search chats" aria-label="Search chats" autoComplete="off" />
      </div>
      <div className={sh.list} role="radiogroup" aria-label="Chats">
        {shown.map((c) => {
          const id = chatIdentity(c, me, userById);
          const on = c.id === pick;
          return (
            <button key={c.id} type="button" role="radio" aria-checked={on} className={`${sh.row} ${on ? sh.rowOn : ""}`} onClick={() => setPick(on ? null : c.id)}>
              <Avatar glyph={id.glyph} tone={id.tone} photo={id.photo} size={36} shape={c.kind === "dm" ? "circle" : "square"} />
              <span className={sh.rowText}><b>{id.label}</b><small>{c.kind === "dm" ? "Direct message" : `${c.memberIds.length} people`}</small></span>
              <span className={`${sh.check} ${on ? sh.checkOn : ""}`} aria-hidden="true">{on && <IconCheck size={12} />}</span>
            </button>
          );
        })}
        {!shown.length && <p className={sh.note}>No chats match “{q.trim()}”.</p>}
      </div>
      {chat && (
        <>
          <input className={styles.plainInput} value={text} onChange={(e) => setText(e.target.value)} placeholder="Add a message" aria-label="Add a message" />
          {lacking.length > 0 ? (
            <div className={sh.access}>
              <div className={sh.accessLine}>
                <span className={sh.accessIcon}><IconPadlock size={17} /></span>
                <span className={sh.rowText}><b>Give {who} access</b><small>Without it, they can only ask for access.</small></span>
              </div>
              <Segmented value={role} options={ROLES} onChange={setRole} />
            </div>
          ) : (
            <p className={sh.note}>{chat.kind === "dm" ? `${label(chat).split(" ")[0]} can already open it.` : "Everyone in this chat can already open it."}</p>
          )}
        </>
      )}
    </Sheet>
  );
}

/* ===========================================================================
   Sending from a chat: the + sheet's Mind section picks a collection or an item
   =========================================================================== */

/**
 * Your Mind from inside a chat, so sending something doesn't mean leaving for
 * Mind. "Collection" lists your collections; "Item" lists everything in them,
 * newest first, narrowed by a collection chip or a search. Anyone in the chat
 * who can't open it yet is given access (view or edit) as it's sent.
 */
export function MindPickSheet({ chatId, mode, onSend, onClose }: {
  chatId: string;
  mode: "collection" | "item";
  onSend: (card: Card, summary: string) => void;
  onClose: () => void;
}) {
  const { me, state } = useChat();
  const { mind } = useMind(me);
  const [q, setQ] = useState("");
  const [inCol, setInCol] = useState<string | null>(null);
  const [pick, setPick] = useState<ShareRef | null>(null);
  const [role, setRole] = useState<ShareRole>("view");
  const chipsRef = useRef<HTMLDivElement>(null);
  useGlide(chipsRef, [mode]);
  const now = useNow(60_000);
  const chat = state.data.chats.find((c) => c.id === chatId);
  if (!mind || !chat) return null;
  const query = q.trim().toLowerCase();
  const cols = mind.collections.filter((c) => !isUnassigned(c));
  const shownCols = cols.filter((c) => !query || c.name.toLowerCase().includes(query));
  const items = cols
    .filter((c) => !inCol || c.id === inCol)
    .flatMap((c) => collectionItems(mind, c).filter((b) => b.kind !== "chat").map((b) => ({ b, c })))
    .filter(({ b }) => !query || `${b.title} ${b.body ?? ""}`.toLowerCase().includes(query))
    .sort((x, y) => y.b.createdAt - x.b.createdAt)
    .slice(0, 80);
  const s = pick ? resolveShare(mind, pick) : null;
  const lacking = s && pick ? chat.memberIds.filter((id) => id !== me && !accessOf(pick, s, id)) : [];
  const label = chatIdentity(chat, me, userById).label;
  const who = chat.kind === "dm" ? label.split(" ")[0] : "everyone here";

  const go = () => {
    if (!pick || !s) return;
    if (lacking.length) grant(pick, lacking, role);
    const what = describe(s);
    const card: MindCard = { type: "mind", owner: me, collectionId: s.collection.id, blockId: s.block?.id, title: what.title, emoji: what.emoji };
    onSend(card, `${what.kind}: ${what.title}`);
  };
  const same = (r: ShareRef) => !!pick && pick.collectionId === r.collectionId && pick.blockId === r.blockId;
  const choose = (r: ShareRef) => setPick(same(r) ? null : r);

  return (
    <Sheet title={mode === "collection" ? "Send a collection" : "Send from Mind"} onClose={onClose} action={{ label: "Send", disabled: !pick, onClick: go }}>
      <div className={sh.field}>
        <IconSearch size={18} />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={mode === "collection" ? "Search your collections" : "Search Mind"} aria-label="Search Mind" autoComplete="off" />
      </div>
      {mode === "item" && (
        <div ref={chipsRef} className={sh.pickChips} role="group" aria-label="Collection">
          <button aria-pressed={!inCol} type="button" className={`${styles.chip} ${!inCol ? styles.chipOn : ""}`} onClick={() => setInCol(null)}>All</button>
          {cols.map((c) => (
            <button aria-pressed={inCol === c.id} key={c.id} type="button" className={`${styles.chip} ${inCol === c.id ? styles.chipOn : ""}`} onClick={() => setInCol(inCol === c.id ? null : c.id)}>
              <Emoji char={c.emoji} /> {c.name}
            </button>
          ))}
        </div>
      )}
      <div className={sh.list} role="radiogroup" aria-label={mode === "collection" ? "Collections" : "Items"}>
        {mode === "collection" ? shownCols.map((c) => {
          const r: ShareRef = { owner: me, collectionId: c.id };
          const on = same(r);
          const n = collectionItems(mind, c).length;
          return (
            <button key={c.id} type="button" role="radio" aria-checked={on} className={`${sh.row} ${on ? sh.rowOn : ""}`} onClick={() => choose(r)}>
              <span className={sh.whatIcon} style={{ ["--tone" as string]: c.tone }}><Emoji char={c.emoji} /></span>
              <span className={sh.rowText}><b>{c.name}</b><small>{n} {n === 1 ? "item" : "items"}{c.published ? " · On Explore" : ""}</small></span>
              <span className={`${sh.check} ${on ? sh.checkOn : ""}`} aria-hidden="true">{on && <IconCheck size={12} />}</span>
            </button>
          );
        }) : items.map(({ b, c }) => {
          const r: ShareRef = { owner: me, collectionId: c.id, blockId: b.id };
          const on = same(r);
          return (
            <button key={b.id} type="button" role="radio" aria-checked={on} className={`${sh.row} ${sh.pickItem} ${on ? sh.rowOn : ""}`} onClick={() => choose(r)}>
              <ItemThumb block={b} now={now} />
              <span className={sh.rowText}>
                <b>{itemTitle(b)}</b>
                <small>{itemLine(b, now)}{!inCol && <> · <Emoji char={c.emoji} /> {c.name}</>}</small>
              </span>
              <span className={`${sh.check} ${on ? sh.checkOn : ""}`} aria-hidden="true">{on && <IconCheck size={12} />}</span>
            </button>
          );
        })}
        {(mode === "collection" ? !shownCols.length : !items.length) && (
          <p className={sh.note}>{query ? `No results for “${q.trim()}”.` : "Nothing here yet."}</p>
        )}
      </div>
      {pick && s && (lacking.length > 0 ? (
        <div className={sh.access}>
          <div className={sh.accessLine}>
            <span className={sh.accessIcon}><IconPadlock size={17} /></span>
            <span className={sh.rowText}><b>Give {who} access</b><small>Without it, they can only ask for access.</small></span>
          </div>
          <Segmented value={role} options={ROLES} onChange={setRole} />
        </div>
      ) : (
        <p className={sh.note}>{chat.kind === "dm" ? `${label.split(" ")[0]} can already open it.` : "Everyone in this chat can already open it."}</p>
      ))}
    </Sheet>
  );
}

/* ===========================================================================
   How the card looks in a chat: four styles to compare (Developer › Mind card)
   =========================================================================== */

export type MindCardStyle = "card" | "cover" | "compact" | "shelf";
export const MIND_CARD_STYLES: { id: MindCardStyle; label: string }[] = [
  { id: "card", label: "Card" },
  { id: "cover", label: "Cover" },
  { id: "compact", label: "Compact" },
  { id: "shelf", label: "Shelf" },
];
const STYLE_KEY = "nod.dev.mindCard";
const STYLE_EVENT = "nod:mind-card-style";
const readStyle = (): MindCardStyle => {
  try {
    const v = localStorage.getItem(STYLE_KEY);
    return MIND_CARD_STYLES.some((x) => x.id === v) ? (v as MindCardStyle) : "card";
  } catch { return "card"; }
};
const onStyle = (fn: () => void) => {
  window.addEventListener(STYLE_EVENT, fn);
  window.addEventListener("storage", fn);
  return () => { window.removeEventListener(STYLE_EVENT, fn); window.removeEventListener("storage", fn); };
};
export const useMindCardStyle = () => useSyncExternalStore(onStyle, readStyle, () => "card" as MindCardStyle);
export function setMindCardStyle(v: MindCardStyle) {
  try { localStorage.setItem(STYLE_KEY, v); } catch { /* lasts this visit */ }
  window.dispatchEvent(new Event(STYLE_EVENT));
}

/** A collection's cover: up to four of its pictures (or kinds) in a grid, else its icon on its colour. */
function Mosaic({ items, emoji }: { items: Block[]; emoji: string }) {
  const pics = items.filter(pictured);
  const kinds = new Set<string>();
  const others = items.filter((b) => !pictured(b) && !kinds.has(b.kind) && kinds.add(b.kind));
  const tiles = [...pics, ...others].slice(0, 4);
  if (tiles.length < 2) return <span className={sh.coverEmoji}><Emoji char={emoji} /></span>;
  return (
    <span className={`${sh.mosaic} ${tiles.length === 3 ? sh.mosaic3 : ""}`} aria-hidden="true">
      {tiles.map((b) => (
        <span key={b.id} className={sh.peekTile} style={{ ["--c" as string]: toneFor(b.title) }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {pictured(b) ? <img src={b.image} alt="" loading="lazy" /> : <Emoji char={KIND_EMOJI[b.kind] ?? "📌"} />}
        </span>
      ))}
    </span>
  );
}

/** The Shelf style: the collection's things in a row you scroll sideways, each opening on its own. */
function ShelfRow({ items, onItem, onMore }: { items: Block[]; onItem?: (b: Block) => void; onMore?: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  useGlide(ref, [items.length]);
  const shown = items.slice(0, 8);
  return (
    <div ref={ref} className={sh.shelf} onPointerDown={(e) => e.stopPropagation()}>
      {shown.map((b) => (
        <button key={b.id} type="button" className={sh.shelfItem} onClick={() => onItem?.(b)} tabIndex={onItem ? 0 : -1}>
          <span className={sh.shelfPic} style={{ ["--c" as string]: toneFor(b.title) }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {pictured(b) ? <img src={b.image} alt="" loading="lazy" /> : <Emoji char={KIND_EMOJI[b.kind] ?? "📌"} />}
          </span>
          <span className={sh.shelfTitle}>{b.title || KIND_LABEL[b.kind]}</span>
          <small>{KIND_LABEL[b.kind]}</small>
        </button>
      ))}
      {items.length > shown.length && (
        <button type="button" className={`${sh.shelfItem} ${sh.shelfMore}`} onClick={onMore} tabIndex={onMore ? 0 : -1}>
          <span className={sh.shelfPic}>+{items.length - shown.length}</span>
          <span className={sh.shelfTitle}>See all</span>
        </button>
      )}
    </div>
  );
}

/* ===========================================================================
   The card in a chat
   =========================================================================== */

/** Items that read best wide in a card (a photo, a video, a palette, words); the rest sit in a row. */
const WIDE: Block["kind"][] = ["image", "video", "palette", "quote", "note", "flashcard"];

const pictured = (b: Block) => !!b.image && (b.kind === "image" || b.kind === "book" || b.kind === "video");

/** Four things from a collection: pictures first (covers, photos, stills), then one of each other kind. */
function Peek({ s }: { s: Shared }) {
  const all = collectionItems(s.mind, s.collection).filter((b) => b.kind !== "chat").sort((a, b) => b.createdAt - a.createdAt);
  const kinds = new Set<string>();
  const others = all.filter((b) => !pictured(b) && !kinds.has(b.kind) && kinds.add(b.kind));
  const items = [...all.filter(pictured), ...others].slice(0, 4);
  if (!items.length) return null;
  return (
    <span className={sh.peek} aria-hidden="true">
      {items.map((b) => (
        <span key={b.id} className={sh.peekTile} style={{ ["--c" as string]: toneFor(b.title) }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {pictured(b) ? <img src={b.image} alt="" loading="lazy" /> : <Emoji char={KIND_EMOJI[b.kind] ?? "📌"} />}
        </span>
      ))}
    </span>
  );
}

/**
 * A collection or an item shared from someone's Mind. It reads the original
 * live: changes show here, and so does access being given or taken away.
 * Without access it says so and offers to ask; once it's gone it says that.
 */
export function MindShareCard({ card, interactive }: { message: Message; card: MindCard; interactive: boolean }) {
  const style = useMindCardStyle();
  const { me } = useChat();
  const ui = useChatUi();
  const { mind } = useMind(card.owner);
  const { mind: mine } = useMind(me);
  const ref = refOf(card);
  const s = resolveShare(mind, ref);
  const access = s ? accessOf(ref, s, me) : null;
  const sharing = s ? sharingOf(s) : null;
  const requested = !!sharing?.requests.some((r) => r.userId === me);
  const whose = possessive(card.owner, me);
  const kind = card.blockId ? (s?.block ? KIND_LABEL[s.block.kind] : "Item") : "Collection";
  const kicker = <p className={styles.cardKicker}><span><Emoji char={card.blockId ? KIND_EMOJI[s?.block?.kind ?? "note"] ?? "📌" : "🗂️"} /> {kind}</span><span>From {whose} Mind</span></p>;
  const open = (saving = false) => ui.openSheet(card.blockId
    ? <SharedItemSheet share={ref} onClose={ui.closeSheet} onToast={ui.toast} saving={saving} />
    : <SharedPage share={ref} onClose={ui.closeSheet} onToast={ui.toast} />);
  const head = (sub: ReactNode, tone?: string) => (
    <div className={sh.head}>
      <span className={sh.icon} style={tone ? { ["--tone" as string]: tone } : undefined}><Emoji char={card.emoji} /></span>
      <span className={sh.headText}><b className={styles.cardTitle}>{card.title}</b><span className={styles.cardSub}>{sub}</span></span>
    </div>
  );

  if (!s) {
    return <div className={`${styles.card} ${sh.card} ${sh.cardGone}`}>{kicker}{head(`No longer in ${whose} Mind`)}</div>;
  }
  if (!access) {
    return (
      <div className={`${styles.card} ${sh.card}`}>
        {kicker}
        {head(<><IconPadlock size={13} /> {userById(card.owner).name} hasn’t given you access</>)}
        {interactive && (
          <div className={sh.actions}>
            {requested ? (
              <>
                <span className={sh.waiting}>Asked for access</span>
                <button className={styles.pillBtn} onClick={() => withdrawRequest(ref, me)}>Stop asking</button>
              </>
            ) : <button className={`${styles.pillBtn} ${sh.primary}`} onClick={() => requestAccess(ref, me, "view")}>Ask for access</button>}
          </div>
        )}
      </div>
    );
  }

  const what = describe(s);
  const copied = !card.blockId && copyIn(mine, ref);
  const canCopy = access !== "owner" && copyAllowed(s);
  const owner = access === "owner";
  const settings = () => ui.openSheet(
    <ShareSheet share={ref} onClose={ui.closeSheet} onSend={() => ui.openSheet(<SendSheet share={ref} onClose={ui.closeSheet} onSent={ui.toast} />)} />,
  );
  const edit = () => {
    const key = startShareDraft(card.owner, s.collection.id, me);
    ui.openSheet(
      <MindEditor
        source={key}
        title={s.collection.name}
        note={`Editing ${userById(card.owner).name}’s collection`}
        shared={{ owner: card.owner, collectionId: s.collection.id }}
        onClose={ui.closeSheet}
        onSaved={() => ui.toast(`Saved for ${userById(card.owner).name}`)}
      />,
    );
  };

  // An item of yours not shared on its own is still open to whoever has its collection: say so.
  const ownAudience = audienceLabel(sharingOf(s), nameOf);
  const viaCollection = s.block && ownAudience === "Only you" ? audienceLabel(sharingOf({ ...s, block: null }), nameOf) : null;
  const roleText = owner ? (viaCollection && viaCollection !== "Only you" ? `${viaCollection}, in ${s.collection.name}` : ownAudience) : roleLabel(access);
  const actions = interactive && (
    <div className={sh.actions}>
      <button className={`${styles.pillBtn} ${sh.primary}`} onClick={() => open()}>Open</button>
      {access === "edit" && !s.block && <button className={styles.pillBtn} onClick={edit}><IconEdit size={14} /> Edit</button>}
      {canCopy && (s.block
        ? <button className={styles.pillBtn} onClick={() => open(true)}><IconCopy size={14} /> Save a copy</button>
        : copied ? <span className={sh.waiting}><IconCheck size={13} /> In your Mind</span>
        : <button className={styles.pillBtn} onClick={() => { const c = cloneCollection(ref, me); if (c) ui.toast(`Copied to Mind: ${c.emoji} ${c.name}`); }}><IconCopy size={14} /> Make a copy</button>)}
      {owner && <button className={styles.pillBtn} onClick={settings}><IconShare size={14} /> Sharing</button>}
    </div>
  );
  const items = s.block ? [] : collectionItems(s.mind, s.collection).filter((b) => b.kind !== "chat").sort((a, b) => b.createdAt - a.createdAt);
  const tap = interactive
    ? { role: "button", tabIndex: 0, onClick: () => open(), onKeyDown: (e: React.KeyboardEvent) => { if (pressed(e)) open(); }, "aria-label": `Open ${what.title}` }
    : {};

  // Compact: one line, like a contact card. Tap opens it; copying is on its page.
  if (style === "compact") {
    return (
      <div className={`${styles.card} ${sh.card} ${sh.compact}`} {...tap}>
        <span className={`${sh.icon} ${sh.iconSmall}`} style={{ ["--tone" as string]: s.collection.tone }}><Emoji char={card.emoji} /></span>
        <span className={sh.headText}>
          <b className={styles.cardTitle}>{card.title}</b>
          <small className={sh.compactSub}>{s.block ? `${what.kind} · ${what.meta}` : `Collection · ${what.meta}`}</small>
          <small className={sh.compactFrom}>From {whose} Mind · {roleText}</small>
        </span>
        {interactive && <IconChevron size={16} />}
      </div>
    );
  }

  // Cover: the picture first, edge to edge, like a link preview; the words and buttons under it.
  if (style === "cover") {
    return (
      <div className={`${styles.card} ${styles.cardFlush} ${sh.card} ${sh.coverCard}`}>
        <div className={sh.cover} style={{ ["--tone" as string]: s.collection.tone }} {...tap}>
          {s.block ? <span className={sh.coverItem}><BlockView block={s.block} shape="tile" /></span> : <Mosaic items={items} emoji={card.emoji} />}
        </div>
        <div className={`${styles.cardPad} ${sh.coverBody}`}>
          <span className={sh.headText}>
            <b className={styles.cardTitle}>{card.title}</b>
            <span className={styles.cardSub}>{s.block ? `${what.kind} · ${what.meta}` : `Collection · ${what.meta}`} · From {whose} Mind</span>
          </span>
          {actions}
        </div>
      </div>
    );
  }

  // Shelf: what's in the collection, in a row you can scroll through without opening it.
  if (style === "shelf" && !s.block) {
    const openItem = (b: Block) => ui.openSheet(<SharedItemSheet share={{ ...ref, blockId: b.id }} onClose={ui.closeSheet} onToast={ui.toast} />);
    return (
      <div className={`${styles.card} ${sh.card}`}>
        {kicker}
        {head(what.meta, s.collection.tone)}
        {items.length > 0 && <ShelfRow items={items} onItem={interactive ? openItem : undefined} onMore={interactive ? () => open() : undefined} />}
        <div className={sh.foot}>
          <span className={`${sh.role} ${access === "edit" || owner ? sh.roleEdit : ""}`}>{roleText}</span>
        </div>
        {actions}
      </div>
    );
  }

  return (
    <div className={`${styles.card} ${sh.card}`}>
      {kicker}
      {s.block ? (
        <div role="button" tabIndex={interactive ? 0 : -1} className={sh.itemFrame} onClick={() => interactive && open()} onKeyDown={(e) => { if (interactive && pressed(e)) open(); }} aria-label={`Open ${what.title}`}>
          <BlockView block={s.block} shape={WIDE.includes(s.block.kind) ? "tile" : "row"} />
        </div>
      ) : (
        <>
          {head(what.meta, s.collection.tone)}
          <Peek s={s} />
        </>
      )}
      <div className={sh.foot}>
        <span className={`${sh.role} ${access === "edit" || owner ? sh.roleEdit : ""}`}>{roleText}</span>
      </div>
      {actions}
    </div>
  );
}

/* ===========================================================================
   What people it's shared with open: a collection's page, an item's sheet
   =========================================================================== */

/** Asking for access, or waiting for it: the same block wherever access is missing. */
function NoAccess({ share, me }: { share: ShareRef; me: string }) {
  const { mind } = useMind(share.owner);
  const s = resolveShare(mind, share);
  const requested = s ? sharingOf(s).requests.find((r) => r.userId === me) : undefined;
  const owner = userById(share.owner).name;
  if (!s) {
    return (
      <div className={styles.accessSheet}>
        <span className={styles.accessIcon}><IconClose size={22} /></span>
        <b>It’s not there any more</b>
        <p>{owner} removed it from their Mind, or moved it somewhere you can’t see.</p>
      </div>
    );
  }
  return (
    <div className={styles.accessSheet}>
      <span className={styles.accessIcon}><IconPadlock size={22} /></span>
      <b>You need access</b>
      <p>{owner} hasn’t shared this with you. Ask, and you can open it once they say yes.</p>
      {requested ? (
        <>
          <p className={styles.pendingNote}>You asked to {requested.role === "edit" ? "edit" : "view"}. {owner} hasn’t answered yet.</p>
          <button className={styles.secondaryWide} onClick={() => withdrawRequest(share, me)}>Stop asking</button>
        </>
      ) : (
        <>
          <button className={styles.primaryWide} onClick={() => requestAccess(share, me, "view")}>Ask to view</button>
          <button className={styles.secondaryWide} onClick={() => requestAccess(share, me, "edit")}>Ask to edit</button>
        </>
      )}
    </div>
  );
}

/**
 * A collection shared with you, read-only, laid out like a collection on
 * Explore: everything in it in one grid, with the same Filter (by tag, by
 * when it changed, by kind) as your own collections. Edit opens the full Mind
 * editor on a copy when you may edit; Make a copy puts your own copy in your
 * Mind when the owner allows it.
 */
export function SharedPage({ share, onClose, onToast }: { share: ShareRef; onClose: () => void; onToast: (t: string) => void }) {
  const { me } = useChat();
  const { mind } = useMind(share.owner);
  const { mind: mine } = useMind(me);
  const [sheet, setSheet] = useState<ReactNode>(null);
  const [leaving, setLeaving] = useState(false);
  const [filter, setFilter] = useState<MindFilter>(NO_FILTER);
  // Someone else's collection comes from the server: the first time this session it loads, and may not.
  const load = useFirstLoad(`share:${share.owner}:${share.collectionId}`, { canFail: true });
  const s = load.state === "ready" ? resolveShare(mind, share) : null;
  const access = s ? accessOf(share, s, me) : null;
  const back = () => { setLeaving(true); setTimeout(onClose, 220); };
  const closeSheet = () => setSheet(null);
  const tone = s?.collection.tone ?? "#3E67A6";

  const body = () => {
    if (load.state === "loading") return <SharedSkeleton />;
    if (load.state === "failed") return <LoadFailed what="the collection" onRetry={load.retry} />;
    if (!s || !access) return <NoAccess share={share} me={me} />;
    const col = s.collection;
    const sharing = sharingOf(s);
    const copied = copyIn(mine, share);
    const asked = sharing.requests.find((r) => r.userId === me && r.role === "edit");
    const shown = collectionItems(s.mind, col).filter((b) => passes(filter, b));
    const openItem = (b: Block) => setSheet(<SharedItemSheet share={{ owner: share.owner, collectionId: col.id, blockId: b.id }} onClose={closeSheet} onToast={onToast} />);
    const edit = () => {
      const key = startShareDraft(share.owner, col.id, me);
      setSheet(
        <MindEditor
          source={key}
          title={col.name}
          note={`Editing ${nameOf(share.owner)}’s collection`}
          shared={{ owner: share.owner, collectionId: col.id }}
          onClose={closeSheet}
          onSaved={() => onToast(`Saved for ${nameOf(share.owner)}`)}
        />,
      );
    };
    const settings = () => setSheet(<ShareSheet share={share} onClose={closeSheet} onSend={() => setSheet(<SendSheet share={share} onClose={closeSheet} onSent={onToast} />)} />);
    // A save from a chat shows its message only to people in that chat (see LiveChatBlock).
    const tile = (b: Block) => (
      <div key={b.id} className={x.item}>
        <div role="button" tabIndex={0} className={`${x.itemMain} ${sh.itemFrame}`} onClick={() => openItem(b)} onKeyDown={(e) => { if (pressed(e)) openItem(b); }}>
          <BlockView block={b} shape="tile" />
        </div>
      </div>
    );
    const total = collectionItems(s.mind, col).length;
    return (
      <>
        <div className={x.pageCover} style={{ backgroundImage: `linear-gradient(160deg, color-mix(in srgb, ${tone} 62%, #fff), ${tone})` }} />
        <div className={x.pageHead}>
          <span className={x.pageEmoji}><Emoji char={col.emoji} /></span>
          <h2>{col.name}</h2>
          <span className={x.byline}>
            <PersonAvatar id={share.owner} size={18} />
            <span>{access === "owner" ? "Your collection" : `${nameOf(share.owner)}’s collection`} · {total} {total === 1 ? "item" : "items"}</span>
          </span>
          <span className={sh.pageAccess}>
            <span className={`${sh.role} ${access === "view" ? "" : sh.roleEdit}`}>{access === "owner" ? audienceLabel(sharing, nameOf) : roleLabel(access)}</span>
            {access === "view" && (asked
              ? <span className={sh.note}>You asked to edit</span>
              : <button type="button" className={sh.link} onClick={() => requestAccess(share, me, "edit")}>Ask {nameOf(share.owner)} to edit</button>)}
          </span>
          <div className={sh.pageActions}>
            {access === "owner" && <button className={`${x.addPill} ${x.addPillBar}`} onClick={settings}><IconShare size={15} /> Sharing</button>}
            {access === "edit" && <button className={`${x.addPill} ${x.addPillBar}`} onClick={edit}><IconEdit size={15} /> Edit</button>}
            {access !== "owner" && copyAllowed(s) && (copied
              ? <button className={`${x.addPill} ${x.addPillBar}`} disabled><IconCheck size={13} /> In your Mind</button>
              : <button className={`${x.addPill} ${x.addPillBar} ${access === "edit" ? sh.second : ""}`} onClick={() => { const c = cloneCollection(share, me); if (c) onToast(`Copied to Mind: ${c.emoji} ${c.name}`); }}><IconCopy size={15} /> Make a copy</button>)}
          </div>
          {access !== "owner" && <small className={x.pageHint}>{access === "edit" ? `What you change shows for ${nameOf(share.owner)} and everyone it’s shared with.` : `It stays ${nameOf(share.owner)}’s: you’re seeing it as it is now.`}{copyAllowed(s) ? " A copy is yours to change." : ""}</small>}
        </div>
        <div className={sh.filterBar}><FilterBar filter={filter} onChange={setFilter} /></div>
        {shown.length > 0 && <div className={`${x.masonry} ${sh.flatGrid}`}>{shown.map(tile)}</div>}
        {total > 0 && !shown.length && <p className={sh.note}>Nothing in {col.name} matches the filter.</p>}
        {!total && <p className={sh.note}>Nothing in here yet.</p>}
      </>
    );
  };

  return (
    <div className={`${styles.screen} ${styles.chatScreen} ${x.page} ${leaving ? styles.leaving : ""}`} style={{ ["--tone" as string]: tone }}>
      <header className={x.pageBar}>
        <button className={`${styles.iconBtn} ${styles.glass}`} onClick={back} aria-label="Back"><IconBack /></button>
        <b>{s && access ? s.collection.name : "Shared"}</b>
        {s && access ? (
          <button
            className={`${styles.iconBtn} ${styles.glass} ${isFiltering(filter) ? sh.filterOn : ""}`}
            onClick={(e) => setSheet(<FilterMenu anchor={e.currentTarget} items={collectionItems(s.mind, s.collection)} filter={filter} onChange={setFilter} onClose={closeSheet} />)}
            aria-label={isFiltering(filter) ? "Filter, on" : "Filter"}
            aria-haspopup="menu"
          >
            <IconFilter />
          </button>
        ) : <span />}
      </header>
      <div className={x.pageScroll}>{body()}</div>
      {sheet}
    </div>
  );
}

/**
 * One shared item. People who may edit get the same controls as their own
 * items (a shelf, a status, the palette maker…), saved to the owner's Mind;
 * everyone else sees it in detail. Either can save a copy into one of their
 * collections when the owner allows it.
 */
export function SharedItemSheet({ share, onClose, onToast, saving: startSaving = false }: { share: ShareRef; onClose: () => void; onToast: (t: string) => void; saving?: boolean }) {
  const { me } = useChat();
  const { mind, update } = useMind(share.owner);
  const { mind: mine } = useMind(me);
  const [saving, setSaving] = useState(startSaving);
  const s = resolveShare(mind, share);
  const access = s ? accessOf(share, s, me) : null;
  const b = s?.block ?? null;
  const owner = userById(share.owner).name;
  const title = b ? `${KIND_LABEL[b.kind]} · ${share.owner === me ? "Yours" : `${owner}’s`}` : "Shared";
  const action = b?.url && access ? { label: "Open", href: b.url, onClick: () => {} } : undefined;
  const yours = (mine?.collections ?? []).filter((c) => !isUnassigned(c));

  return (
    <Sheet title={title} onClose={onClose} action={action}>
      {(close) => (!s || !b || !access ? <NoAccess share={share} me={me} /> : (
        <>
          {access === "edit" || access === "owner"
            ? <BlockEditor b={b} set={(patch) => update((m) => patchBlock(m, b.id, patch))} onToggle={() => toggleItem(update, b)} />
            : <div className={styles.mindDetail}><BlockView block={b} shape="detail" autoPlay /></div>}
          <p className={sh.note}>
            {access === "owner" ? "Yours. People you shared it with see it as it is now."
              : access === "edit" ? `You can edit this: what you change shows for ${owner} too.`
              : `You can view this. It stays ${owner}’s.`}
          </p>
          {access !== "owner" && copyAllowed(s) && (saving ? (
            <>
              <p className={styles.sheetLabel}>Save a copy to</p>
              <div className={styles.chipGrid}>
                {yours.map((c) => (
                  <button key={c.id} className={styles.choice} onClick={() => close(() => { copyItem(share, me, c.id); onToast(`Saved to ${c.emoji} ${c.name}`); })}>
                    <Emoji char={c.emoji} /> {c.name}
                  </button>
                ))}
                {/* No place in mind yet: it waits in Unassigned, to sort with the rest. */}
                <button className={styles.choice} onClick={() => close(() => { copyItem(share, me, UNASSIGNED); onToast("Saved to 🗃️ Unassigned"); })}>
                  <Emoji char="🗃️" /> Unassigned
                </button>
              </div>
            </>
          ) : <button className={styles.secondaryWide} onClick={() => setSaving(true)}>Save a copy</button>)}
        </>
      ))}
    </Sheet>
  );
}

/**
 * Opened from a link (?mind=…): the page or the item sheet over whatever is
 * on screen, with its own toast. It stays a moment after closing so a
 * "Saved to…" toast can finish.
 */
/* ---------------------------------------------------------------------------
   Requests: everyone asking for access to something of yours, in one place
--------------------------------------------------------------------------- */

/** One person asking for one of your collections, or one thing in it. */
export interface PendingRequest {
  key: string;
  share: ShareRef;
  userId: string;
  role: ShareRole;
  at: number;
  /** What they asked for: "🇩🇪 German", or an item's title. */
  what: string;
  /** For an item, the collection it's in ("🇩🇪 German"); null for a whole collection. */
  where: string | null;
}

/** Every request waiting on you, across your collections and the things in them, newest first. */
export function pendingRequests(mind: Mind | null | undefined, me: string): PendingRequest[] {
  if (!mind) return [];
  const out: PendingRequest[] = [];
  for (const c of mind.collections) {
    const name = `${c.emoji} ${c.name}`;
    for (const r of c.sharing?.requests ?? []) {
      out.push({ key: `${c.id}::${r.userId}:${r.role}`, share: { owner: me, collectionId: c.id }, userId: r.userId, role: r.role, at: r.at, what: name, where: null });
    }
    for (const id of c.items) {
      const b = mind.blocks[id];
      for (const r of b?.sharing?.requests ?? []) {
        out.push({ key: `${c.id}:${id}:${r.userId}:${r.role}`, share: { owner: me, collectionId: c.id, blockId: id }, userId: r.userId, role: r.role, at: r.at, what: b.title || KIND_LABEL[b.kind], where: isUnassigned(c) ? null : name });
      }
    }
  }
  return out.sort((a, b) => b.at - a.at);
}

/** How many requests wait on one collection, counting the things in it. */
export const requestsIn = (mind: Mind, collectionId: string) => {
  const c = mind.collections.find((x) => x.id === collectionId);
  if (!c) return 0;
  return (c.sharing?.requests.length ?? 0) + c.items.reduce((n, id) => n + (mind.blocks[id]?.sharing?.requests.length ?? 0), 0);
};

/** "just now", "5m", "2h", "Yesterday", "Mon 23 Nov". */
function askedAgo(at: number) {
  const min = Math.round((Date.now() - at) / 60_000);
  if (min < 1) return "just now";
  if (min < 60) return `${min}m`;
  if (min < 24 * 60) return `${Math.round(min / 60)}h`;
  if (min < 48 * 60) return "Yesterday";
  return new Date(at).toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short" });
}

/** "Wants to edit · 🇩🇪 German", "Wants to view · Sage & oak, in 🏠 Home". */
export const requestLine = (r: PendingRequest) =>
  `Wants to ${r.role === "edit" ? "edit" : "view"} · ${r.what}${r.where ? `, in ${r.where}` : ""}`;

/**
 * Everyone asking for access to something of yours, newest first: who, what
 * (a collection, or one thing and where it is) and whether to view or edit,
 * with Decline and Allow on each. Someone you can't name is allowed from the
 * thing's own share sheet, where it says plainly who they are (or aren't).
 * Tapping a row opens that share sheet, to see who else has it.
 */
export function RequestsSheet({ me, onClose, onOpenShare, onToast }: {
  me: string;
  onClose: () => void;
  onOpenShare: (share: ShareRef) => void;
  onToast?: (text: string) => void;
}) {
  const { mind } = useMind(me);
  const list = pendingRequests(mind, me);
  return (
    <Sheet title="Asking for access" onClose={onClose}>
      {(close) => (
        <>
          <p className={sh.requestsLede}>
            {list.length
              ? `${list.length} waiting for an answer.`
              : "No one is asking for access. When someone asks, it appears here and on the Mind tab."}
          </p>
          {list.length > 0 && (
            <div className={sh.list}>
              {list.map((r) => {
                const who = shareName(r.userId);
                const name = who.known || who.handle ? who.name : "Someone not in your contacts";
                return (
                  <div key={r.key} className={`${sh.row} ${sh.requestRow}`}>
                    <button type="button" className={sh.requestWho} onClick={() => close(() => onOpenShare(r.share))} aria-label={`${name}: ${requestLine(r)}. Open its sharing`}>
                      <PersonAvatar id={r.userId} size={38} />
                      <span className={sh.rowText}>
                        <b>{name}</b>
                        <small className={sh.requestWhat}>{emojify(requestLine(r))}</small>
                        <small>{askedAgo(r.at)}{who.known ? "" : who.handle ? " · Not in your contacts" : " · You can\u2019t see who this is yet"}</small>
                      </span>
                    </button>
                    <span className={sh.requestActions}>
                      <button type="button" className={sh.quiet} onClick={() => { answerRequest(r.share, r.userId, false); onToast?.(`Declined ${who.name}`); }}>Decline</button>
                      {who.known ? (
                        <button type="button" className={sh.addPill} onClick={() => { answerRequest(r.share, r.userId, true); onToast?.(`${who.name} can ${r.role} ${r.what} now`); }}>Allow</button>
                      ) : (
                        <button type="button" className={sh.addPill} onClick={() => close(() => onOpenShare(r.share))}>Allow…</button>
                      )}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}
    </Sheet>
  );
}

/**
 * Someone asked for access to something of yours: a notification names them
 * and what they asked for. It watches your Mind (where requests land, from any
 * tab) and only speaks of requests that arrive after it started; the ones that
 * came while the app was closed wait in Requests (Mind home) and on the Mind tab.
 */
export function AccessRequestWatcher({ me, onRequest }: { me: string; onRequest: (r: { share: ShareRef; title: string; body: string }) => void }) {
  const { mind } = useMind(me);
  const seen = useRef<Set<string> | null>(null);
  useEffect(() => {
    if (!mind) return;
    const now = pendingRequests(mind, me);
    const first = seen.current === null;
    const known = (seen.current ??= new Set());
    for (const r of [...now].reverse()) {
      if (known.has(r.key)) continue;
      known.add(r.key);
      if (!first) onRequest({ share: r.share, title: `${shareName(r.userId).name} wants to ${r.role}`, body: `${r.what}${r.where ? `, in ${r.where}` : ""} · Tap to answer` });
    }
  }, [mind, me, onRequest]);
  return null;
}

/** Your own share's settings, opened from a notification: who has it, and the request waiting at the top. */
export function ShareSettingsLink({ share, onClose }: { share: ShareRef; onClose: () => void }) {
  const [sending, setSending] = useState(false);
  const [toast, setToast] = useState<{ text: string; id: number } | null>(null);
  const flash = (text: string) => {
    const id = Math.random();
    setToast({ text, id });
    setTimeout(() => setToast((t) => (t?.id === id ? null : t)), 2200);
  };
  return (
    <>
      {sending
        ? <SendSheet share={share} onClose={onClose} onSent={(t) => { flash(t); setTimeout(onClose, 1200); }} />
        : <ShareSheet share={share} onClose={onClose} onSend={() => setSending(true)} />}
      {toast && <div key={toast.id} className={`${styles.toast} ${styles.glassStrong} ${sh.linkToast}`} role="status">{toast.text}</div>}
    </>
  );
}

export function SharedLink({ share, onClose }: { share: ShareRef; onClose: () => void }) {
  const [shown, setShown] = useState(true);
  const [toast, setToast] = useState<{ text: string; id: number } | null>(null);
  const flash = (text: string) => {
    const id = Math.random();
    setToast({ text, id });
    setTimeout(() => setToast((t) => (t?.id === id ? null : t)), 2200);
  };
  const done = () => { setShown(false); setTimeout(onClose, 2300); };
  return (
    <>
      {shown && (share.blockId
        ? <SharedItemSheet share={share} onClose={done} onToast={flash} />
        : <SharedPage share={share} onClose={done} onToast={flash} />)}
      {toast && <div key={toast.id} className={`${styles.toast} ${styles.glassStrong} ${sh.linkToast}`} role="status">{toast.text}</div>}
    </>
  );
}

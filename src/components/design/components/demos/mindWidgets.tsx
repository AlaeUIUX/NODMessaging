"use client";

import { useMemo, useRef, useState, type ReactNode } from "react";
import { buildDashboard } from "@/components/chat/Analytics";
import { IconGrid, IconMinus, IconSliders } from "@/components/chat/Icons";
import { HoldMenu } from "@/components/chat/MindHold";
import { BoardsSheet, WidgetBody } from "@/components/chat/WidgetBodies";
import { WidgetIntro } from "@/components/chat/WidgetIntro";
import { AddWidgetSheet, EditWidgetSheet, WidgetBoard, widgetTitle } from "@/components/chat/Widgets";
import { useChat } from "@/lib/chat/store";
import { moveTo, placeAt, WIDGETS, type Widget, type WidgetKind } from "@/lib/chat/widgets";
import styles from "@/components/chat/chat.module.css";
import { Phone } from "../Phone";
import { Sandbox } from "../Sandbox";
import c from "../components.module.css";
import m from "./mind.module.css";
import { useMounted } from "./mindData";

/*
 * The dashboard's numbers come from the seed chats (the sandboxed store), the
 * same buildDashboard the Activity tab uses. Widgets live in local state here,
 * never in the browser's saved dashboard.
 */

function useDash() {
  const { state, me } = useChat();
  const [now] = useState(() => Date.now());
  const d = useMemo(() => buildDashboard(state.data, me, now, "EUR"), [state.data, me, now]);
  const render = (w: Widget) => <WidgetBody w={w} d={d} now={now} me={me} open={() => {}} sheet={() => {}} />;
  return { d, now, me, render, titleOf: (w: Widget) => widgetTitle(w, d.boards) };
}

/** The docs' phone, at the chosen model's real size, its content scrolling like the Activity tab, with room for sheets over it. */
function Screenful({ children, over }: { children: (scroll: React.RefObject<HTMLDivElement | null>) => ReactNode; over?: ReactNode }) {
  const scroll = useRef<HTMLDivElement>(null);
  return (
    <Phone>
      <div ref={scroll} className={c.screenBare}>{children(scroll)}</div>
      {over}
    </Phone>
  );
}

/* --------------------------------------------------------------- Widget */

/** One kind of widget in each of its sizes. */
export function WidgetSizes() {
  const mounted = useMounted();
  const [kind, setKind] = useState<WidgetKind>("spend");
  return (
    <div className={m.editorDemo}>
      <div className={m.kindChips} role="radiogroup" aria-label="Widget">
        {(["spend", "balances", "needs", "boards", "polls", "week", "messages"] as WidgetKind[]).map((k) => (
          <button key={k} type="button" role="radio" aria-checked={kind === k} className={m.kindChip} onClick={() => setKind(k)}>{WIDGETS[k].label}</button>
        ))}
      </div>
      <Sandbox>{mounted ? <Sizes key={kind} kind={kind} /> : <Screenful>{() => null}</Screenful>}</Sandbox>
    </div>
  );
}

function Sizes({ kind }: { kind: WidgetKind }) {
  const { render, titleOf } = useDash();
  const spec = WIDGETS[kind];
  const widgets: Widget[] = spec.sizes.map((size) => ({ id: `${kind}-${size}`, kind, size, view: spec.views[0].id }));
  return (
    <Screenful>
      {(scroll) => (
        <WidgetBoard
          widgets={widgets} editing={false} scroll={scroll} render={render} titleOf={titleOf} fresh={null}
          onTap={() => {}} onMenu={() => {}} closeMenu={() => {}} onPlace={() => {}} onEdit={() => {}} onRemove={() => {}} onEditAll={() => {}} onAdd={() => {}}
        />
      )}
    </Screenful>
  );
}

/** One widget, each of its views. */
export function WidgetViews({ kind = "boards" as WidgetKind }) {
  const mounted = useMounted();
  return <Sandbox>{mounted ? <Views kind={kind} /> : <Screenful>{() => null}</Screenful>}</Sandbox>;
}

function Views({ kind }: { kind: WidgetKind }) {
  const { render, titleOf } = useDash();
  const spec = WIDGETS[kind];
  const widgets: Widget[] = spec.views.map((v) => ({ id: `${kind}-${v.id}`, kind, size: "medium", view: v.id }));
  return (
    <Screenful>
      {(scroll) => (
        <WidgetBoard
          widgets={widgets} editing={false} scroll={scroll} render={render} titleOf={titleOf} fresh={null}
          onTap={() => {}} onMenu={() => {}} closeMenu={() => {}} onPlace={() => {}} onEdit={() => {}} onRemove={() => {}} onEditAll={() => {}} onAdd={() => {}}
        />
      )}
    </Screenful>
  );
}

/** Tapping a boards widget opens its full list. */
export function BoardsList() {
  const mounted = useMounted();
  return <Sandbox>{mounted ? <Boards /> : <Screenful>{() => null}</Screenful>}</Sandbox>;
}

function Boards() {
  const { d, now, render, titleOf } = useDash();
  const [open, setOpen] = useState(false);
  const w: Widget = { id: "w-boards", kind: "boards", size: "medium", view: "priority" };
  return (
    <Screenful over={open && <BoardsSheet tasks={d.boardTasks} view="priority" title="Boards" now={now} onOpen={() => {}} onClose={() => setOpen(false)} />}>
      {(scroll) => (
        <WidgetBoard
          widgets={[w]} editing={false} scroll={scroll} render={render} titleOf={titleOf} fresh={null}
          onTap={() => setOpen(true)} onMenu={() => {}} closeMenu={() => {}} onPlace={() => {}} onEdit={() => {}} onRemove={() => {}} onEditAll={() => {}} onAdd={() => {}}
        />
      )}
    </Screenful>
  );
}

/* --------------------------------------------------------- Widget board */

const START: Widget[] = [
  { id: "w-spend", kind: "spend", size: "large", view: "month" },
  { id: "w-owe", kind: "balances", size: "small", view: "owe" },
  { id: "w-owed", kind: "balances", size: "small", view: "owed" },
  { id: "w-needs", kind: "needs", size: "medium", view: "summary" },
  { id: "w-next", kind: "next", size: "small", view: "all" },
  { id: "w-polls", kind: "polls", size: "small", view: "waiting" },
  { id: "w-boards", kind: "boards", size: "large", view: "priority" },
];

/** The dashboard: hold a widget for its menu, Edit widgets to move, resize and remove. */
export function Dashboard({ startEditing = false }: { startEditing?: boolean }) {
  const mounted = useMounted();
  return <Sandbox>{mounted ? <Board startEditing={startEditing} /> : <Screenful>{() => null}</Screenful>}</Sandbox>;
}

function Board({ startEditing }: { startEditing: boolean }) {
  const { d, render, titleOf } = useDash();
  const [list, setList] = useState(START);
  const [editing, setEditing] = useState(startEditing);
  const [menu, setMenu] = useState<{ w: Widget; el: HTMLElement } | null>(null);
  const [edit, setEdit] = useState<Widget | null>(null);
  const [adding, setAdding] = useState(false);
  const [fresh, setFresh] = useState<string | null>(null);
  const remove = (w: Widget) => setList((l) => l.filter((x) => x.id !== w.id));
  const over = (
    <>
      {menu && (
        <HoldMenu
          anchor={menu.el}
          title={titleOf(menu.w)}
          onClose={() => setMenu(null)}
          actions={[
            { id: "edit", label: "Edit widget", icon: <IconSliders size={18} />, run: () => setEdit(menu.w) },
            { id: "all", label: "Edit Dashboard", icon: <IconGrid size={18} />, run: () => setEditing(true) },
            "sep",
            { id: "remove", label: "Remove widget", icon: <IconMinus size={18} />, danger: true, run: () => remove(menu.w) },
          ]}
        />
      )}
      {edit && (
        <EditWidgetSheet
          w={edit}
          render={render}
          boards={d.boards}
          index={list.findIndex((x) => x.id === edit.id)}
          count={list.length}
          onSave={(patch) => setList((l) => l.map((x) => (x.id === edit.id ? { ...x, ...patch } : x)))}
          onStep={(by) => setList((l) => { const i = l.findIndex((x) => x.id === edit.id); const j = i + by; return j < 0 || j >= l.length ? l : moveTo(l, edit.id, l[j].id); })}
          onRemove={() => remove(edit)}
          onClose={() => setEdit(null)}
        />
      )}
      {adding && (
        <AddWidgetSheet
          render={render}
          boards={d.boards}
          intro={false}
          onAdd={(w) => { setList((l) => [w, ...l]); setFresh(w.id); }}
          onStarter={() => setList(START)}
          onClose={() => setAdding(false)}
        />
      )}
    </>
  );
  return (
    <Screenful over={over}>
      {(scroll) => (
        <>
          {editing && (
            <div className={m.head} style={{ justifyContent: "flex-end", padding: 0 }}>
              <button type="button" className={styles.pillBtn} onClick={() => setEditing(false)}>Done</button>
            </div>
          )}
          <WidgetBoard
            widgets={list}
            editing={editing}
            scroll={scroll}
            render={render}
            titleOf={titleOf}
            fresh={fresh}
            onTap={() => {}}
            onMenu={(w, el) => setMenu({ w, el })}
            closeMenu={() => setMenu(null)}
            onPlace={(id, at) => setList((l) => placeAt(l, id, at))}
            onEdit={setEdit}
            onRemove={remove}
            onEditAll={() => setEditing(true)}
            onAdd={() => setAdding(true)}
          />
        </>
      )}
    </Screenful>
  );
}

/* ------------------------------------------------------- Widget sheets */

/** The add sheet, from the + on the dashboard. `intro` starts on the four-step intro. */
export function AddSheet({ intro = false }: { intro?: boolean }) {
  const mounted = useMounted();
  return <Sandbox>{mounted ? <Add intro={intro} /> : <Screenful>{() => null}</Screenful>}</Sandbox>;
}

function Add({ intro }: { intro: boolean }) {
  const { d, render } = useDash();
  const [open, setOpen] = useState(true);
  const [added, setAdded] = useState<Widget | null>(null);
  return (
    <Screenful
      over={open && <AddWidgetSheet render={render} boards={d.boards} intro={intro} onAdd={setAdded} onStarter={() => setAdded(null)} onClose={() => setOpen(false)} />}
    >
      {() => (
        <>
          <p className={m.hint}>{added ? `Added: ${WIDGETS[added.kind].label}, ${added.size}` : "Nothing added yet"}</p>
          {!open && <button type="button" className={`${styles.pillBtn} ${styles.glass} ${c.opener}`} onClick={() => setOpen(true)}>Add a widget</button>}
        </>
      )}
    </Screenful>
  );
}

/** Edit widget, from holding one or from its slider button while editing. */
export function EditSheet() {
  const mounted = useMounted();
  return <Sandbox>{mounted ? <Edit /> : <Screenful>{() => null}</Screenful>}</Sandbox>;
}

function Edit() {
  const { d, render } = useDash();
  const [w, setW] = useState<Widget>({ id: "w-boards", kind: "boards", size: "medium", view: "priority" });
  const [open, setOpen] = useState(true);
  return (
    <Screenful
      over={open && (
        <EditWidgetSheet
          w={w} render={render} boards={d.boards} index={1} count={4}
          onSave={(patch) => setW((x) => ({ ...x, ...patch }))} onStep={() => {}} onRemove={() => {}} onClose={() => setOpen(false)}
        />
      )}
    >
      {() => (
        <>
          <p className={m.hint}>{`${WIDGETS[w.kind].label} · ${w.size} · ${w.view}`}</p>
          {!open && <button type="button" className={`${styles.pillBtn} ${styles.glass} ${c.opener}`} onClick={() => setOpen(true)}>Edit widget</button>}
        </>
      )}
    </Screenful>
  );
}

/* --------------------------------------------------------- Widget intro */

export function Intro() {
  const [step, setStep] = useState(0);
  const [done, setDone] = useState(false);
  return (
    <div className={m.introBox}>
      {done ? (
        <div className={c.col} style={{ justifyItems: "center" }}>
          <p className={m.hint}>onDone: on to picking the first widget</p>
          <button type="button" className={styles.pillBtn} onClick={() => { setStep(0); setDone(false); }}>Start again</button>
        </div>
      ) : <WidgetIntro step={step} onStep={setStep} onDone={() => setDone(true)} />}
    </div>
  );
}

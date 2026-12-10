"use client";

import { useState } from "react";
import { BlockEditor } from "@/components/chat/Mind";
import { BlockView, SortFace, type BlockShape } from "@/components/chat/MindBlocks";
import { Segmented, Sheet } from "@/components/chat/ui";
import type { Block } from "@/lib/chat/mind";
import styles from "@/components/chat/chat.module.css";
import sortCss from "@/components/chat/sort.module.css";
import { Sandbox } from "../Sandbox";
import { Screen } from "../Preview";
import c from "../components.module.css";
import m from "./mind.module.css";
import { demoBlocks, KIND_ORDER, toggled, useMounted, type DemoKind } from "./mindData";

/* The blocks as they come: one of each kind, each tap answered on the spot. */
function useBlocks(kinds: DemoKind[]) {
  const [all, setAll] = useState(() => demoBlocks(Date.now()));
  const list = kinds.map((k) => ({ k, b: all[k] }));
  const toggle = (k: DemoKind) => (step?: string) => setAll((a) => ({ ...a, [k]: toggled(a[k], step) }));
  return { list, toggle };
}

/* ------------------------------------------------------------ Mind block */

/** A collection in its grid view, as Mind lays it out. */
export function BlockGrid({ kinds = ["checklist", "image", "progress", "flashcard", "book", "reminder", "palette", "note"] as DemoKind[] }) {
  const mounted = useMounted();
  return (
    <Screen height={600} bare>{mounted && <Grid kinds={kinds} />}</Screen>
  );
}

function Grid({ kinds }: { kinds: DemoKind[] }) {
  const { list, toggle } = useBlocks(kinds);
  return (
    <div className={styles.mindGridView}>
      {list.map(({ k, b }) => (
        <div key={k} className={styles.mindBlockWrap}>
          <div className={styles.mindTileBtn}><BlockView block={b} shape="tile" onToggle={toggle(k)} /></div>
        </div>
      ))}
    </div>
  );
}

/** The same items in the list view: one row each. */
export function BlockRows({ kinds = ["link", "video", "todo", "amount", "date", "file"] as DemoKind[] }) {
  const mounted = useMounted();
  return (
    <div className={m.phoneWidth}>{mounted && <Rows kinds={kinds} />}</div>
  );
}

function Rows({ kinds }: { kinds: DemoKind[] }) {
  const { list, toggle } = useBlocks(kinds);
  return (
    <div className={styles.mindRows}>
      {list.map(({ k, b }) => (
        <div key={k} className={styles.mindBlockWrap}>
          <div className={styles.mindTileBtn}><BlockView block={b} shape={b.kind === "chat" ? "tile" : "row"} onToggle={toggle(k)} /></div>
        </div>
      ))}
    </div>
  );
}

/** One item, three shapes: pick the kind and the shape. */
export function BlockShapes() {
  const mounted = useMounted();
  const [shape, setShape] = useState<BlockShape>("tile");
  const [kind, setKind] = useState<DemoKind>("progress");
  return (
    <div className={m.shapes}>
        <Segmented value={shape} onChange={setShape} options={[{ id: "tile", label: "Tile" }, { id: "row", label: "Row" }, { id: "detail", label: "Detail" }]} />
        <div className={m.kindChips} role="radiogroup" aria-label="Kind">
          {(["progress", "book", "amount", "quote", "palette", "habit"] as DemoKind[]).map((k) => (
            <button key={k} type="button" role="radio" aria-checked={kind === k} className={m.kindChip} onClick={() => setKind(k)}>
              {KIND_ORDER.find(([x]) => x === k)![1]}
            </button>
          ))}
        </div>
      <div className={m.shapeStage} data-shape={shape}>{mounted && <One kind={kind} shape={shape} />}</div>
    </div>
  );
}

function One({ kind, shape }: { kind: DemoKind; shape: BlockShape }) {
  const { list, toggle } = useBlocks([kind]);
  const { b } = list[0];
  const view = <BlockView block={b} shape={shape} onToggle={toggle(kind)} />;
  return shape === "detail" ? <div className={styles.mindDetail}>{view}</div> : <div className={styles.mindTileBtn}>{view}</div>;
}

/** Every kind, as a tile, with its name. */
export function BlockKinds() {
  const mounted = useMounted();
  return (
    <Sandbox>
      <div className={m.kinds}>{mounted && <Kinds />}</div>
    </Sandbox>
  );
}

function Kinds() {
  const { list, toggle } = useBlocks(KIND_ORDER.map(([k]) => k));
  return (
    <>
      {list.map(({ k, b }) => (
        <figure key={k} className={m.kind}>
          <div className={styles.mindTileBtn}><BlockView block={b} shape="tile" onToggle={toggle(k)} /></div>
          <figcaption>{KIND_ORDER.find(([x]) => x === k)![1]}<code>{b.kind}</code></figcaption>
        </figure>
      ))}
    </>
  );
}

/* ------------------------------------------------------------- Sort card */

/** The pile Sort deals from: the front card whole, two more peeking out behind. */
export function SortPile({ kinds = ["book", "note", "link"] as DemoKind[] }) {
  const mounted = useMounted();
  const [front, setFront] = useState(0);
  return (
    <div className={m.sort}>
      <p className={sortCss.kind}>{mounted ? KIND_ORDER.find(([x]) => x === kinds[front % kinds.length])![1] : " "}</p>
      <div className={sortCss.pile}>
        {mounted && <Pile kinds={kinds} front={front} />}
      </div>
      <button type="button" className={`${styles.pillBtn} ${m.next}`} onClick={() => setFront((n) => n + 1)}>Next card</button>
    </div>
  );
}

function Pile({ kinds, front }: { kinds: DemoKind[]; front: number }) {
  const [all] = useState(() => demoBlocks(Date.now()));
  const order = kinds.map((_, i) => kinds[(front + i) % kinds.length]);
  return (
    <>
      {/* Back to front, so the front card paints last. */}
      {kinds.map((k) => {
        const depth = order.indexOf(k);
        return (
          <div key={k} className={sortCss.letter} data-depth={Math.min(3, depth)} aria-hidden={depth !== 0 || undefined}>
            <SortFace block={all[k]} />
          </div>
        );
      })}
    </>
  );
}

/** Each kind's face on the card, one at a time. */
export function SortFaces() {
  const mounted = useMounted();
  const [kind, setKind] = useState<DemoKind>("video");
  const faces: DemoKind[] = ["video", "image", "palette", "quote", "flashcard", "progress"];
  return (
    <div className={m.sort}>
      <div className={m.kindChips} role="radiogroup" aria-label="Kind">
        {faces.map((k) => (
          <button key={k} type="button" role="radio" aria-checked={kind === k} className={m.kindChip} onClick={() => setKind(k)}>
            {KIND_ORDER.find(([x]) => x === k)![1]}
          </button>
        ))}
      </div>
      <div className={sortCss.pile}>{mounted && <Pile kinds={[kind]} front={0} />}</div>
    </div>
  );
}

/* ---------------------------------------------------------- Block editor */

/** An item opened from its collection: the editor in a sheet, changes kept as you go. */
export function EditorSheet({ start = "checklist" }: { start?: DemoKind }) {
  const mounted = useMounted();
  const [kind, setKind] = useState<DemoKind>(start);
  const [open, setOpen] = useState(true);
  return (
    <div className={m.editorDemo}>
        <div className={m.kindChips} role="radiogroup" aria-label="Kind">
          {(["checklist", "todo", "progress", "amount", "book", "note"] as DemoKind[]).map((k) => (
            <button key={k} type="button" role="radio" aria-checked={kind === k} className={m.kindChip} onClick={() => { setKind(k); setOpen(true); }}>
              {KIND_ORDER.find(([x]) => x === k)![1]}
            </button>
          ))}
        </div>
        <Screen height={620}>
          {!open && <button type="button" className={`${styles.pillBtn} ${styles.glass} ${c.opener}`} onClick={() => setOpen(true)}>Open it again</button>}
          {mounted && open && <Editor key={kind} kind={kind} onClose={() => setOpen(false)} />}
        </Screen>
    </div>
  );
}

function Editor({ kind, onClose }: { kind: DemoKind; onClose: () => void }) {
  const [b, setB] = useState<Block>(() => demoBlocks(Date.now())[kind]);
  return (
    <Sheet title={KIND_ORDER.find(([x]) => x === kind)![1]} solid onClose={onClose} action={{ label: "Done", onClick: () => {} }}>
      <BlockEditor b={b} set={(patch) => setB((x) => ({ ...x, ...patch }))} onToggle={(step) => setB((x) => toggled(x, step))} />
    </Sheet>
  );
}

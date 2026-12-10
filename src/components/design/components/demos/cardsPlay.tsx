"use client";

import { ArtifactGallery, SketchBuilder, WheelBuilder, type ArtifactKind } from "@/components/chat/Artifacts";
import { BillFlow } from "@/components/chat/Bill";
import {
  AddSheet, ChecklistBuilder, EventBuilder, LocationBuilder, PaymentBuilder, PollBuilder, ReminderBuilder, type AddKind,
} from "@/components/chat/CardBuilders";
import { PlanBuilder } from "@/components/chat/Plans";
import StageField from "@/components/chat/StageField";
import { useChatUi } from "@/components/chat/ui";
import styles from "@/components/chat/chat.module.css";
import type { Card, SketchStroke } from "@/lib/chat/types";
import { useChat } from "@/lib/chat/store";
import { Flow, Live, Posted } from "./cardsKit";
import k from "./cards.module.css";

type Send = (card: Card, summary: string) => void;

/* ---- Doodle ---- */

/** A round face and a smile, drawn the way a finger would: points along a curve. */
function arc(cx: number, cy: number, rx: number, ry: number, from: number, to: number, steps: number) {
  const pts: number[] = [];
  for (let i = 0; i <= steps; i++) {
    const a = from + ((to - from) * i) / steps;
    pts.push(+(cx + Math.cos(a) * rx).toFixed(1), +(cy + Math.sin(a) * ry).toFixed(1));
  }
  return pts;
}

const sun = (): SketchStroke[] => [
  { id: "s1", by: "reema", color: "amber", size: 4, pts: arc(150, 104, 46, 46, 0, Math.PI * 2, 28) },
  { id: "s2", by: "reema", color: "ink", size: 3, pts: [134, 94, 134.5, 95] },
  { id: "s3", by: "reema", color: "ink", size: 3, pts: [166, 94, 166.5, 95] },
  { id: "s4", by: "charles", color: "red", size: 3, pts: arc(150, 108, 22, 16, 0.15 * Math.PI, 0.85 * Math.PI, 12) },
  { id: "s5", by: "charles", color: "blue", size: 3, pts: [30, 196, 80, 190, 130, 198, 180, 190, 230, 197, 270, 191] },
];

export function SketchHero() {
  return (
    <Live height={520}>
      <Posted by="reema" summary="Doodle: Draw how Friday felt" make={() => ({ type: "sketch", prompt: "Draw how Friday felt", strokes: sun() })} />
    </Live>
  );
}

export function SketchBuild() {
  return <Live><Flow label="New doodle" start sheet={(send, close) => <SketchBuilder onSend={send} onClose={close} />} /></Live>;
}

/* ---- Tic-tac-toe ---- */

export function TicTacToeHero() {
  return (
    <Live height={560}>
      <Posted
        by="jamshad"
        summary="Tic-tac-toe: your move"
        make={() => ({ type: "tictactoe", players: ["jamshad", "me"], board: ["me", null, "jamshad", null, "jamshad", null, null, null, null] })}
      />
    </Live>
  );
}


/* ---- Wheel ---- */

export function WheelHero() {
  return (
    <Live height={580}>
      <Posted
        by="charles"
        summary="Wheel: Who buys the coffee?"
        make={() => ({ type: "wheel", question: "Who buys the coffee?", options: ["Charles", "Reema", "Jamshad", "Salman"], spins: [] })}
      />
    </Live>
  );
}

export function WheelBuild() {
  return <Live><Flow label="New wheel" start sheet={(send, close) => <WheelBuilder onSend={send} onClose={close} />} /></Live>;
}

/* ---- Attach menu ---- */

/** What each tile opens, the way ChatView's startFlow does it. Media and Mind only say what they'd open. */
function useStartFlow() {
  const ui = useChatUi();
  const { me } = useChat();
  const members = ui.members.filter((u) => u.id !== me);
  const artifact = (kind: ArtifactKind, send: Send) => {
    if (kind === "sketch") ui.openSheet(<SketchBuilder onSend={send} onClose={ui.closeSheet} />);
    else if (kind === "wheel") ui.openSheet(<WheelBuilder onSend={send} onClose={ui.closeSheet} />);
    else send({ type: "tictactoe", players: [me, null], board: Array(9).fill(null) }, "Tic-tac-toe: who's in?");
  };
  return (kind: AddKind, send: Send) => {
    const close = ui.closeSheet;
    switch (kind) {
      case "poll": return ui.openSheet(<PollBuilder onSend={send} onClose={close} />);
      case "checklist": return ui.openSheet(<ChecklistBuilder onSend={send} onClose={close} ownerName="you" />);
      case "reminder": return ui.openSheet(<ReminderBuilder seed="" onSend={send} onClose={close} />);
      case "location": return ui.openSheet(<LocationBuilder granted={false} onSend={send} onClose={close} onEnable={() => { close(); ui.toast("Asks for location access"); }} />);
      case "event": return ui.openSheet(<EventBuilder onSend={send} onClose={close} />);
      case "plan": return ui.openSheet(<PlanBuilder onSend={send} onClose={close} />);
      case "pay": case "request": return ui.openSheet(<PaymentBuilder mode={kind} members={members} onSend={send} onClose={close} />);
      case "bill": return ui.openSheet(<BillFlow onSend={send} onClose={close} />);
      case "sketch": case "wheel": case "tictactoe": return artifact(kind, send);
      case "gallery": return ui.openSheet(<ArtifactGallery onClose={close} onPick={(a) => artifact(a, send)} />);
      case "board": return ui.toast("Opens the chat's board");
      case "photos": case "camera": case "file": return ui.toast(`Opens ${kind === "file" ? "your files" : kind === "camera" ? "the camera" : "your photos"}`);
      case "mindCollection": case "mindItem": return ui.toast("Opens your Mind to pick from");
      default: return ui.toast("Opens the Operation's form");
    }
  };
}

function AttachFlow({ operation }: { operation?: boolean }) {
  const startFlow = useStartFlow();
  return (
    <Flow
      label="Add to message"
      start
      sheet={(send, close) => (
        <AddSheet onClose={close} onPick={(kind) => startFlow(kind, send)} operation={operation ? { canBroadcast: true } : undefined} />
      )}
    />
  );
}

export function AttachHero() {
  return <Live height={620}><AttachFlow /></Live>;
}

export function AttachOperation() {
  return <Live height={620}><AttachFlow operation /></Live>;
}

function GalleryFlow() {
  const ui = useChatUi();
  const { me } = useChat();
  return (
    <Flow
      label="More artifacts"
      start
      sheet={(send, close) => (
        <ArtifactGallery
          onClose={close}
          onPick={(a) => {
            if (a === "sketch") ui.openSheet(<SketchBuilder onSend={send} onClose={ui.closeSheet} />);
            else if (a === "wheel") ui.openSheet(<WheelBuilder onSend={send} onClose={ui.closeSheet} />);
            else send({ type: "tictactoe", players: [me, null], board: Array(9).fill(null) }, "Tic-tac-toe: who's in?");
          }}
        />
      )}
    />
  );
}

export function AttachGallery() {
  return <Live height={620}><GalleryFlow /></Live>;
}

/* ---- Stage field ---- */

const ping = (dir: "out" | "in") => window.dispatchEvent(new CustomEvent("nod:activity", { detail: { dir } }));

export function StageDemo({ dark = false }: { dark?: boolean }) {
  return (
    <div className={`${k.stage} ${dark ? k.dark : ""}`}>
      <StageField dark={dark} />
      <div className={k.device} data-device />
      <span className={`${k.note} ${k.noteA}`} data-float>Plans</span>
      <span className={`${k.note} ${k.noteB}`} data-float>Split bill</span>
      <div className={k.stageBtns}>
        <button type="button" className={`${styles.pillBtn} ${styles.glass}`} onClick={() => ping("out")}>Send a message</button>
        <button type="button" className={`${styles.pillBtn} ${styles.glass}`} onClick={() => ping("in")}>A reply comes in</button>
      </div>
    </div>
  );
}

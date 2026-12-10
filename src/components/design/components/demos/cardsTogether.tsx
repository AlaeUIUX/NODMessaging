"use client";

import { useState, type ReactNode } from "react";
import { ChecklistBuilder, EventBuilder, LocationBuilder, PollBuilder, ReminderBuilder } from "@/components/chat/CardBuilders";
import { PlanBuilder } from "@/components/chat/Plans";
import { MyTasks, ProjectBoard, ProjectBuilder, TaskFromMessage } from "@/components/chat/Project";
import { Sheet, useChatUi } from "@/components/chat/ui";
import { newTask, projectsOf } from "@/lib/chat/project";
import { useChat } from "@/lib/chat/store";
import { Flow, Live, Posted, Seed, UiOverride, useSeed } from "./cardsKit";

const MIN = 60_000;

/* ---- Poll ---- */

export function PollHero() {
  return <Live><Seed id="g-9" /><Seed id="g-15" /></Live>;
}

export function PollBuild() {
  return (
    <Live>
      <Flow label="New poll" start sheet={(send, close) => <PollBuilder onSend={send} onClose={close} />} />
    </Live>
  );
}

export function PollClosed() {
  return <Live height={420}><Seed id="g-16" /></Live>;
}

export function PollAnonymous() {
  return (
    <Live height={460}>
      <Posted
        by="reema"
        summary="Poll: What should we bring to the offsite?"
        make={(now) => ({
          type: "poll",
          question: "What should we bring to the offsite?",
          options: [
            { id: "b1", label: "Speakers", votes: ["charles", "jamshad"] },
            { id: "b2", label: "Board games", votes: ["reema"] },
            { id: "b3", label: "A football", votes: ["charles"] },
          ],
          multiple: true,
          anonymous: true,
          closesAt: now + 3 * 24 * 60 * MIN,
          closedAt: null,
        })}
      />
    </Live>
  );
}

/* ---- Checklist ---- */

export function ChecklistHero() {
  return <Live chatId="salman"><Seed chatId="salman" id="s-3" /></Live>;
}

export function ChecklistRequest() {
  return <Live height={520}><Seed id="g-10" /></Live>;
}

export function ChecklistBuild() {
  return (
    <Live>
      <Flow label="New checklist" start sheet={(send, close) => <ChecklistBuilder onSend={send} onClose={close} ownerName="you" />} />
    </Live>
  );
}

/* ---- Reminder ---- */

export function ReminderHero() {
  return (
    <Live height={440}>
      <Seed id="g-14" />
      <Posted
        by="reema"
        summary="Reminder: Book the meeting room"
        make={(now) => ({ type: "reminder", text: "Book the meeting room", at: now - 12 * MIN, audience: "everyone", firedAt: now - 12 * MIN })}
      />
    </Live>
  );
}

export function ReminderBuild() {
  return (
    <Live>
      <Flow label="New reminder" start sheet={(send, close) => <ReminderBuilder seed="" onSend={send} onClose={close} />} />
    </Live>
  );
}

/* ---- Event ---- */

export function EventHero() {
  return <Live height={420}><Seed id="g-13" /></Live>;
}

export function EventBuild() {
  return (
    <Live>
      <Flow label="New event" start sheet={(send, close) => <EventBuilder onSend={send} onClose={close} />} />
    </Live>
  );
}

/* ---- Location ---- */

export function LocationHero() {
  return (
    <Live>
      <Posted
        by="reema"
        summary="Location: Café Sperl"
        make={() => ({ type: "location", place: "Café Sperl", address: "Gumpendorfer Str. 11, 1060 Vienna", live: false, until: null, x: .42, y: .48, lat: 48.1993, lng: 16.3618 })}
      />
      <Posted
        by="charles"
        summary="Shared live location"
        make={(now) => ({ type: "location", place: "Live location", address: "Near Museumsquartier", live: true, until: now + 45 * MIN, x: .62, y: .4, lat: 48.2035, lng: 16.3589 })}
      />
    </Live>
  );
}

function LocationFlow({ granted }: { granted: boolean }) {
  const ui = useChatUi();
  return (
    <Flow
      label={granted ? "Share location" : "Location"}
      start={!granted}
      sheet={(send, close) => (
        <LocationBuilder granted={granted} onSend={send} onClose={close} onEnable={() => { close(); ui.toast("Asks for location access"); }} />
      )}
    />
  );
}

export function LocationOff() {
  return <Live><LocationFlow granted={false} /></Live>;
}

export function LocationOn() {
  return <Live><LocationFlow granted /></Live>;
}

/* ---- Plan ---- */

export function PlanHero() {
  return <Live height={600}><Seed id="pl-1" /></Live>;
}

export function PlanBuild() {
  return (
    <Live height={600}>
      <Flow label="New plan" start sheet={(send, close) => <PlanBuilder onSend={send} onClose={close} />} />
    </Live>
  );
}

/* ---- Board ---- */

/** The chat's boards, opened full screen over the thread the way ChatView does it; tasks made from a message land on the first one. */
function Boards({ children, startOpen = false }: { children: ReactNode; startOpen?: boolean }) {
  const { state, me, cardOp, sendCard } = useChat();
  const ui = useChatUi();
  const boards = projectsOf(state.data.messages.general ?? []);
  const [openId, setOpenId] = useState<string | null>(startOpen ? "pj-general" : null);
  const open = openId ? boards.find((b) => b.id === openId) : undefined;
  const onNew = () => ui.openSheet(
    <ProjectBuilder onSend={(card, summary) => { const id = sendCard("general", card, summary); ui.closeSheet(); setOpenId(id); }} onClose={ui.closeSheet} />,
  );
  return (
    <UiOverride
      patch={(outer) => ({
        openBoard: (id?: string) => setOpenId(id ?? boards[boards.length - 1]?.id ?? null),
        addTask: (f) => {
          const board = boards[0];
          if (!board) return;
          cardOp(board, { kind: "task.add", task: newTask({ ...f, column: board.card.columns[0]?.id ?? "todo" }, me) });
          outer.toast(`Added to ${board.card.name}`);
        },
        jumpTo: () => { setOpenId(null); outer.toast("Scrolls to the message"); },
      })}
    >
      {children}
      {open && <ProjectBoard message={open} boards={boards} onSwitch={setOpenId} onNew={onNew} onClose={() => setOpenId(null)} />}
    </UiOverride>
  );
}

export function BoardHero() {
  return <Live height={600}><Boards><Seed id="pj-general" /></Boards></Live>;
}

export function BoardOpen() {
  return <Live height={640}><Boards startOpen><Seed id="pj-general" /></Boards></Live>;
}

export function BoardBuild() {
  return (
    <Live height={600}>
      <Boards>
        <Flow label="New board" start sheet={(send, close) => <ProjectBuilder onSend={send} onClose={close} />} />
      </Boards>
    </Live>
  );
}

function TaskOpener() {
  const ui = useChatUi();
  const message = useSeed("general", "bl-2");
  const { state } = useChat();
  const chat = state.data.chats.find((ch) => ch.id === "general");
  if (!message || !chat) return null;
  return (
    <Flow
      label="Make a task"
      start
      sheet={() => <TaskFromMessage message={message} chat={chat} onClose={ui.closeSheet} />}
    >
      <Seed id="pj-general" />
    </Flow>
  );
}

export function BoardTask() {
  return <Live height={600}><Boards><TaskOpener /></Boards></Live>;
}

function TasksOpener() {
  const ui = useChatUi();
  return (
    <Flow
      label="Your tasks"
      start
      sheet={() => (
        <Sheet title="Your tasks" onClose={ui.closeSheet}>
          {(close) => <MyTasks onOpenChat={(chat) => close(() => ui.toast(`Opens ${chat.name}`))} />}
        </Sheet>
      )}
    >
      <span />
    </Flow>
  );
}

export function BoardMine() {
  return <Live height={560}><TasksOpener /></Live>;
}

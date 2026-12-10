import { Code, Section } from "../../../kit";
import { ApiTable, Guidance } from "../../Api";
import { AttachGallery, AttachHero, AttachOperation } from "../../demos/cardsPlay";
import { Source, Usage } from "../../Parts";
import { Preview } from "../../Preview";

const HERO = `<AddSheet onClose={closeSheet} onPick={(kind) => startFlow(kind)} />`;

const USAGE = `const startFlow = (kind: AddKind) => {
  switch (kind) {
    case "poll": return ui.openSheet(<PollBuilder onSend={share} onClose={ui.closeSheet} />);
    case "event": return ui.openSheet(<EventBuilder onSend={share} onClose={ui.closeSheet} />);
    // …one case per tile
  }
}

<AddSheet onClose={ui.closeSheet} onPick={startFlow} />`;

const OP = `<AddSheet onClose={close} onPick={startFlow} operation={{ canBroadcast: canBroadcast(op, me) }} />`;

const GALLERY = `<ArtifactGallery onClose={close} onPick={(kind) => startFlow(kind)} />`;

export default function AttachMenuPage() {
  return (
    <>
      <Preview code={HERO}><AttachHero /></Preview>

      <Source slug="attach-menu" />
      <Usage slug="attach-menu" code={USAGE}>
        <p>The sheet only says what was picked; the chat decides what that opens. Each tile closes the sheet first, then <Code>onPick</Code> runs, so the next sheet rises after this one has gone. Every tile in the demo opens what it opens in the app, and what you send lands on the screen.</p>
      </Usage>

      <Section title="The groups">
        <p>Media (Photos, Camera, File), From Mind (a Collection or one Item), Together (Poll, Checklist, Reminder, Location, Event, Plan, Board) and Money (Pay, Request, Split bill). Each group’s icons share one tone, so the eye finds the group before the tile.</p>
      </Section>

      <Section title="In an Operation">
        <p>An Operation’s chats put their own group first: Request, for anyone, and Broadcast, for whoever has the permission.</p>
        <Preview code={OP}><AttachOperation /></Preview>
      </Section>

      <Section title="Artifacts">
        <p>A fifth group, Artifacts (Doodle, Tic-tac-toe, Wheel and More), is built and hidden for now behind <Code>SHOW_ARTIFACTS</Code> in CardBuilders.tsx. More opens the gallery: what’s ready to add, and ideas from the community people can vote for.</p>
        <Preview code={GALLERY}><AttachGallery /></Preview>
      </Section>

      <Section title="Guidelines">
        <Guidance
          dos={[
            "Name tiles with one plain word: Poll, not Create a poll.",
            "Keep a new kind in the group it belongs to, in the order people reach for it.",
          ]}
          donts={[
            "Open a builder over this sheet. Close it, then open the next.",
            "Add a tile that isn’t something you send.",
          ]}
        />
      </Section>

      <Section title="API reference">
        <ApiTable name="AddSheet" props={[
          ["onPick", "(kind: AddKind) => void", "—", "Runs with the tile picked, once the sheet has closed."],
          ["onClose", "() => void", "—", "Runs when the sheet has closed."],
          ["operation", "{ canBroadcast: boolean }", "—", "Only in an Operation’s chats: adds its group."],
        ]} />
        <ApiTable name="ArtifactGallery" props={[
          ["onPick", "(kind: \"sketch\" | \"tictactoe\" | \"wheel\") => void", "—", "Runs with the artifact picked."],
          ["onClose", "() => void", "—", "Runs when the sheet has closed."],
        ]} />
      </Section>
    </>
  );
}

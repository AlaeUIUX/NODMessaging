import { Code, Section } from "../../../kit";
import { ApiTable, Guidance } from "../../Api";
import { LocationHero, LocationOff, LocationOn } from "../../demos/cardsTogether";
import { Source, Usage } from "../../Parts";
import { Preview } from "../../Preview";

const HERO = `<CardView message={message} interactive />`;

const USAGE = `const state = getPermission("location")
const granted = state === "granted" || (state === "prompt" && (await ui.ask("location")))

ui.openSheet(
  <LocationBuilder granted={granted} onSend={share} onClose={ui.closeSheet}
    onEnable={() => { /* ask again, then reopen */ }} />,
)`;

const OFF = `<LocationBuilder granted={false} onSend={share} onClose={close} onEnable={askAgain} />`;
const ON = `<LocationBuilder granted onSend={share} onClose={close} onEnable={askAgain} />`;

export default function LocationPage() {
  return (
    <>
      <Preview code={HERO}><LocationHero /></Preview>

      <Source slug="location">
        <p>Already in the app. The map is <Code>MiniMap</Code>: drawn streets, not a real map, with the pin where the place’s coordinates put it, so it’s always the same spot for the same place.</p>
      </Source>
      <Usage slug="location" code={USAGE}>
        <p>A place shows its name and address. Live shows a pulsing dot and the time left; the person sharing gets Stop sharing. Directions opens the real place in Maps.</p>
      </Usage>

      <Section title="Location off">
        <p>Search works either way. Without access, the sheet says so plainly and offers Turn on location, and places you sent before sit under Recent.</p>
        <Preview code={OFF}><LocationOff /></Preview>
      </Section>

      <Section title="Location on">
        <p>With access, the sheet leads with where you are and Send current location, then Share live location for 15 minutes or an hour. Opening this one asks your browser where you are, as the app does; say no and it uses a street in Vienna.</p>
        <Preview code={ON}><LocationOn /></Preview>
      </Section>

      <Section title="Guidelines">
        <Guidance
          dos={[
            "Say how long live sharing lasts, every time.",
            "Keep search first: most people send somewhere they’re going, not where they are.",
          ]}
          donts={[
            "Share live without an end.",
            "Ask for location before someone taps Location.",
          ]}
        />
      </Section>

      <Section title="API reference">
        <ApiTable name="LocationBuilder" props={[
          ["onSend", "(card: Card, summary: string) => void", "—", "Runs with the place and “Location: Café Sperl”, or “Shared live location”."],
          ["onClose", "() => void", "—", "Runs when the sheet has closed."],
          ["granted", "boolean", "—", "Whether the app may see where you are."],
          ["onEnable", "() => void", "—", "Turn on location: ask again."],
        ]} />
        <ApiTable name="Card · location" props={[
          ["place", "string", "—", "Its name, or “Live location”."],
          ["address", "string", "—", "Under the name."],
          ["live", "boolean", "—", "Moving, for a while."],
          ["until", "number | null", "null", "When live sharing ends (ms)."],
          ["x, y", "number", "—", "Where the pin sits on the drawn map (0 to 1)."],
          ["lat, lng", "number", "—", "The real point, for Directions."],
        ]} />
      </Section>
    </>
  );
}

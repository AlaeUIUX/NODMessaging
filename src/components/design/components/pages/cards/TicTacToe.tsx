import { Code, Section } from "../../../kit";
import { ApiTable, Guidance } from "../../Api";
import { TicTacToeHero } from "../../demos/cardsPlay";
import { Source, Usage } from "../../Parts";
import { Preview } from "../../Preview";

const HERO = `<TicTacToeCard message={message} card={message.card} interactive />`;

const USAGE = `// No builder: the tile sends a fresh board straight away.
sendCard(chat.id, { type: "tictactoe", players: [me, null], board: Array(9).fill(null) }, "Tic-tac-toe: who's in?")`;

export default function TicTacToePage() {
  return (
    <>
      <Preview code={HERO}><TicTacToeHero /></Preview>

      <Source slug="tic-tac-toe" />
      <Usage slug="tic-tac-toe" code={USAGE}>
        <p>Whoever sends it is X. The first person to tap a square joins as O. The foot says whose move it is, and the winning line lights up. When nobody else has the chat open, the other person plays back, so it works on your own too.</p>
      </Usage>

      <Section title="Guidelines">
        <Guidance
          dos={[<>Say whose move it is in words: <Code>Your move</Code>, <Code>Jamshad to move</Code>.</>]}
          donts={["Let a third person play. Once O has joined, the board is theirs."]}
        />
      </Section>

      <Section title="API reference">
        <ApiTable name="TicTacToeCard" props={[
          ["message", "Message", "—", "The game message."],
          ["card", "{ type: \"tictactoe\" }", "—", "Its card."],
          ["interactive", "boolean", "—", "False shows the board without play."],
        ]} />
        <ApiTable name="Card · tictactoe" props={[
          ["players", "[string, string | null]", "—", "X, and O once someone joins."],
          ["board", "(string | null)[]", "—", "Nine squares, left to right, top to bottom: who took each."],
        ]} />
      </Section>
    </>
  );
}

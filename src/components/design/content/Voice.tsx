import { BeforeAfter, ToneByMoment } from "../demos/VoiceDemos";
import { Card, Code, docStyles as s, Note, Pair, Section } from "../kit";

const PRINCIPLES = [
  ["Fact first", "Say what happened or what to do. Nothing before it.", "Saved to Trip ideas.", "Great news! Your item has been saved."],
  ["Fewest words", "Cut every word that doesn't change the meaning. No \"just\", \"simply\", \"please\", \"successfully\".", "3 tasks due today", "You have a few tasks that are due today"],
  ["Exact", "Names, numbers, times, places.", "Omar paid €40 for dinner", "Someone paid you"],
  ["Plain words", "People's words, never the system's. No slang, no jargon.", "Couldn't send", "Error 503: request failed"],
  ["Calm when it's busy", "The same flat, steady tone in an error, a rush or a deadline. No exclamation marks, no jokes, no blame.", "Couldn't connect. Try again.", "Oops! Something went wrong!!"],
] as const;

const WORDS = [
  ["group", "مجموعة", "A shared place for a team or an operation. Channels live inside it.", "not team, space, workspace"],
  ["chat", "محادثة", "A conversation, one to one or in a group.", "not thread, conversation"],
  ["board", "لوحة", "Tasks in columns. A job board is a board.", "not kanban, pipeline"],
  ["plan, stop", "خطة، محطة", "A day or trip, made of stops with times and places.", "not itinerary, waypoint"],
  ["checklist, poll", "قائمة مهام، تصويت", "The cards people act on in a chat.", "not to-do list, vote card"],
  ["request", "طلب دفع", "Asking someone to pay. An invoice is a request with details.", "not charge, bill"],
  ["Mind", "Mind", "Your page. A name, capitalised, never \"nod Mind\". Not translated.", "not vault, library, notes"],
  ["collection, item", "مجموعة محفوظات، عنصر", "What Mind is made of.", "not folder, thing, post"],
  ["Explore, Dashboard", "استكشاف، لوحة المتابعة", "Everyone's pages; every page at once.", "not feed, discover, home"],
  ["save · share · send · publish", "", "Save to Mind. Share with people. Send into a chat. Publish to Explore.", "four verbs, never swapped"],
  ["delete · remove", "", "Delete is gone for good. Remove takes it out of a place; it still exists.", "never \"delete\" for remove"],
  ["people", "الأشخاص", "The humans in nod. Tap, on a phone.", "not users, members, click"],
] as const;

export default function Voice() {
  return (
    <>
      <Section title="Principles">
        <p>nod talks like a good instrument reads: exact, current, and quiet until something needs you. Sentence case everywhere; &ldquo;nod&rdquo; in lowercase; the // notes in mono capitals.</p>
        {PRINCIPLES.map(([title, body, yes, no], i) => (
          <Card key={title} style={{ margin: "12px 0" }}>
            <div style={{ padding: "16px 18px" }}>
              <Note>{`// 0${i + 1}`}</Note>
              <h3 className={s.h3} style={{ margin: "6px 0 4px" }}>{title}</h3>
              <p className={s.muted} style={{ margin: 0, fontSize: 15, lineHeight: "23px" }}>{body}</p>
              <Pair yes={yes} no={no} />
            </div>
          </Card>
        ))}
      </Section>

      <Section title="Tone by moment">
        <p>One voice, set louder or quieter by the moment. Pick a moment; the rules hold in both languages.</p>
        <ToneByMoment />
      </Section>

      <Section title="Writing rules">
        <ul className={s.list}>
          <li><b>Case.</b> Sentence case for titles, buttons, menus and headlines. &ldquo;nod&rdquo; is always lowercase, even at the start of a sentence.</li>
          <li><b>Buttons.</b> A verb and, if needed, its object: Save, Send, Delete board. Three words at most. A destructive button names the action, never &ldquo;OK&rdquo;.</li>
          <li><b>Punctuation.</b> No exclamation marks. A period ends a sentence in a message, never a button, title or label. &ldquo;…&rdquo; only while something is happening (Sending…).</li>
          <li><b>Numbers.</b> Always digits: 3 tasks. 1,200 in full, 1.2k where space is tight.</li>
          <li><b>Money.</b> Symbol and amount, cents only when they aren&apos;t zero: €40, €12.50.</li>
          <li><b>Time.</b> Recent: just now, 5m, 2h, 3d. Scheduled: Tue 14:00, following the phone&apos;s 12 or 24-hour setting. Dates without ordinals: 30 Nov.</li>
          <li><b>People.</b> First names in messages and notifications, full names on profiles. &ldquo;They&rdquo; when pronouns aren&apos;t known.</li>
          <li><b>Emoji.</b> In nod&apos;s own words only for a welcome, a milestone or something finished. One, at the end. Never in errors, buttons, money or notifications.</li>
          <li><b>Length.</b> A toast fits on one line, about 40 characters. An empty state is a title and one sentence.</li>
        </ul>
      </Section>

      <Section title="Today's app, in nod's voice">
        <p>The prototype&apos;s own strings, rewritten. Switch between the two to hear the difference; the number is the length.</p>
        <BeforeAfter />
      </Section>

      <Section title="Word list">
        <p>One word for one thing, everywhere. The Arabic beside each is a proposal to confirm.</p>
        <div className={s.tableWrap}>
          <table className={s.table}>
            <thead><tr><th>word</th><th>meaning</th><th className={s.ar}>العربية</th></tr></thead>
            <tbody>
              {WORDS.map(([w, ar, meaning, not]) => (
                <tr key={w}>
                  <td>{w}</td>
                  <td>{meaning}<Note>{`// ${not}`}</Note></td>
                  <td className={s.ar}>{ar}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>

      <Section title="Notes">
        <p>The small // notes label, they don&apos;t explain: a graphic layer for the website, decks, the store and these docs, never inside the app&apos;s interface.</p>
        <p style={{ display: "flex", flexWrap: "wrap", gap: "6px 18px" }}>
          <Note>{"// for operations"}</Note><Note>{"// app icon · dark"}</Note><Note>{"// v1.4 · 30 nov 2026"}</Note><Note>{"// riyadh · 14:00"}</Note>
        </p>
        <ul className={s.list}>
          <li>Start with <Code>{"// "}</Code>, one to four words, set in Geist Mono capitals. Parts joined with <Code> · </Code>.</li>
          <li>Nouns and facts, not sentences. No full stop.</li>
          <li>In Arabic layouts they stay in English, as part of the graphic. A note that carries real information is translated.</li>
        </ul>
      </Section>

      <Section title="Arabic">
        <p>Arabic is a launch language, so it&apos;s written with the same care as English, not translated after.</p>
        <ul className={s.list}>
          <li><b>Register.</b> Simple Modern Standard Arabic. Short, everyday words over formal ones.</li>
          <li><b>Gender.</b> Buttons use the noun of the action (<span className={s.ar} style={{ display: "inline" }}>حفظ، إرسال، حذف</span>); messages use the passive or a noun instead of &ldquo;you did&rdquo;.</li>
          <li><b>Digits.</b> Western digits, 0 to 9, for times, money and counts.</li>
          <li><b>Right to left.</b> Layout, arrows and back buttons mirror. The logo, the mark, media controls and charts don&apos;t.</li>
          <li><b>The name.</b> &ldquo;nod&rdquo; stays in Latin letters inside Arabic text. Written in Arabic letters it reads as &ldquo;we&apos;d like&rdquo;, so there&apos;s no Arabic wordmark. Mind stays &ldquo;Mind&rdquo; too.</li>
          <li><b>Money.</b> The local currency with its Arabic abbreviation (40 ر.س), the symbol for others (€40).</li>
        </ul>
      </Section>
    </>
  );
}

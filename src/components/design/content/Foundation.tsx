import BrandIdea from "../demos/BrandIdea";
import { Card, docStyles as s, Note, Section, Tile } from "../kit";

const JOBS = [
  ["// a car wash and detailing service", "A small business on the move", "A job board of bookings, a crew panel with who's where, the locations, and the customer chats next to the jobs. Not a CRM, and it doesn't need to be."],
  ["// an event or an operation", "A crew under pressure", "Stops on a schedule, who's on what, what's been paid, what just changed, and everyone seeing it at once."],
  ["// a design project", "A team and its references", "Tasks and decisions in the chat, files with the client, and a private Mind full of references from Explore."],
  ["// a training plan", "A coach and a group", "Sessions as a plan, the workout as a checklist, progress on the dashboard, the group cheering in the chat."],
  ["// a feature or a launch", "A product team", "A board for the work, polls for decisions, a launch day planned stop by stop."],
  ["// you, your way", "The one who wants it exactly right", "Collects everything that matters and arranges it their way. nod gives them the tools, not one fixed setup."],
];

const TRAITS = [
  ["Precise", "not cold"],
  ["Current", "not trendy"],
  ["Capable", "not complicated"],
  ["Together", "not crowded"],
  ["Yours", "not one size fits all"],
];

export default function Foundation() {
  return (
    <>
      <Section title="Our story">
        <p>Every job done with other people has a group chat: a project, an event, a crew, a small business. It&apos;s where the plan gets made, where the photo of the receipt goes, where someone asks for the address for the third time.</p>
        <p>The chat can&apos;t hold the work, though. The list lives in a spreadsheet, the budget in someone&apos;s notes, the payment in another app, and the latest plan in whoever posted last. People scroll, ask again, and fall behind.</p>
        <p>nod gives the group a common place and each person a place of their own. In the group, boards, plans, checklists, polls, payments and files live in the chat as things you act on. In your own place, Mind collects what matters to you, Explore brings ideas from everyone else, and the dashboard shows everything you&apos;re part of.</p>
      </Section>

      <Section title="Purpose">
        <p className={s.quote}>Keep every group on the same page, <span>and give every person a place of their own.</span></p>
        <div className={s.grid2}>
          <Tile note="// the common place" title="The group, the operation">One page everyone shares, live.</Tile>
          <Tile note="// the private place" title="Yours">Collect what matters, arrange it exactly your way, get ideas from what others make.</Tile>
          <Tile note="// mission · every day" title="One place to run it">Give groups one place to talk, decide, plan, pay and keep track, and each person the tools to set things up their way.</Tile>
          <Tile note="// vision · where it leads" title="Anyone, anything">Anyone can run anything with other people, from one app that fits the way they work.</Tile>
        </div>
      </Section>

      <Section title="The brand idea">
        <p>On the same page, and on your own. nod is made of pages: the group&apos;s page, which everyone shares; your page, which is only yours; everyone else&apos;s pages, to get ideas from; and one view across all of them.</p>
        <BrandIdea />
        <p className={s.muted}>In words: &ldquo;Everyone&apos;s caught up.&rdquo; &ldquo;Same page.&rdquo; &ldquo;Make it yours.&rdquo; In motion: items sliding into place on the shared page, and being kept on yours.</p>
      </Section>

      <Section title="Audience">
        <p>Anyone running something with other people. nod is a set of pieces (chat, boards, plans, checklists, polls, payments, places, Mind, Explore, the dashboard) that people put together to fit the job, so the audience is best described by what they run.</p>
        <div className={s.grid2}>
          {JOBS.map(([note, title, body]) => <Tile key={title} note={note} title={title}>{body}</Tile>)}
        </div>
        <p className={s.muted}>The first users are work groups. The same pieces already fit trips, families and clubs, so the audience grows without changing the product.</p>
      </Section>

      <Section title="Positioning">
        <p>For anyone running something with other people, nod is one app with a common place for the group and a private place for each person. It brings the conversation, the work and the money together, and lets each person shape their own corner of it.</p>
        <ul className={s.list}>
          <li><b>Instead of a WhatsApp group,</b> where plans and decisions get buried.</li>
          <li><b>Instead of docs and sheets,</b> where lists, budgets and schedules go out of date.</li>
          <li><b>Instead of task and money apps,</b> one more login for every to-do, poll and bill.</li>
        </ul>
        <p><b>Pieces, not a template.</b> nod isn&apos;t a CRM or a project tool with one fixed way of working. <b>Not an office tool</b> either: it&apos;s for people who already live in a messenger.</p>
      </Section>

      <Section title="Personality">
        <p>A good operations lead who also respects how you like to work: knows the latest, says it in one line, keeps everyone in it, and hands you the tools to set things up your way.</p>
        <Card style={{ margin: "24px 0" }}>
          {TRAITS.map(([word, not], i) => (
            <div key={word} style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: 16, padding: "16px 20px", boxShadow: i ? "inset 0 1px 0 var(--line)" : undefined }}>
              <span style={{ fontFamily: "var(--font-outfit)", fontSize: 26, fontWeight: 600, letterSpacing: "-.02em" }}>{word}</span>
              <Note>{`// ${not}`}</Note>
            </div>
          ))}
        </Card>
      </Section>

      <Section title="The name">
        <p><b>nod.</b> Always lowercase, including at the start of a sentence and in the logo. Said like the word.</p>
        <p>A nod is the smallest signal there is: I&apos;ve seen it, I agree, let&apos;s go. When everyone in a group nods, the group is on the same page.</p>
        <ul className={s.list}>
          <li>Write the parts of nod as names: Mind, Explore, Dashboard. Not &ldquo;nod Mind&rdquo;.</li>
          <li>Don&apos;t use &ldquo;nod&rdquo; as a verb for our own features (&ldquo;nod it&rdquo;).</li>
          <li>The name waits on Reema&apos;s final word. If it changes, the rule stays: always lowercase.</li>
        </ul>
      </Section>

      <Section title="Messages">
        <p>No tagline: the name and the mark carry the brand. Where there&apos;s room for a sentence, one of three messages carries the story.</p>
        <div className={s.grid3}>
          <Tile note="// 01" title="Run it together.">Decide, plan, track and pay where you&apos;re already talking.</Tile>
          <Tile note="// 02" title="Make it yours.">Collect what matters, set it up your way, take ideas from others.</Tile>
          <Tile note="// 03" title="Fits any job.">A car wash, an event, a design project or a workout: the same pieces.</Tile>
        </div>
        <h3 className={s.h3}>Boilerplate</h3>
        <p className={s.muted}>nod is one app for running things with other people. Each group gets a common place to talk, decide, plan, pay and keep track, and each person gets a place of their own to collect what matters and set things up their way. Small businesses, crews, teams and coaches use nod to run their work, from a car wash to a live event.</p>
      </Section>
    </>
  );
}

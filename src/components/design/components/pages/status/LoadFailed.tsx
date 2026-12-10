import { Code, Section } from "../../../kit";
import { ApiTable, Guidance } from "../../Api";
import { LoadFailedDemo, RetryLineDemo } from "../../demos/status-feedback";
import { Source, Usage } from "../../Parts";
import { Preview } from "../../Preview";

const HERO = `const home = useFirstLoad("mind-home", { canFail: true, cached: true })

{home.state === "loading" ? <FolderSkeleton />
  : home.state === "failed" ? <LoadFailed what="your Mind" onRetry={home.retry} />
  : <Home />}`;

const USAGE = `<LoadFailed what="the collection" onRetry={load.retry} />`;

const LINE = `{failed && (
  <RetryLine onRetry={retry}>
    The book catalogues didn’t answer. Try again, or type it in yourself.
  </RetryLine>
)}`;

export default function LoadFailedPage() {
  return (
    <>
      <Preview code={HERO} minHeight={360}><LoadFailedDemo /></Preview>

      <Source slug="load-failed" />
      <Usage slug="load-failed" code={USAGE}>
        <p>It takes the whole space of what didn&apos;t come, since there&apos;s nothing behind it to look at. <Code>what</Code> finishes the sentence &quot;Couldn&apos;t load…&quot;: your Mind, Explore, search results, the collection&apos;s name.</p>
      </Usage>

      <Section title="On one line">
        <p><Code>RetryLine</Code> is for a lookup inside a form that didn&apos;t answer: a link that couldn&apos;t be read, a book search. The form still works, so say what they can do instead.</p>
        <Preview code={LINE} minHeight={220}><RetryLineDemo /></Preview>
      </Section>

      <Section title="Guidelines">
        <Guidance
          dos={[
            "Put it exactly where the thing would have been.",
            "Name what didn't load in the words the screen uses.",
            "Offer the way round it on a RetryLine: type the title yourself.",
          ]}
          donts={[
            "Use a toast for it. A toast goes away and leaves an empty screen.",
            "Show error codes or blame: Something went wrong, Error 503.",
            "Fail something that's on the phone already. Offline, show what's there.",
          ]}
        />
      </Section>

      <Section title="API reference">
        <ApiTable name="LoadFailed" props={[
          ["what", "string", "—", "What couldn't load, after \"Couldn't load\"."],
          ["onRetry", "() => void", "—", "Runs on Try again. Usually the hook's retry."],
        ]} />
        <ApiTable name="RetryLine" props={[
          ["children", "ReactNode", "—", "What didn't answer, and what to do instead."],
          ["onRetry", "() => void", "—", "Runs on Retry."],
        ]} />
      </Section>
    </>
  );
}

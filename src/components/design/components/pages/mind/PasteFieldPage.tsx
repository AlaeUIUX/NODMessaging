import { Code, Section } from "../../../kit";
import { ApiTable, Guidance } from "../../Api";
import { PasteLink, PasteOnly, PasteSearch } from "../../demos/mindFields";
import { Source, Usage } from "../../Parts";
import { Preview } from "../../Preview";

const HERO = `const [url, setUrl] = useState("")

<PasteField
  value={url}
  onChange={setUrl}
  icon={<IconLink size={18} />}
  label="Link"
  placeholder="Paste or type a link"
  pick={(text) => findUrl(text) ?? text}
/>`;

const USAGE = `<PasteField value={url} onChange={setUrl} icon={<IconLink size={18} />} label="Link" placeholder="Paste or type a link" />`;

const SEARCH = `<PasteField
  value={q}
  onChange={setQ}
  type="search"
  icon={<IconSearch size={18} />}
  label="Find a book"
  placeholder="Title, author or ISBN"
/>`;

const BUTTON = `<PasteButton
  onPaste={(text) => setUrl(text)}
  onRefused={(why) => setHint(why === "empty" ? "There’s nothing on the clipboard." : "Paste wasn’t allowed here.")}
/>`;

export default function PasteFieldPage() {
  return (
    <>
      <Preview code={HERO} minHeight={220}><PasteLink /></Preview>

      <Source slug="paste-field" />
      <Usage slug="paste-field" code={USAGE}>
        <p>People add a link by copying it from somewhere else, so Paste sits right in the field. Once there&apos;s text, Paste turns into a clear button. <Code>pick</Code> keeps only what you want from what was pasted: the link out of a sentence, say.</p>
      </Usage>

      <Section title="Search">
        <p><Code>type=&quot;search&quot;</Code> gives the phone a Search key instead of Go. Book search is built on it.</p>
        <Preview code={SEARCH} minHeight={200}><PasteSearch /></Preview>
      </Section>

      <Section title="Paste on its own">
        <p>The button alone, for a field of your own. The browser may ask first (iOS shows its own Paste bubble). When it won&apos;t share, <Code>onRefused</Code> says why; the field shows a line telling people to long-press and choose Paste instead.</p>
        <Preview code={BUTTON} minHeight={200}><PasteOnly /></Preview>
      </Section>

      <Section title="Guidelines">
        <Guidance
          dos={[
            "Name the field for screen readers with label, since the icon in front isn't read.",
            "Use pick for links: people paste whole messages.",
            "Keep the keyboard up: pressing Paste never takes focus from the field.",
          ]}
          donts={[
            "Paste on someone's behalf without a tap. Reading the clipboard always needs one.",
            "Use it for text people type themselves, like a name. Use a plain input.",
          ]}
        />
      </Section>

      <Section title="API reference">
        <ApiTable name="PasteField" props={[
          ["value", "string", "—", "What's in it."],
          ["onChange", "(v: string) => void", "—", "Runs as it's typed, pasted or cleared."],
          ["placeholder", "string", "—", "What goes in it, said plainly."],
          ["icon", "ReactNode", "—", "In front: a link, a search glass."],
          ["label", "string", "—", "Its name for screen readers; the clear button says Clear and this."],
          ["type", `"url" | "search"`, `"url"`, "Which keyboard and Return key the phone shows."],
          ["autoFocus", "boolean", "false", "Focus it when the sheet opens."],
          ["onEnter", "() => void", "—", "Return was pressed."],
          ["pick", "(text: string) => string", "—", "What to keep from pasted text."],
        ]} />
        <ApiTable name="PasteButton" props={[
          ["onPaste", "(text: string) => void", "—", "What was on the clipboard, trimmed."],
          ["onRefused", `(why: "empty" | "blocked") => void`, "—", "Nothing was there, or the browser said no."],
          ["label", "string", `"Paste"`, "The button's word."],
        ]} />
      </Section>
    </>
  );
}

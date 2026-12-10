import { Code, Section } from "../../../kit";
import { ApiTable, Guidance, Tree } from "../../Api";
import { Source, Usage } from "../../Parts";
import { Preview } from "../../Preview";
import { InboxHeaderDemo, StatusBarDemo, TabBarDemo } from "../../demos/browseInbox";

/* ===========================================================================
   Tab bar
   =========================================================================== */

const TABS = `<div className={styles.navDock}>
  <nav className={\`\${styles.navCapsule} \${styles.liquid}\`} aria-label="Primary">
    <div className={styles.navTabs}>
      <span className={styles.navLens} style={{ "--x": \`\${index * 100}%\`, width: "calc(100% / 4)" }} aria-hidden="true" />
      {TABS.map((t) => (
        <button key={t.id} className={\`\${styles.navItem} \${tab === t.id ? styles.navOn : ""}\`}
          onClick={() => choose(t.id)} aria-current={tab === t.id ? "page" : undefined}>
          <span className={\`\${styles.tabIcon} \${nav.icon}\`}>
            <MaskIcon src={t.icon} w={t.w} h={t.h} />
            {dots[t.id] && <span className={\`\${nav.dot} \${nav[dots[t.id]]}\`} />}
          </span>
          {t.label}
        </button>
      ))}
    </div>
  </nav>
</div>`;

export function TabBarPage() {
  return (
    <>
      <Preview code={TABS} minHeight={240}><TabBarDemo /></Preview>

      <Source slug="tab-bar">
        <p>It lives inside <Code>Inbox.tsx</Code> as <Code>NavDock</Code> and isn&apos;t exported: the inbox is the only screen with tabs. To use it elsewhere, export it or build the same markup from these classes.</p>
      </Source>
      <Usage slug="tab-bar" code={`<NavDock tab={tab} onTab={setTab} dots={{ chats: "unread", mind: "sort" }} />`}>
        <p>Four tabs, Chats, Mind, Dashboard and Explore, in one capsule of liquid glass floating over the screen&apos;s foot. A lens sits under the open tab; when you switch it squashes as it travels for 220ms and settles, like a liquid rather than a slide. The icons are the Figma ones, drawn through a mask so they follow the text colour.</p>
      </Usage>

      <Section title="Dots">
        <p>A tab can carry a dot: Chats when something is unread, Mind while things wait to be sorted or someone asks for access. Screen readers hear it as part of the tab&apos;s name: Chats, unread messages. A tab can also get a small nudge (<Code>ping</Code>), as Mind does when you save something from a chat.</p>
        <Preview code={`<NavDock tab="chats" onTab={setTab} dots={{ chats: "unread", mind: "sort" }} />`} minHeight={240}><TabBarDemo dots /></Preview>
      </Section>

      <Section title="Guidelines">
        <Guidance
          dos={["Keep it to four.", "Let the content scroll under it: the bottom edge blurs into the glass."]}
          donts={["Put a count in a tab. A dot is enough; the count is in the list.", "Hide it while scrolling."]}
        />
      </Section>

      <Section title="API reference">
        <ApiTable name="NavDock (in Inbox.tsx)" props={[
          ["tab", `"chats" | "mind" | "analytics" | "explore"`, "—", "The open tab."],
          ["onTab", "(tab) => void", "—", "Another tab was tapped."],
          ["dots", `Partial<Record<Tab, "unread" | "sort" | "request">>`, "—", "Which tabs carry a dot, and why."],
          ["ping", "Tab | null", "—", "Gives a tab a small nudge."],
        ]} />
      </Section>
    </>
  );
}

/* ===========================================================================
   Inbox header
   =========================================================================== */

const HEADER = `<header className={styles.profile}>
  <div className={styles.profileRow}>
    <div className={styles.profileId}>
      <button className={\`\${styles.profileAvatar} \${styles.avatarBtn}\`} onClick={openSettings} aria-label="Settings">
        <Avatar glyph={initials(me.fullName)} tone={me.tone} photo={me.photo} size={40} shape="circle" />
        <span className={styles.orgBadge}><Logo size={12} /></span>
      </button>
      <div className={styles.profileText}><b>Your inbox</b><span>@{me.username}</span></div>
    </div>
    <button className={styles.plusBtn} aria-label="New message" onClick={openNewChat}>…</button>
  </div>
  <label className={styles.searchBar}>
    <MaskIcon src="/nod/search.svg" w={16} h={16} />
    <input placeholder="Search chats" aria-label="Search chats" />
  </label>
</header>

<div className={styles.chips} role="tablist">
  {chips.map((c) => (
    <button key={c.id} role="tab" aria-selected={filter === c.id}
      className={\`\${styles.chip} \${filter === c.id ? styles.chipOn : ""}\`}>{c.label}</button>
  ))}
</div>`;

export function InboxHeaderPage() {
  return (
    <>
      <Preview code={HEADER}><InboxHeaderDemo /></Preview>

      <Source slug="inbox-header">
        <p>Markup inside <Code>Inbox.tsx</Code>, not a component of its own: these are the classes it&apos;s built from.</p>
      </Source>
      <Usage slug="inbox-header" code={`<header className={styles.profile}>…</header>`}>
        <p>Your avatar on the left opens Settings; the small mark on it says you&apos;re on nod. Under it, your number or username. The plus opens New chat, with a count when invitations wait. Search filters the list as you type. The chips under it filter by All, Unread, Favourites, DMs, Groups and your own lists, and search stays inside the one you&apos;re on; the last chip, a plus, makes a list.</p>
      </Usage>

      <Section title="Composition">
        <Tree lines={[
          "profile",
          "├── profileRow",
          "│   ├── avatar → Settings   orgBadge",
          "│   ├── Your inbox · @username",
          "│   └── plus → New chat     plusBadge",
          "├── searchBar",
          "└── chips                   All, Unread 3, Favourites, DMs, Groups, lists, +",
        ]} />
      </Section>

      <Section title="Guidelines">
        <Guidance
          dos={["Show the unread count on the Unread chip.", "Keep search one tap away, always at the top."]}
          donts={["Put settings behind a gear. Your face is the way in.", "Add a chip for every list someone might want: they make their own."]}
        />
      </Section>
    </>
  );
}

/* ===========================================================================
   Status bar
   =========================================================================== */

export function StatusBarPage() {
  return (
    <>
      <Preview code={`<StatusBar />`} minHeight={180}><StatusBarDemo /></Preview>

      <Source slug="status-bar" />
      <Usage slug="status-bar" code={`<div className={styles.screen}>
  <StatusBar />
  …
</div>`}>
        <p>The first thing in every screen. It sits across the top, absolutely, at the height of the phone&apos;s top inset, and draws the time on the left and signal, wifi and battery on the right in the text colour. It&apos;s hidden from screen readers: it&apos;s the phone&apos;s, not the app&apos;s. At phone width (520px and under), where the real phone draws its own, it keeps its height and hides what&apos;s in it: open this page on a phone and the demo is an empty bar.</p>
      </Usage>

      <Section title="Another time">
        <p><Code>left</Code> changes what&apos;s on the left, for screenshots and the lock screen.</p>
        <Preview code={`<StatusBar left="14:02" />`} minHeight={180}><StatusBarDemo left="14:02" /></Preview>
      </Section>

      <Section title="Guidelines">
        <Guidance
          dos={["Leave room for it: content starts under the top inset."]}
          donts={["Put app content in it.", "Show the real clock: 9:41 keeps screenshots calm."]}
        />
      </Section>

      <Section title="API reference">
        <ApiTable name="StatusBar" props={[["left", "string", `"9:41"`, "What's on the left."]]} />
      </Section>
    </>
  );
}

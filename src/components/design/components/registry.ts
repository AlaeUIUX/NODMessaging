import { BROWSE } from "./meta-browse";
import { CARDS } from "./meta-cards";
import { MESSAGES } from "./meta-messages";
import { MIND } from "./meta-mind";
import { OPS } from "./meta-ops";
import { STATUS } from "./meta-status";

/**
 * The components the docs cover, in the order they're listed. Each one is a
 * real piece of the app: `source` is where it lives, `importFrom` is what you
 * write to use it. Page bodies are in ./pages (see ./index.ts).
 */

export type CompGroup =
  | "Actions" | "Inputs" | "Overlays" | "Menus" | "Pickers" | "Lists" | "Identity"
  | "Messages" | "Cards" | "Feedback" | "Data" | "Mind" | "Explore" | "Chrome" | "Operations";

export interface CompPage {
  slug: string;
  title: string;
  group: CompGroup;
  /** One sentence under the title, as shadcn does. */
  description: string;
  /** The file it lives in. */
  source: string;
  /** The import line(s) to use it. */
  importFrom: string;
  /** The styles it reads. */
  styles: string;
}

export const COMP_GROUPS: CompGroup[] = [
  "Actions", "Inputs", "Overlays", "Menus", "Pickers", "Lists", "Identity",
  "Messages", "Cards", "Feedback", "Data", "Mind", "Explore", "Chrome", "Operations",
];

const BASE: CompPage[] = [
  {
    slug: "button",
    title: "Button",
    group: "Actions",
    description: "Five shapes of button, each for one kind of job: a form's main action, a second choice, an inline action, an icon, and Send.",
    source: "src/components/chat/chat.module.css",
    importFrom: `import styles from "@/components/chat/chat.module.css"`,
    styles: "chat.module.css · .primaryWide .secondaryWide .pillBtn .circleBtn .sendBtn",
  },
  {
    slug: "switch",
    title: "Switch",
    group: "Actions",
    description: "An iOS switch for a setting that's on or off and takes effect straight away.",
    source: "src/components/chat/ui.tsx",
    importFrom: `import { Toggle } from "@/components/chat/ui"`,
    styles: "chat.module.css · .toggle",
  },
  {
    slug: "segmented-control",
    title: "Segmented control",
    group: "Actions",
    description: "Two to four choices side by side, one picked, with a lens that slides to it.",
    source: "src/components/chat/ui.tsx",
    importFrom: `import { Segmented } from "@/components/chat/ui"`,
    styles: "chat.module.css · .segmented",
  },
  {
    slug: "sheet",
    title: "Sheet",
    group: "Overlays",
    description: "A bottom sheet with the iOS header: Cancel, the title, and one action. Pull it down to close.",
    source: "src/components/chat/ui.tsx",
    importFrom: `import { Sheet } from "@/components/chat/ui"`,
    styles: "chat.module.css · .bsheet .bsheetHead .bsheetBody",
  },
  {
    slug: "alert",
    title: "Alert",
    group: "Overlays",
    description: "An iOS alert before something hard to take back: what happens, the action, and Cancel.",
    source: "src/components/chat/ui.tsx",
    importFrom: `import { ConfirmAlert, PermissionAlert } from "@/components/chat/ui"`,
    styles: "chat.module.css · .alertScrim .alert .alertActions",
  },
  {
    slug: "date-picker",
    title: "Date picker",
    group: "Pickers",
    description: "A row with a label and the date in a pill. Tapping the pill pops a calendar up beside it.",
    source: "src/components/chat/DatePicker.tsx",
    importFrom: `import { DateField } from "@/components/chat/DatePicker"`,
    styles: "datepicker.module.css · .dateRow .datePill .cal",
  },
  {
    slug: "time-picker",
    title: "Time picker",
    group: "Pickers",
    description: "A time in a pill that opens the iOS wheels: hours, minutes and, where the phone uses it, AM and PM.",
    source: "src/components/chat/TimeWheel.tsx",
    importFrom: `import { DateTimeField, TimeField, TimePill } from "@/components/chat/TimeWheel"`,
    styles: "timewheel.module.css · datepicker.module.css",
  },
  {
    slug: "more-options",
    title: "More options",
    group: "Lists",
    description: "The choices most people never touch, folded under one row that says what's set.",
    source: "src/components/chat/ui.tsx",
    importFrom: `import { MoreOptions } from "@/components/chat/ui"`,
    styles: "chat.module.css · .moreOptions",
  },
  {
    slug: "swipe-to-delete",
    title: "Swipe to delete",
    group: "Lists",
    description: "A line in a list you swipe left to delete. The line stays still; Delete grows in from the edge.",
    source: "src/components/chat/SwipeLine.tsx",
    importFrom: `import { SwipeLine } from "@/components/chat/SwipeLine"`,
    styles: "chat.module.css · .swipeLine .swipeLineAct",
  },
  {
    slug: "avatar",
    title: "Avatar",
    group: "Identity",
    description: "A person or a group: their photo, or their initials on their tone. A rounded square by default.",
    source: "src/components/chat/Avatar.tsx",
    importFrom: `import Avatar from "@/components/chat/Avatar"`,
    styles: "chat.module.css · .avatar .presence",
  },
  {
    slug: "icons",
    title: "Icons",
    group: "Identity",
    description: "Every icon in the app, from Tabler's outline set, at one line weight.",
    source: "src/components/chat/Icons.tsx",
    importFrom: `import { IconBell } from "@/components/chat/Icons"`,
    styles: "none: icons draw in currentColor",
  },
];

/*
 * Each area's pages are listed in its own meta-*.ts (plain data, no imports
 * of components), so areas can be written side by side. Order within a group
 * follows the order here.
 */
export const COMPONENTS: CompPage[] = [...BASE, ...MESSAGES, ...CARDS, ...STATUS, ...BROWSE, ...MIND, ...OPS].sort(
  (a, b) => COMP_GROUPS.indexOf(a.group) - COMP_GROUPS.indexOf(b.group),
);

/** The groups that have at least one page, in order. */
export const USED_GROUPS = COMP_GROUPS.filter((g) => COMPONENTS.some((p) => p.group === g));

export const compBySlug = (slug: string) => COMPONENTS.find((c) => c.slug === slug);

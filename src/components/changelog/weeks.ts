/**
 * The changelog, a week at a time (weeks start on Monday). Newest first.
 * Each week has a short summary for the list and sections for its sheet.
 * An article sits among the weeks, on its own day: one piece of work told on its own.
 * Media lives in public/changelog (this project's recordings and stills) and
 * public/updates (the clips made for the week of 2 November).
 */

export type Media =
  /**
   * A recording or still of the app in its iPhone, the whole device, on a card. `label` names it in a pair.
   * `focus` (0 top, 1 bottom) is the part of the screen that matters: on a phone the device is shown
   * big enough to read and cropped to it.
   */
  | { kind: "video"; src: string; poster: string; alt: string; frame: "device"; label?: string; focus?: number }
  | { kind: "image"; src: string; alt: string; frame: "device"; label?: string; focus?: number }
  /** A 16:10 clip that already has its own stage (the 2 November clips). */
  | { kind: "video"; src: string; poster: string; alt: string; frame: "wide"; label?: undefined; focus?: undefined }
  /** A 16:10 still of a whole web page: the site around the prototype (the landing page, the design system). */
  | { kind: "image"; src: string; alt: string; frame: "wide"; label?: undefined; focus?: undefined };

export type Section = {
  id: string;
  title: string;
  /** A short label beside the title, e.g. "GAP 1". */
  tag?: string;
  text: string[];
  media?: Media[];
  /** Where to find it in the prototype. */
  try?: string;
};

export type Week = {
  /** The Monday it starts on (an article: its name); also its address, /changelog/<slug>. */
  slug: string;
  /** The week's number. An article has none. */
  n?: number;
  from: string;
  to: string;
  title: string;
  summary: string[];
  people: string[];
  /** Still being built: the work isn't all live yet. */
  open?: boolean;
  /** A page with more: the report behind an article. */
  link?: { href: string; label: string };
  cover?: Media[];
  sections: Section[];
};

const shot = (name: string, alt: string, label?: string, focus?: number): Media => ({ kind: "image", src: `/changelog/${name}.webp`, alt, frame: "device", label, focus });
const rec = (name: string, alt: string, label?: string, focus?: number): Media => ({ kind: "video", src: `/changelog/${name}.mp4`, poster: `/changelog/${name}.webp`, alt, frame: "device", label, focus });
const clip = (name: string, alt: string): Media => ({ kind: "video", src: `/updates/${name}.mp4`, poster: `/updates/${name}.webp`, alt, frame: "wide" });
const page = (name: string, alt: string): Media => ({ kind: "image", src: `/changelog/${name}.webp`, alt, frame: "wide" });

export const WEEKS: Week[] = [
  {
    slug: "gaps-applied",
    from: "2026-12-31",
    to: "2026-12-31",
    title: "Gaps applied: 29 missing pieces, now in the prototype",
    summary: [
      "We listed what nod still lacked next to the messaging apps people already use, then built it: what's needed before launch, the basics people expect, features that were only half finished, and a few new ideas.",
    ],
    people: ["Alae"],
    link: { href: "/gaps-applied/index.html", label: "See all 29, with pictures" },
    cover: [
      shot("gaps-ask", "Ask Mind: “What are a few tasks that I have from work?”, answered with the seven things left to do in Work.", undefined, .6),
      shot("gaps-chats", "Search chats: “What is blocking Charles?”, answered with what Charles said.", undefined, .3),
    ],
    sections: [
      {
        id: "launch",
        title: "Needed before launch",
        text: [
          "Report, block and delete account. Terms, privacy and licences in plain words. Deleting a message asks first and can be undone, and a group always keeps an admin.",
          "The main screens work in Arabic, right to left. When something breaks, only that piece says so, and the rest keeps working.",
        ],
        media: [shot("gaps-arabic", "A group chat in Arabic: the back button is at the top right and the bubbles are mirrored.", undefined, .4)],
      },
      {
        id: "basics",
        title: "Basics people expect",
        text: [
          "Voice messages with waves drawn from the real sound, forwarding and selecting several, links with a preview, video, photo zoom, stickers and GIFs, @all, and messages that resend themselves.",
        ],
        media: [shot("gaps-voice", "A voice message from Charles playing, its waves following the sound.", undefined, .5)],
      },
      {
        id: "finished",
        title: "Started, now finished",
        text: [
          "Every amount keeps its own currency. Bills, events, requests and reminders can be edited or cancelled, and reminders snoozed. You can share on Explore and have a page of your own.",
        ],
      },
      {
        id: "ideas",
        title: "New ideas",
        text: [
          "Ask in your own words, in Mind, in Search chats or inside one chat, and get a sentence back with where it came from. “What is blocking Charles?” tells a real blocker from “no blockers for now”.",
          "Also new: Catch me up, suggested cards, a private reminder on any message, Settle up, things that repeat, and Trip mode.",
        ],
        media: [shot("gaps-chats", "Search chats: “What is blocking Charles?”, answered with what Charles said.", undefined, .3)],
        try: "Chats, in the search field at the top.",
      },
      {
        id: "left",
        title: "What's left",
        text: [
          "The legal texts need a lawyer and the Arabic a native speaker. Reports, payments and calls need a developer. Ask follows rules on the phone, in English only.",
        ],
      },
    ],
  },
  {
    slug: "2026-12-07",
    n: 12,
    from: "2026-12-07",
    to: "2026-12-13",
    title: "A welcome for invited friends, invite emails, and the design system's components",
    summary: [
      "Open nod from a friend's invite and it now starts with that friend: their face, what they wrote, and one button in. The emails around an invite are designed too: the invite, one reminder, and a note back to your friend once you've joined.",
      "The design system gains its components, each a live piece of the app, and an Emails page. In the app, the Dashboard takes the backend's seven changes, and the words get plainer, with nod in lowercase everywhere.",
    ],
    people: ["Alae"],
    cover: [shot("invite-welcome", "The welcome from an invite: Reema's face and her message, a blue typing bubble, “Reema invited you to nod” and a Join Reema button.", undefined, .45)],
    sections: [
      {
        id: "invited",
        title: "Welcomed by the friend who invited you",
        text: [
          "An invite link now opens on the friend who sent it: their face and name, their invite as a message, and your reply already typing. “Join Reema” goes straight to your phone number; “What’s nod?” shows the four slides first.",
          "Once you're in, your chat with that friend is open and ready. On a phone that's already signed in, the welcome shows over the app, with Not now to close it.",
        ],
        media: [shot("invite-welcome", "Reema's invite: her face, “Join me on nod, where we talk things through and keep what matters”, and a Join Reema button.", undefined, .45)],
        try: "nod-messaging.vercel.app/?invite=reema.",
      },
      {
        id: "emails",
        title: "Invite emails",
        text: [
          "Three emails around an invite: “Reema invited you to nod”, with her message and one button; “Reema is still waiting for you”, the one reminder, three days later; and “Sofia joined nod”, back to the friend who asked.",
          "They're built from the app's own colours, corners and type, with the nod mark at the top, in light and dark. They work in every mail app: Apple Mail and iOS Mail show them in Geist, the app's font; Gmail and Outlook fall back to the system's.",
        ],
        media: [page("design-emails", "The Emails page of the design system: the invite email from Reema, with tabs for Invite, Reminder and Joined.")],
        try: "Design system › Emails.",
      },
      {
        id: "components",
        title: "Components in the design system",
        text: [
          "Every piece the app is built from now has its own page: buttons, sheets, menus, pickers, cards, Mind and Operations. Each shows the real thing, live in an iPhone, with its code, how to use it and what it takes.",
          "The demos run on their own copy of the demo data, so trying them never changes your prototype.",
        ],
        media: [page("design-components", "The Sheet page: a live iPhone with the Venue crew chat, beside the docs' contents.")],
        try: "Design system › Components.",
      },
      {
        id: "dashboard",
        title: "The Dashboard, as the backend asked",
        text: [
          "Spending and Balances keep to one currency each. Other currencies show small beside the figure instead of being converted in, and the sheets switch between them. Spending also shows money paid back to you.",
          "Messages can be narrowed to whose messages and one chat or group; Busiest chats is now Who talks most. This week runs Monday to Sunday, Up next says “Started 10 min ago” for half an hour, and Needs you adds unread mentions and due reminders.",
        ],
        try: "the Dashboard tab.",
      },
      {
        id: "words",
        title: "Plainer words",
        text: [
          "nod is written in lowercase everywhere, and labels across the app say less. The bill form's Next moved up to the top bar, where iOS keeps it.",
        ],
      },
      {
        id: "small",
        title: "Smaller fixes",
        text: [
          "In Settings, Log out leaves just this identity and stays plain. Log out of all identities shows only when you have two or more, in red, and asks first, naming everyone it signs out.",
          "In a plan stop, the time is a field like the price beside it, the same size and shape, with the clock at its end.",
        ],
        try: "Settings, at the bottom.",
      },
    ],
  },
  {
    slug: "2026-11-30",
    n: 11,
    from: "2026-11-30",
    to: "2026-12-06",
    title: "A home for the prototype, the design system, and an endless Explore",
    summary: [
      "The prototype has a home. nod-messaging.vercel.app now opens on the live phone, with the design system beside it at /design and this changelog in the same place. All three share one top bar and follow your device's light or dark mode.",
      "In the app, Explore is an endless feed that grows where you tap, and sending something from Mind into a chat shows every kind of item the same way, at the same size.",
    ],
    people: ["Alae"],
    cover: [page("home", "The home page: Every group on the same page, and below it the live phone on its stage, open on the inbox.")],
    sections: [
      {
        id: "home",
        title: "The prototype's new home",
        text: [
          "The home page opens on the live phone: tap anything in it, as before. The headline reads “Every group on the same page.” Point at “group” and it becomes “Every person on their own Mind.”",
          "Above the phone, a picker switches between iPhones, from the SE to the 18 Pro Max, each at its real size with its own notch, Dynamic Island or home button.",
          "Under the phone, the four pages of nod (the group's page, your own, everyone's, and every page at once) are drawn with the app's real pieces. Point at one and it plays what it does.",
        ],
        media: [page("home", "The home page: the headline, the two buttons, and the live phone on its stage with the device picker.")],
        try: "nod-messaging.vercel.app.",
      },
      {
        id: "design",
        title: "The design system, at /design",
        text: [
          "The brand (what nod is, how it talks, its logo) and the app's foundations (colour, type, shape, depth and glass, motion), each with live examples you can change, in light and dark. Every page can be copied whole or linked to.",
          "This is an early first version. The brand will change as nod's positioning settles, and Components come next.",
        ],
        media: [page("design-system", "The design system's home: How nod looks, speaks and moves, the logo with its construction lines, and the Brand pages below.")],
        try: "Design system, in the top bar.",
      },
      {
        id: "theme",
        title: "One top bar, one theme",
        text: [
          "The home page, the design system and the changelog share the same top bar and the same theme: light, dark, or your device's, chosen once for all three. The changelog now uses the app's colours.",
        ],
      },
      {
        id: "explore",
        title: "Explore is an endless feed",
        text: [
          "The wall keeps filling as you scroll, from six places: what sits near your collections, people you follow, topics, fresh picks, groups, and a few surprises. What you open, save and send decides what comes next.",
          "Tap a picture and similar ones grow in right after it. Hold one to save it, send it, find similar ones or say you're not interested, with Undo. The top bar folds into a glass search bar as you scroll.",
        ],
        media: [shot("explore-feed", "Explore's feed: For you and Following, then a wall of pictures: coffee, mountains above the clouds, a plate of noodles, a cinema, a notebook.", undefined, .4)],
        try: "the Explore tab.",
      },
      {
        id: "send-items",
        title: "Every kind of item, sent the same way",
        text: [
          "Sending something from Mind into a chat lists every kind of item at the same size: a square that shows it, its name, and one line about it with its collection.",
          "The square is the thing itself where it has a look: a palette's colours, a photo, a book's cover, a date on a calendar page, a ring for a checklist or a goal. Where it doesn't, it's a plain sign: a page for a note, a bell for a reminder (orange when it's close, red once it's past), the currency for money (green once it's paid).",
        ],
        media: [shot("mind-items", "Send from Mind in the chat with Reema: a palette picked, then a photo, a PDF, a quote, a paid deposit, an exam date, a grammar book at 32%, a reminder and a habit.", undefined, .42)],
        try: "a chat › + › Item.",
      },
    ],
  },
  {
    slug: "2026-11-23",
    n: 10,
    from: "2026-11-23",
    to: "2026-11-29",
    title: "Swipe to delete, iPhone time wheels, and Vanessa's card brief",
    summary: [
      "This week answers Vanessa's product brief for the cards in a chat. A checklist line swipes away the way a row does in Reminders, a plan can be renamed and lose a day, a reminder's notification opens on its card, and Location searches real places instead of four fixed ones.",
      "Every time is now picked on the iPhone's own wheels, and the forms got simpler: a poll folds its extra settings away, an event's start is one row, a plan is made in four steps, and Sort shows each kind of thing the way it looks.",
    ],
    people: ["Alae"],
    cover: [shot("checklist-swipe", "A checklist in a chat with Salman, one line swiped to show a red Delete at its edge.", undefined, .52)],
    sections: [
      {
        id: "swipe",
        title: "Swipe a checklist line to delete it",
        text: [
          "Swipe a line to the left and a red Delete grows in from the edge, under your finger. The checkbox and the words stay where they are. A short swipe leaves Delete there to tap.",
          "Swipe past the same point as in the chat list (where a long swipe archives) and Delete takes over the whole line, with the same spring and a small vibration. Let go and the line is deleted. Undo on the note at the bottom puts it back where it was.",
          "Only people who can edit the checklist can swipe. With a keyboard, the Delete key does the same.",
        ],
        media: [shot("checklist-swipe", "The Move prep checklist with Pack the kitchen swiped open, Delete in red at the edge.", undefined, .52)],
        try: "open the chat with Salman › swipe left on a line of Move prep.",
      },
      {
        id: "time",
        title: "Times on the iPhone's wheels",
        text: [
          "Every time is a pill that opens the wheels beside it: hour, minutes in steps of five, and AM or PM where your region uses it. They spin, snap, go round and round, tick at every step, and set the time as they turn. Tap outside to close them.",
          "It's in a new plan's stops, a stop in an open plan, an event's start and a reminder in Mind. A plan stop has Anytime under the wheels, for a stop without a time.",
          "For Vanessa: this stands in for the system date picker (UIDatePicker), the compact pill that opens the wheels, with minutes in steps of five. The prototype draws its own copy so it can show which one to use.",
        ],
        media: [
          shot("time-plan", "A new plan's stop, Brunch, with the wheels open on 11:30 AM and Anytime underneath.", "Plan stop", .5),
          shot("time-event", "A new event: Starts, with the day in one pill and 7:00 PM in the other, the wheels open over it.", "Event", .58),
        ],
        try: "a chat › + › Plan or Event.",
      },
      {
        id: "plan",
        title: "Rename a plan, or remove a day",
        text: [
          "In an open plan the name has a pencil: tap it to rename. Each day has a bin once there's more than one. A day goes with its stops, and Undo brings it all back.",
          "Both are new shared changes, so the server needs to handle them (renaming, removing a day) like it handles adding a stop.",
        ],
        media: [shot("plan-open", "The open Vienna weekend plan: the name with a pencil, and a bin beside each day.", undefined, .3)],
        try: "the chat with Charles › Vienna weekend › Open plan.",
      },
      {
        id: "notify",
        title: "A reminder's notification opens on its card",
        text: [
          "Tapping a reminder's notification opens its chat scrolled to the card, which flashes. If that chat is already open, it scrolls there. Plan stops and tasks that come due do the same.",
        ],
      },
      {
        id: "location",
        title: "Search for a place",
        text: [
          "The Location sheet starts with a search for places and addresses, nearest first. Send current location uses where the phone really is, places you've sent come back under Recent, and Directions open the exact spot.",
          "Live sharing now says it plainly: your pin moves while NOD is open on your phone, and when it's closed people see where you last were.",
          "The prototype searches OpenStreetMap, through our own server so phones don't contact it directly. On iPhone it would be Apple's own place search (MapKit).",
        ],
        media: [shot("location-search", "The Location sheet searching ramen: places in Vienna, nearest first, each with its address.", undefined, .3)],
        try: "a chat › + › Location.",
      },
      {
        id: "forms",
        title: "Simpler forms",
        text: [
          "A poll keeps several answers, anonymous votes and when it closes under More options, folded until you want them. The poll, checklist, reminder, event, location and plan forms are plain white, so switches and fields are easier to see.",
          "An event's start is one row: the day in one pill, the time in the other. A plan is made in four steps (its name, the day, the stops, a last look) with Next until the end, and no templates.",
        ],
        media: [shot("poll-more", "A new poll with two options and More options folded: One answer, Names shown, Closes in 24 hours.", undefined, .78)],
        try: "a chat › + › Poll.",
      },
      {
        id: "sort",
        title: "Sort shows each thing as itself",
        text: [
          "In Sort, each kind of thing has its own card: a book with its cover, author and year, a video with its still, a link with its site, a palette with its swatches, a flashcard's front, a quote, a note. The cards waiting behind are solid, so nothing shows through.",
          "A flashcard in Mind opens with a tap, and its front and back can be changed there. In its sheet, a tap flips it.",
        ],
        media: [shot("sort-faces", "Sort with a book: the cover of Hammer's German Grammar, its author, year and pages, and Reading.", undefined, .62)],
        try: "Mind › Sort.",
      },
      {
        id: "requests",
        title: "Access requests in one place",
        text: [
          "Every request for something of yours is in one sheet: who, what, view or edit, and when, with Decline and Allow. Mind shows an Asking for access row, collection cards carry a red count, and the Mind tab a red dot. Requests that came while the app was closed wait there.",
          "An empty Mind shows Shared with you above “Nothing of your own yet”.",
        ],
        try: "Mind › Asking for access.",
      },
      {
        id: "lock",
        title: "A lock screen for notifications",
        text: [
          "The phone can be locked. Notifications then land on an iOS lock screen, stacked by app, and tapping one unlocks the phone and opens it.",
        ],
        try: "Developer › Phone › Lock the phone, then Someone asks for access.",
      },
      {
        id: "small",
        title: "Smaller fixes",
        text: [
          "Checklist lines line up with the card's title; a rule for bullet lists in messages was pushing them in. The Undo note now shows above an open sheet, where it can be tapped.",
          "On a phone, the changelog shows each iPhone big enough to read, cropped to the part that matters, and a pair swipes one at a time.",
        ],
      },
      {
        id: "open",
        title: "Still to decide",
        text: [
          "From Vanessa's brief, for later: changing a checklist's title, editing a poll's options after it's sent, editing or snoozing a reminder (with the reminders design, M3), links on plan stops, and named editors on plans.",
          "Server work the brief lists: clearing a poll vote, live location moving on other phones and Stop sharing sticking, and now renaming a plan and removing a day.",
        ],
      },
    ],
  },
  {
    slug: "2026-11-16",
    n: 9,
    from: "2026-11-16",
    to: "2026-11-22",
    title: "Send from Mind, and Vanessa's second Mind review",
    summary: [
      "This week answers most of Vanessa's second review of Mind, from 16 November. A chat's + sheet can send something from your Mind without leaving the chat, the words in anything you saved can be changed, and the Video form takes a video straight from your phone.",
      "When someone asks for access to something of yours, a notification tells you and takes you to the answer. Sort gets Skip for the thing you can't place yet, and a long collection name keeps its room on small phones.",
    ],
    people: ["Alae"],
    cover: [shot("mind-from-chat", "The + sheet in the NOD Team chat, with From Mind: Collection and Item.")],
    sections: [
      {
        id: "from-mind",
        title: "Send from Mind in a chat",
        text: [
          "A chat's + sheet has a From Mind row: Collection or Item. The picker searches your Mind; for one thing, it narrows by collection first.",
          "If the people in the chat can't see it yet, it offers to give them access as it sends. What lands in the chat is the live card, not a copy.",
        ],
        media: [
          shot("mind-from-chat", "The + sheet in the NOD Team chat: Media, then From Mind with Collection and Item.", "The + sheet"),
          shot("mind-pick", "Send a collection: German picked, and Give everyone here access with Can view and Can edit.", "Picking"),
        ],
        try: "open a chat › + › From Mind.",
      },
      {
        id: "details",
        title: "Change what a thing says",
        text: [
          "Tap anything in Mind and its sheet has a Details group where the words can be changed: a link's address, a note's text, a flashcard's front and back, who said a quote, who an amount is from, a book's author and year.",
          "Before, only the title and the status (paid, due, done) could change after adding.",
        ],
        media: [shot("mind-details", "Grammatik aktiv A1–B1 in Mind: its sheet with a Details group of Title, Author, Year and About.")],
        try: "Mind › tap a note, a link or a book.",
      },
      {
        id: "video",
        title: "A video from your phone",
        text: [
          "The Video form takes a link, as before, or a video from your phone or camera, up to 200 MB; anything bigger is turned away with a clear message. You see its length and size before adding it.",
          "While it uploads, a ring shows how far it's got; tap the ring to cancel. The card shows a still and the length, and the video plays right in its sheet.",
        ],
        media: [shot("mind-video", "The Video form on From your phone: Choose a video, up to 200 MB, or Record one.")],
        try: "Mind › + › Video.",
      },
      {
        id: "access",
        title: "Someone asks for access",
        text: [
          "When someone asks to view or edit something of yours, a notification says who and what. Tapping it opens the share sheet with their request waiting at the top: Decline or Allow.",
        ],
        media: [
          shot("mind-request-note", "A notification over Mind: Reema wants to edit German. Tap to answer.", "The notification"),
          shot("mind-request", "German's share sheet with Reema under Asking for access, and Decline and Allow.", "Tapping it"),
        ],
      },
      {
        id: "skip",
        title: "Skip in Sort",
        text: [
          "Sort had no way past a thing you couldn't place yet. Skip sets it aside, still in Unassigned for next time, and the next one steps forward.",
        ],
        media: [shot("mind-skip", "Sort, 1 of 2: a Tandem link to place, Skip at the top right and the collections to move it to.")],
        try: "Mind › Sort.",
      },
      {
        id: "small",
        title: "Long names on small phones",
        text: [
          "Inside a collection, search and filter sit next to ⋯ at the top. On a small phone, when a long name doesn't fit, they fold into ⋯ so the name keeps its room.",
        ],
      },
      {
        id: "open",
        title: "Still to decide",
        text: [
          "Three of Vanessa's gaps wait for a decision: two people editing a shared collection at once (M2), what happens to a change that lost to another (M1), and showing where a copy came from (M8). Reminders (M3) will get a design of our own.",
        ],
      },
    ],
  },
  {
    slug: "2026-11-09",
    n: 8,
    from: "2026-11-09",
    to: "2026-11-15",
    title: "A chat list that moves like iOS",
    summary: [
      "The chat list now works the way WhatsApp's does: drafts in the row, previews that say what a message is, swipes, an Archive, a hold-to-peek menu, Favourites and lists of your own.",
      "Everything that slides runs on springs that start from your finger's speed, with a light haptic at each threshold. A colour and icon pass makes NOD calmer: a softer blue, readable greys in dark mode and a new line icon set.",
    ],
    people: ["Alae"],
    cover: [rec("swipes", "Swiping chats in the list: Unread and Pin on the left, More and Archive on the right, then a long swipe that archives.")],
    sections: [
      {
        id: "swipes",
        title: "Swipe a chat",
        text: [
          "Swipe right for Unread and Pin, left for More and Archive. The buttons grow out of the edge with the row, full height, and the outer one takes over once you pass the threshold, so one long swipe archives without a tap.",
          "Let go early and the row springs back at the speed you let go. Crossing the threshold gives a small tick on iPhone.",
        ],
        media: [rec("swipes", "Swiping chats: Unread and Pin, More and Archive, then a full swipe that archives Jamshad's chat.")],
        try: "swipe any chat in the list, slowly and then all the way.",
      },
      {
        id: "archive",
        title: "Archive",
        text: [
          "Archived chats leave the list and wait behind an Archived row at the top, and the toast has Undo. Opening any chat clears the unread mark you set on it.",
        ],
        try: "swipe a chat all the way left, then tap Archived.",
      },
      {
        id: "hold",
        title: "Hold to peek",
        text: [
          "Hold a chat and it lifts into a preview of its latest messages, with a menu under it: Mark as read, Pin, Mute, Add to Favourites, Add to list and Archive. Tap the preview to open the chat.",
        ],
        media: [rec("hold", "Holding the NOD Team chat: a preview of its messages lifts up with a menu below, then a tap opens the chat.")],
        try: "press and hold any chat.",
      },
      {
        id: "drafts",
        title: "Drafts",
        text: [
          "Start a message and go back: the chat's row says Draft in blue with your words, and moves up to where it would be if you had sent it. Open the chat again and the message is still in the field, ready to finish.",
        ],
        media: [rec("drafts", "Typing a message to Reema, going back: her row reads “Draft: Can we move the review to Friday?” and moves up; opening it again, the words are still there.")],
        try: "start typing in a chat, go back, and look at its row.",
      },
      {
        id: "rows",
        title: "Previews and your own lists",
        text: [
          "Previews say what a message is (a photo, a voice note, a poll, a checklist, a board) with its icon, and ticks show whether yours was read.",
          "Favourites and lists you make yourself sit in the chips above the list, each with a count. The chips glide with momentum when you throw them, like a native scroll view.",
        ],
        try: "hold a chat › Add to list.",
      },
      {
        id: "motion",
        title: "Motion like iOS",
        text: [
          "The same three gestures, on last week's build and this week's: a short throw of the edge swipe back, a swipe to reply, and a throw down on the Add to message sheet.",
          "Last week, letting go mid-swipe finished on a fixed curve, judged by the average speed of the whole drag, so a short throw snapped back into the chat. Now every move continues from the finger's own speed on a spring, the way Core Animation does it, so the same throw carries you back to the list. Sheets didn't drag at all; now a throw sends them down.",
          "The photo viewer works the same way: a flick moves one photo and a pull down closes it. Rows that scroll sideways (chips, collections) glide and settle using the physics of the carousels on the Catalyst Design Lab site.",
        ],
        media: [
          rec("motion-before", "Last week: the edge swipe snaps back into the chat, and the sheet ignores the throw until Cancel.", "Last week"),
          rec("motion-after", "This week: the edge swipe carries on to the chat list, and the sheet flies down with the throw.", "This week"),
        ],
        try: "in a chat, swipe from the left edge and let go early; open + and throw the sheet down.",
      },
      {
        id: "sort",
        title: "Sort, without the swipe",
        text: [
          "Sort in Mind no longer asks you to swipe for German or Later. The things to sort sit in the middle as a small pile, always the same size. Pick a collection from the row under it and the item flies into it, and the one behind moves up without a flash. Search has its own line above the collections.",
        ],
        media: [rec("sort", "Sorting in Mind: the item in the middle flies into Trip ideas, then the next into German, until all is sorted.")],
        try: "Mind › Sort on the things-to-sort tray.",
      },
      {
        id: "colour",
        title: "A calmer blue, readable greys",
        text: [
          "We compared NOD with WhatsApp, Telegram, iMessage, Signal and Instagram. NOD's blue was much darker than any of theirs, so it's now a softer, brighter blue for links, buttons and your own bubbles, in both themes.",
          "In dark mode the secondary greys are easier to read, the surfaces lift off pure black, and the bars use a warm glass that matches the page. The chosen filter chip is a tint of the blue, and blue badges keep white numbers.",
        ],
        media: [shot("dark-inbox", "The chat list in dark mode, with the new blue badges and tinted All chip."), shot("dark-chat", "A chat in dark mode, with blue bubbles for your own messages.")],
        try: "Settings › Chats & appearance › Dark.",
      },
      {
        id: "icons",
        title: "New icons, quiet Settings",
        text: [
          "Every icon is now from Tabler, a calm line set, in place of the rounder Hugeicons that felt playful. The Settings icons lost their coloured tiles: a quiet grey line, like WhatsApp's, so the words lead.",
        ],
        media: [shot("settings", "Settings with the new line icons in a quiet grey.")],
        try: "tap your picture in the chat list for Settings.",
      },
    ],
  },
  {
    slug: "2026-11-02",
    n: 7,
    from: "2026-11-02",
    to: "2026-11-08",
    title: "Typing, pins and the answers to Gaps in Mind",
    summary: [
      "Typing shows who's typing and stays on while they type. Pins work like WhatsApp's, the Dashboard adds money up in one currency, and Mind answers the gaps in Vanessa's “Gaps in Mind” review: offline, failures, uploads, currencies, sharing and people who aren't contacts.",
    ],
    people: ["Alae"],
    cover: [clip("pins", "Two phones side by side: one pins a message and it flies into the bar under the header.")],
    sections: [
      {
        id: "typing",
        title: "Typing that holds",
        text: [
          "“Reema is typing” stays on for as long as she types. It used to vanish after 5 seconds. Groups show the faces of everyone typing, and “3 people are typing” in the header and the inbox, with the channel's name. Editing a sent message no longer says you're typing.",
        ],
        media: [clip("typing", "Typing indicators with faces in a group, staying on while people type.")],
        try: "open a second window as someone in NOD Team and type for a while.",
      },
      {
        id: "pins",
        title: "Pins, the WhatsApp way",
        text: [
          "Pinning asks for how long (24 hours, 7 days or 30 days) and the message flies into a bar under the header. Up to three pins; a tap on the bar goes to one and steps to the next. “You pinned a message” stays in the thread. In groups, pinning is a role permission.",
        ],
        media: [clip("pins", "Pinning a message: it flies into the pinned bar.")],
        try: "hold a message › Pin.",
      },
      {
        id: "money",
        title: "Money in one currency",
        text: [
          "Dashboard totals and charts add up in your main currency, at reference rates, marked “≈” when something was converted. Each bill keeps its own currency on its row. “Spent this month” now lists only this month.",
        ],
        media: [clip("money", "Dashboard money widgets adding up in one currency.")],
        try: "Settings › Currency.",
      },
      {
        id: "offline",
        title: "Offline",
        tag: "GAP 1",
        text: [
          "One quiet line: “Offline · showing what's on this phone”. New items wait with a clock and send themselves when the phone is back. Moving, deleting, sharing and edits are refused up front, with a toast that says what needs a connection.",
        ],
        media: [clip("offline", "Mind offline: new items wait to send.")],
        try: "Developer panel › Go offline.",
      },
      {
        id: "retry",
        title: "When NOD can't be reached",
        tag: "GAP 1",
        text: [
          "A change that fails comes back, and the toast names it (“Couldn't delete it. It's back.”) with Retry. A collection that can't load says so in its place, with Try again.",
        ],
        media: [clip("retry", "A failed delete coming back with Retry.")],
        try: "Developer panel › Force Mind & network failure.",
      },
      {
        id: "uploads",
        title: "Uploads",
        tag: "GAP 2",
        text: [
          "Photos and files land at once from the phone's copy, dimmed, with a ring (photo) or a thin bar (file). One that fails gets a retry arrow on its tile. Skeletons wait 300 ms, so quick loads don't flash.",
        ],
        media: [clip("uploads", "Photos uploading with a ring, files with a bar.")],
        try: "add an Image or a File to any collection.",
      },
      {
        id: "currency",
        title: "Currencies",
        tag: "GAP 7",
        text: [
          "The picker lists Recent, then Common, then All, and searches by code, name or country. Cards show the symbol, adding the code only when the symbol is shared ($, kr, ¥). A new amount starts in the last currency used, else the phone's region's.",
        ],
        media: [clip("currency", "The currency picker with Recent, Common and All.")],
        try: "add an Amount, tap the currency.",
      },
      {
        id: "shared",
        title: "Shared with you",
        tag: "GAP 8",
        text: [
          "One row on Mind home for everything others shared with you: collections first, then items, newest first. Swipe or hold for Save a copy (the row then reads “In your Mind”) or Hide, which leaves the owner's Mind alone.",
        ],
        media: [clip("shared", "Shared with you on Mind home.")],
        try: "Reset demo data, then Mind. Charles and Reema have shared something.",
      },
      {
        id: "unassigned",
        title: "Delete everything asks first",
        tag: "GAP 10",
        text: [
          "With shared items out of Unassigned, “Delete everything” means your own things. It asks first with the count on the button, and Undo brings it all back.",
        ],
        media: [clip("unassigned", "Delete everything asking first, with a count.")],
        try: "hold the “things to sort” tray.",
      },
      {
        id: "strangers",
        title: "People who aren't contacts",
        tag: "GAP 11",
        text: [
          "Sharing names people by their contact name, else @username, else “Someone on NOD”, with a silhouette instead of an initial. A request from someone we can't name says so, and Allow asks once before giving them access.",
        ],
        media: [clip("strangers", "A request from someone who isn't a contact.")],
        try: "open a link to your collection as a crew member (?as=noura) and ask to view.",
      },
    ],
  },
  {
    slug: "2026-10-26",
    n: 6,
    from: "2026-10-26",
    to: "2026-11-01",
    title: "Pins in the header and a locked ID",
    summary: [
      "A short week. Pinned messages got a home in the chat header, Operations' Needs you folds away, signing in has one way in, and your ID reads as locked when you edit your profile.",
    ],
    people: ["Alae"],
    sections: [
      {
        id: "pins-header",
        title: "Pins in the header",
        text: [
          "Pinning a message flew a copy of it into a pin button in the chat header, next to the board and the call. The pin opened every pinned message, to jump to or unpin, and pinned bubbles wore a small pin.",
          "The next week replaced the button with WhatsApp's bar under the header, after the review asked for it.",
        ],
      },
      {
        id: "needs-you",
        title: "Needs you folds away",
        text: ["In an Operation, Needs you folds under a chevron, so the zones come first when nothing is urgent."],
        try: "open EWC 2026 · Riyadh.",
      },
      {
        id: "sign-in",
        title: "One way in, a locked ID",
        text: [
          "Signed out, there's just Get started; the two buttons went to the same place. In Edit profile, your ID reads as locked: flat, dimmed and with a lock, since it can't change.",
        ],
        try: "Settings › Edit.",
      },
    ],
  },
  {
    slug: "2026-10-19",
    n: 5,
    from: "2026-10-19",
    to: "2026-10-25",
    title: "Operations: running a live event from a group",
    summary: [
      "Groups can be Operations: zones are channels, crews are roles and Command has its own permissions. A push-to-talk radio dictates on the phone itself. In Mind, saving something finally feels like something happened.",
    ],
    people: ["Alae"],
    cover: [shot("ewc", "The EWC 2026 · Riyadh Operation's #general channel, with crew updates.")],
    sections: [
      {
        id: "operations",
        title: "Operations in the app",
        text: [
          "The EWC 2026 · Riyadh Operation is seeded with 29 crew and four recruits. Any group can be created as, or turned into, an Operation: zones are channels, crews are roles, and Command can broadcast, move people and answer requests. Crew invite links work.",
          "A persona switcher shows every point of view, and a simulator keeps the venue talking: requests, issues and check-ins arrive through the day.",
        ],
        media: [shot("ewc", "Crew updates in the Operation's #general channel.")],
        try: "open EWC 2026 · Riyadh, and switch persona from Viewing as.",
      },
      {
        id: "radio",
        title: "A radio that writes down what's said",
        text: [
          "Push to talk, and the radio dictates live on the device (Moonshine, in a worker), streaming words while you talk, with a card for who's speaking. The browser's own engine is the fallback, and nothing made up is ever sent. The chat composer can dictate the same way.",
          "Calls on air show as an island: the picture, a live wave and the words on their own layer.",
        ],
      },
      {
        id: "drawer",
        title: "The drawer, the Log and the day",
        text: [
          "A Discord-style drawer (zones, channels, people) replaces the channel bar. The Live tab became a Log in folding stretches of time with its own filter. The day pill opens a Day sheet to finish, pause or go back a day, each confirmed; a paused day quiets the simulation.",
        ],
      },
      {
        id: "command-center",
        title: "Command Center",
        text: ["A clickable prototype at /command-center for running a live event from NOD: the console, the radio, insights and the phone screens, built from the hand-off spec."],
      },
      {
        id: "saving",
        title: "Saving feels like something happens",
        text: [
          "Anything added to Mind lands: it drops in with a slight tilt, a glint crosses it and a ring breathes out in its collection's colour. Save to Mind from a chat flies a copy of the message into Mind's mark on the toast.",
          "Things without a collection wait in a tray above the collections: a fanned pile, a count and Sort. When the last one is sorted, the tray goes in a puff and the collections slide up.",
        ],
        media: [shot("mind", "Mind home with the things-to-sort tray above the collections.")],
        try: "hold a message › Save to Mind.",
      },
      {
        id: "more",
        title: "Also",
        text: [
          "To-dos with checklists, reminders with quick times, progress with a unit, and pictures shown as pins. Shelf view gives each tag its own sideways row. A group is its square picture, the way a contact is their photo.",
        ],
      },
    ],
  },
  {
    slug: "2026-10-12",
    n: 4,
    from: "2026-10-12",
    to: "2026-10-18",
    title: "Mind keeps real things: books, videos, palettes",
    summary: [
      "Mind learned what things are: links fill in their titles, videos and books come with covers, palettes work like Coolors and dates pop a calendar. Collections can be shared, and everything saved without a home waits in Unassigned to be sorted.",
    ],
    people: ["Alae"],
    cover: [shot("german", "The German collection in Grid: an exam date, a book's progress, flashcards and a review.")],
    sections: [
      {
        id: "things",
        title: "Links, videos and books",
        text: [
          "Paste a link and its title fills itself in. A video is a link: the title, channel and still come from YouTube or Vimeo, and tapping it opens it already playing. Books search Apple Books and Open Library by title, author, ISBN or link, with covers, year and pages.",
        ],
        media: [shot("german", "A collection with a date, a book and flashcards.")],
        try: "Mind › German › + › Book.",
      },
      {
        id: "palettes",
        title: "Palettes and iOS dates",
        text: [
          "Palettes work like Coolors: change, lock, copy, add and remove colours, Generate (or Space) around the locked ones, with undo and redo. Dates are an iOS-style pill that pops up a calendar, also used for plans and task due dates.",
        ],
      },
      {
        id: "sharing",
        title: "Sharing",
        text: [
          "Share a collection or an item with people or by link, send it into a chat as a live card, ask for access, edit a shared copy, or make your own copy. Collections get Search, Filter (tags, date, type) and a menu.",
        ],
      },
      {
        id: "one-level",
        title: "One level, grouped by tags",
        text: [
          "Stacks and sections are gone: a collection holds its items side by side, and tags group them. Saved Minds were folded once on load, each stack's items tagged with the stack's name, so filtering by that tag gives the stack back.",
          "Things saved without a collection wait in Unassigned, with a Sort flow to give each a place. A chat whose save you sorted sends its next saves straight there.",
        ],
        media: [shot("trip", "Trip ideas in List: a checklist, a date and a link, grouped by their tags.")],
      },
      {
        id: "data-colours",
        title: "Data colours",
        text: ["Priority is red, orange, blue and stone instead of brick, mustard and periwinkle, and “soon” no longer reads as yellow. Every status has a text shade and a brighter mark shade, so charts and dots stop using colours meant for text."],
      },
    ],
  },
  {
    slug: "2026-10-05",
    n: 3,
    from: "2026-10-05",
    to: "2026-10-11",
    title: "Groups with channels, Explore and a Dashboard of widgets",
    summary: [
      "Spaces became groups, with text channels, roles and invitations. Explore picks collections, groups and things for you from what you keep. The Dashboard is now widgets you pick, size and arrange, with real charts.",
    ],
    people: ["Alae"],
    cover: [shot("nodteam", "NOD Team's #general channel: channel chips under the header, a poll and a stack of photos.")],
    sections: [
      {
        id: "groups",
        title: "Groups and channels",
        text: [
          "Create a group with a picture, name, description and colour, then invite people. Text channels sit as chips under the chat header, each with a topic, who can see it and who can post; the inbox shows one row per group with unread added up.",
          "Roles: Admin, Member and roles of your own with permissions. Invitations wait behind a red badge on +, and invite links join you straight in.",
        ],
        media: [shot("nodteam", "Channel chips under the group header.")],
        try: "open NOD Team and tap #design.",
      },
      {
        id: "explore",
        title: "Explore",
        text: [
          "A top pick, friends' recent saves and joins, groups for you and collections to add, ranked against what you keep and who you know. Shelves per collection you keep show one card at a time, with the next peeking; hold a card for its menu, like a message.",
        ],
        media: [shot("explore", "Explore: a pick because you collect German, and what friends saved lately.")],
        try: "the Explore tab.",
      },
      {
        id: "dashboard",
        title: "A Dashboard of widgets",
        text: [
          "The Dashboard starts empty, with a short intro that ends at your first widget. Pick what to keep an eye on (money, boards, polls, plans), size it, and hold it to move: the others glide aside and a blue slot shows where it lands.",
          "Widgets draw real charts, sized to fit, with readouts on hover and touch, and a chart choice per widget: area, line, bars, donut, stacked, gauge or blocks.",
        ],
        media: [shot("dashboard", "An empty Dashboard inviting you to set it up.")],
        try: "Dashboard › Set up your dashboard.",
      },
      {
        id: "group-mind",
        title: "A group's Mind, and muting",
        text: [
          "A group's Mind replaces its Files and Links tabs; admins edit it full screen, on a copy, and Save shares it. Muting is one tap from the inbox or a channel, or choose what still notifies you, for how long, and whether calls ring.",
        ],
      },
    ],
  },
  {
    slug: "2026-09-28",
    n: 2,
    from: "2026-09-28",
    to: "2026-10-04",
    title: "Live, plans, bills and boards, and signing in",
    summary: [
      "Chats learned to carry work: a Live view of what's still open, timed plans, bills split from a receipt and project boards. NOD got onboarding, phone sign-in, profiles and Settings. Vanessa's Analytics joined as a tab.",
    ],
    people: ["Alae", "Vanessa"],
    cover: [shot("charles", "A chat with Charles: a board card with what's yours and what moved recently.")],
    sections: [
      {
        id: "live",
        title: "Live and plans",
        text: [
          "A blue dot after a chat's name means something is still open; the name opens a contact page with Live (needs you, waiting on others), Media, Files, Links and Members. Plans are timed itineraries with Now and Next, RSVPs, owners and costs, with reminders before your stops.",
        ],
      },
      {
        id: "bills",
        title: "Bill split and invoices",
        text: [
          "Photograph a receipt (or use a sample), claim who had what, and everyone's exact share is worked out to the cent; pay with a Face ID confirm and mark it settled. Requesting money can carry an itemised invoice with VAT, a due date and a note.",
        ],
      },
      {
        id: "boards",
        title: "Project boards",
        text: [
          "Boards in chats and groups: drag tasks between columns, open a task sheet, type /task, or make a task from any message. Several boards per chat with a switcher. Shared cards sync change by change, so two people editing at once both keep their edits.",
        ],
        media: [shot("charles", "A board card in a chat.")],
        try: "open Charles › Open board.",
      },
      {
        id: "accounts",
        title: "Onboarding, profiles and Settings",
        text: [
          "A four-slide welcome, then a phone number and a texted code. New people get a skippable profile step: photo, name, username and bio. Several identities can live on one phone. Settings opens from your picture: notifications, privacy, appearance, language, storage, help and about.",
        ],
        media: [shot("settings", "Settings, opened from your picture.")],
        try: "tap your picture in the chat list.",
      },
      {
        id: "analytics",
        title: "Analytics, from Vanessa",
        text: ["Vanessa's Analytics tab came in from her branch: a spend chart, who owes whom, Needs you, tasks, checklists, this week and messages, each opening its own sheet. It became the Dashboard the week after."],
      },
      {
        id: "hardening",
        title: "Hardening",
        text: ["A review pass across chat and data: a second tab chats for real, read receipts are batched, the composer survives edit mode, dialogs trap focus, and the app sizes itself for the iPhone keyboard and its safe areas."],
      },
    ],
  },
  {
    slug: "2026-09-21",
    n: 1,
    from: "2026-09-21",
    to: "2026-09-27",
    title: "NOD becomes an app",
    summary: [
      "The prototype moved into a real Next.js app. Chat got its foundations (sending that survives failure, realtime between tabs, a rich composer, reactions) and a glass redesign with polls, checklists, reminders, events and payments in the thread. Mind arrived to keep what matters.",
    ],
    people: ["Alae"],
    cover: [shot("reema", "A checklist in a chat with Reema, with a request from Jamshad to edit it.")],
    sections: [
      {
        id: "foundations",
        title: "Foundations",
        text: [
          "Messages send at once and settle when the server answers; one that fails waits with a retry. Two tabs chat with each other in real time, with presence and typing. The composer grows as you write, keeps drafts per chat, and supports bold, italic, headings, lists, quotes, code and links. Edits keep their history; reactions hang off a long-press menu.",
        ],
      },
      {
        id: "cards",
        title: "Work in the thread",
        text: [
          "From the + in the composer: polls, checklists with an edit-access request, reminders that notify, static and live location, events with RSVP, and payments. Photos sit outside bubbles, stack into collections and open full screen.",
        ],
        media: [shot("reema", "A checklist with an edit request in the thread.")],
        try: "open Reema's chat.",
      },
      {
        id: "glass",
        title: "Glass and motion",
        text: [
          "Frosted bubbles and bars, swipe to reply, an interactive edge swipe back, and spring entrances for sent and received messages. A landing page with a live phone, and a dot field that ripples on tap.",
        ],
      },
      {
        id: "mind",
        title: "Mind",
        text: [
          "Collections as folders, with notes, links, flashcards, books, amounts, dates, habits and uploads. Save to Mind from any message. One elevation scale for every shadow.",
        ],
        media: [shot("trip", "A Mind collection with a checklist, a date and a link.")],
      },
    ],
  },
];

export const weekBySlug = (slug: string) => WEEKS.find((w) => w.slug === slug);

const MONTH = new Intl.DateTimeFormat("en-GB", { month: "long", timeZone: "UTC" });
const parts = (iso: string) => { const d = new Date(iso + "T00:00:00Z"); return { d: d.getUTCDate(), m: MONTH.format(d), y: d.getUTCFullYear() }; };

/** "Week 12", or "Article". */
export const weekLabel = (w: Week) => (w.n === undefined ? "Article" : `Week ${w.n}`);

/** "9 – 15 November 2026", or "28 September – 4 October 2026". */
export function weekRange(w: Week) {
  const a = parts(w.from), b = parts(w.to);
  if (w.from === w.to) return `${a.d} ${a.m} ${a.y}`;
  if (a.m === b.m) return `${a.d} – ${b.d} ${b.m} ${b.y}`;
  return `${a.d} ${a.m} – ${b.d} ${b.m} ${b.y}`;
}

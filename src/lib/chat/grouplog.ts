import type { GroupLog } from "./types";
import { userById } from "./store";

/** What happened to a group, as the quiet line in its chat: "Charles added Reema". */
export function logText(l: GroupLog, me: string): string {
  const n = (id?: string) => (id === me ? "You" : id ? userById(id).name : "Someone");
  const obj = (id?: string) => (id === me ? "you" : n(id));
  switch (l.kind) {
    case "created": return `${n(l.by)} created the group`;
    case "joined": return `${n(l.by)} joined`;
    case "added": return `${n(l.by)} added ${obj(l.who)}`;
    case "left": return `${n(l.by)} left`;
    case "removed": return `${n(l.by)} removed ${obj(l.who)}`;
    case "renamed": return `${n(l.by)} named the group “${l.value}”`;
    case "photo": return `${n(l.by)} changed the group photo`;
    case "admin": return `${n(l.by)} made ${obj(l.who)} an admin`;
  }
}

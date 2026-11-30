"use client";

import { useState } from "react";
import { Demo, HeadTabs, Seg } from "../kit";
import d from "./demos.module.css";

const MOMENTS = [
  ["Welcome", "What nod does, in a few words. One emoji allowed.", "Chat, plan and decide in one place.", "المحادثة والتخطيط والقرار في مكان واحد."],
  ["Empty state", "What goes here, and how it gets here.", "No tasks yet. Tasks assigned to you appear here.", "لا توجد مهام بعد. تظهر هنا المهام المسندة إليك."],
  ["Done", "The fact, with Undo when it can be undone.", "Saved to Trip ideas.", "حُفظ في «أفكار الرحلة»."],
  ["Error", "What failed, then what to do. Never blame.", "Couldn't send. Check your connection and try again.", "تعذّر الإرسال. تحقّق من الاتصال ثم أعد المحاولة."],
  ["Delete", "The question, what goes with it, a button that names the action.", "Delete this board? Its 12 tasks go with it.", "حذف هذه اللوحة؟ ستُحذف معها 12 مهمة."],
  ["Notification", "Who, then what. No preamble.", "Sara: Venue moved to Hall B", "سارة: نُقل المكان إلى القاعة B"],
  ["Money", "Exact amount, currency, who, what for.", "You owe Omar €40 for dinner.", "عليك 40 € لعمر مقابل العشاء."],
  ["A moment", "A finished plan, a milestone. One emoji, at the end.", "All 12 stops done 🎉", "اكتملت المحطات الـ12 🎉"],
] as const;

const LANGS = [
  { value: "en", label: "English" },
  { value: "ar", label: "العربية" },
] as const;

/** One voice, louder or quieter by the moment, in both launch languages. */
export function ToneByMoment() {
  const [lang, setLang] = useState<"en" | "ar">("en");
  const [i, setI] = useState(3);
  const [name, how, en, ar] = MOMENTS[i];
  return (
    <Demo
      head={<HeadTabs options={MOMENTS.map(([m], k) => ({ value: String(k), label: m.toLowerCase() }))} value={String(i)} onChange={(v) => setI(Number(v))} />}
      controls={<><Seg label="Language" options={LANGS} value={lang} onChange={setLang} /><span className={d.how}>{how}</span></>}
      stageStyle={{ minHeight: 240 }}
    >
      <div className={d.toast} dir={lang === "ar" ? "rtl" : "ltr"} data-ar={lang === "ar" ? "" : undefined}>
        <span className={d.toastIcon} aria-hidden="true" />
        <div>
          <b>{name === "Notification" ? (lang === "ar" ? "مشروع القاعة" : "Venue project") : "nod"}</b>
          <span>{lang === "ar" ? ar : en}</span>
        </div>
        {name === "Done" && <button type="button">{lang === "ar" ? "تراجع" : "Undo"}</button>}
      </div>
    </Demo>
  );
}

const STRINGS = [
  ["Couldn't reach NOD", "Couldn't connect to nod."],
  ["Got it. You'll see less like this", "You'll see less of this."],
  ["Following Maya: their things come first", "Following Maya."],
  ["Here's a suggested set. Hold any widget to change it.", "Suggested widgets added. Hold one to edit."],
  ["Nothing is waiting on you.", "Nothing needs you."],
  ["Calls are coming soon", "Calls aren't available yet."],
  ["Nothing on Explore matches \"neon\"", "No results for \"neon\"."],
] as const;

const VERSIONS = [
  { value: "today", label: "today" },
  { value: "nod", label: "in nod's voice" },
] as const;

/** The app's own strings, before and after the voice. */
export function BeforeAfter() {
  const [v, setV] = useState<"today" | "nod">("nod");
  return (
    <Demo
      head={<HeadTabs options={VERSIONS} value={v} onChange={setV} />}
      caption="Fewer words, the fact first, nod in lowercase. Each line from the prototype as it is today."
      plain
      stageStyle={{ padding: 0, display: "block", minHeight: 0 }}
    >
      <ul className={d.strings}>
        {STRINGS.map(([before, after]) => {
          const text = v === "today" ? before : after;
          return (
            <li key={before}>
              <span key={text} className={d.stringText}>{text}</span>
              <span className={d.stringCount}>{text.length}</span>
            </li>
          );
        })}
      </ul>
    </Demo>
  );
}

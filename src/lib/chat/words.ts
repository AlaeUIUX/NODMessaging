"use client";

import { useSyncExternalStore } from "react";

/**
 * The app's words in Arabic, for the screens people see most: the tabs, the
 * inbox, a chat and its menus, Settings. A phrase that isn't here stays in
 * English, so a gap shows as English, never as a hole. The Arabic is a first
 * draft: someone who speaks it natively has to read it.
 */
const AR: Record<string, string> = {
  // tabs and inbox
  Chats: "الدردشات", Mind: "الذاكرة", Dashboard: "اللوحة", Explore: "استكشاف",
  "Your inbox": "بريدك", "Search chats": "ابحث في الدردشات", "Search unread chats": "ابحث في غير المقروءة", "Search favourites": "ابحث في المفضلة",
  "Search DMs": "ابحث في الرسائل الخاصة", "Search groups": "ابحث في المجموعات",
  All: "الكل", Unread: "غير مقروء", Favourites: "المفضلة", DMs: "خاصة", Groups: "المجموعات", Archived: "المؤرشفة", Messages: "الرسائل",
  Read: "مقروء", Pin: "تثبيت", Unpin: "إلغاء التثبيت", More: "المزيد", Archive: "أرشفة", Unarchive: "إلغاء الأرشفة", Mute: "كتم", Unmute: "إلغاء الكتم",
  "Mark as read": "تحديد كمقروء", "Mark as unread": "تحديد كغير مقروء", "Add to Favourites": "إضافة إلى المفضلة", "Remove from Favourites": "إزالة من المفضلة", "Add to list": "إضافة إلى قائمة",
  Today: "اليوم", Yesterday: "أمس", New: "جديد",
  // a chat
  "Active now": "نشط الآن", "Active recently": "نشط مؤخرًا", typing: "يكتب", Message: "اكتب إلى",
  Sent: "أُرسلت", Delivered: "وصلت", "Waiting to send": "بانتظار الإرسال", "Couldn’t load this card": "تعذّر تحميل هذه البطاقة", Retry: "إعادة المحاولة", "Read by": "قرأها",
  "Catch me up": "أطلعني على الجديد", "Make it an event": "اجعلها موعدًا", "Set a reminder": "ضبط تذكير",
  Reply: "رد", Forward: "إعادة توجيه", Copy: "نسخ", Edit: "تعديل", "Save to Mind": "حفظ في الذاكرة", Delete: "حذف", Back: "رجوع",
  "Remind me about this": "ذكّرني بهذا", "Make a task": "إنشاء مهمة", Select: "تحديد", Report: "إبلاغ",
  "Edit event": "تعديل الموعد", "Edit bill": "تعديل الفاتورة", "Send a reminder": "إرسال تذكير", "Mark as paid": "تحديد كمدفوع", Snooze: "تأجيل",
  "Cancel event": "إلغاء الموعد", "Cancel bill": "إلغاء الفاتورة", "Cancel request": "إلغاء الطلب", "Cancel reminder": "إلغاء التذكير",
  "Delete this message?": "حذف هذه الرسالة؟", "Delete for everyone": "حذف لدى الجميع", "Delete for me": "حذف لدي فقط",
  "For everyone, it’s gone from the chat. For you, others still see it.": "لدى الجميع: تختفي من الدردشة. لديك فقط: يبقى الآخرون يرونها.",
  "It’s gone from your chat. Others still see it.": "تختفي من دردشتك، ويبقى الآخرون يرونها.",
  "Message deleted.": "حُذفت الرسالة.", Undo: "تراجع", Cancel: "إلغاء", Done: "تم", Save: "حفظ", Send: "إرسال", Set: "ضبط", Next: "التالي",
  "Add to message": "إضافة إلى الرسالة", "Forward to": "إعادة توجيه إلى", Stickers: "ملصقات",
  Media: "وسائط", "From Mind": "من الذاكرة", Together: "معًا", Money: "المال",
  Photos: "الصور", Camera: "الكاميرا", File: "ملف", Collection: "مجموعة", Item: "عنصر", Poll: "استطلاع", Checklist: "قائمة مهام", Reminder: "تذكير",
  Location: "الموقع", Event: "موعد", Plan: "خطة", Board: "لوحة مهام", Pay: "دفع", Request: "طلب مبلغ", "Split bill": "تقسيم فاتورة",
  // settings
  Settings: "الإعدادات", "Add an identity": "إضافة هوية", "Sign in with another number": "تسجيل الدخول برقم آخر", "Invite friends": "دعوة الأصدقاء", "Share a link to nod": "مشاركة رابط nod",
  "Identities on this device": "الهويات على هذا الجهاز", "Each identity has its own chats, Mind and settings. Switch any time.": "لكل هوية دردشاتها وذاكرتها وإعداداتها. بدّل بينها متى شئت.",
  Preferences: "التفضيلات", Notifications: "الإشعارات", On: "مفعّل", Off: "متوقف", "Privacy & security": "الخصوصية والأمان",
  "Chats & appearance": "الدردشات والمظهر", Automatic: "تلقائي", Light: "فاتح", Dark: "داكن", Language: "اللغة", Currency: "العملة", "Data & storage": "البيانات والتخزين",
  Help: "المساعدة", "Help & feedback": "المساعدة والملاحظات", "About nod": "حول nod", "Log out": "تسجيل الخروج", "Log out of all identities": "تسجيل الخروج من كل الهويات",
  Appearance: "المظهر", "Return sends": "الإرسال بزر الإدخال",
  "Online status": "حالة الاتصال", Everyone: "الجميع", Nobody: "لا أحد", "People you chat with see a green dot when you’re here.": "يرى من تراسلهم نقطة خضراء عندما تكون هنا.",
  "Read receipts": "إشعارات القراءة", "Typing indicator": "مؤشر الكتابة", "Let people see when you’re writing": "يرى الآخرون أنك تكتب",
  "Turned off, people see “Delivered” instead of “Read” on what they send you.": "عند الإيقاف يرى الآخرون «وصلت» بدل «مقروء».",
  "Who can invite me to groups": "من يمكنه دعوتي إلى المجموعات", "Anyone can invite you to a group. You choose whether to join.": "يمكن لأي شخص دعوتك، والانضمام قرارك.",
  "Blocked people": "المحظورون", "Privacy policy": "سياسة الخصوصية", "Delete account": "حذف الحساب", "App permissions": "أذونات التطبيق",
};

let language = "en";
const listeners = new Set<() => void>();
export function setWords(next: string) {
  if (next === language) return;
  language = next;
  listeners.forEach((l) => l());
}
const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };

export type Say = (text: string) => string;
const same: Say = (text) => text;
const arabic: Say = (text) => AR[text] ?? text;
/** Says a phrase in the app's language, or as it is when it hasn't been translated. */
export function useSay(): Say {
  return useSyncExternalStore(subscribe, () => (language === "ar" ? arabic : same), () => same);
}
/** What dates and times are written in; undefined is the browser's own. */
export const locale = () => (language === "ar" ? "ar-u-nu-latn" : undefined);

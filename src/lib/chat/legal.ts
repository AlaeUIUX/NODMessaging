/**
 * The legal pages, in plain words. DRAFTS: they describe how nod is designed to
 * work and still need a lawyer, the company's details and the real server's
 * facts (where data is kept, for how long, who else handles it).
 */
export interface LegalDoc { title: string; lead: string; sections: { title: string; text: string[] }[] }

export const TERMS: LegalDoc = {
  title: "Terms of use",
  lead: "Using nod means you agree to these terms. We wrote them to be read.",
  sections: [
    { title: "Who can use nod", text: ["You need to be at least 16, and to sign up with a phone number that’s yours. You can have more than one identity, each with its own number."] },
    { title: "Your account", text: ["You’re responsible for what happens on your account. If you lose your phone, log out of it from another one.", "You can delete your account at any time in Settings › Privacy & security."] },
    { title: "What you send is yours", text: ["You keep the rights to everything you write, send and save. You let us carry it to the people you send it to, and show what you choose to publish on Explore."] },
    { title: "What isn’t allowed", text: ["No spam or scams, no threats or harassment, no hate, no sexual content sent to people who didn’t ask for it, nothing that harms children, no pretending to be someone else, nothing illegal.", "You can report a message, a person or a group. We look at reports and can remove content, limit an account or close it."] },
    { title: "Money", text: ["Bills, requests and invoices in nod help you keep track of who owes what. nod isn’t a bank and doesn’t hold your money. Payments, once they’re available, are made by a licensed payment company with its own terms."] },
    { title: "Groups", text: ["Admins decide who’s in a group and what people can do there. Leaving a group doesn’t delete the messages you sent in it."] },
    { title: "If something goes wrong", text: ["We work to keep nod running, but can’t promise it always will be. Nothing here limits the rights the law gives you as a consumer."] },
    { title: "Changes", text: ["If we change these terms in a way that matters to you, we’ll tell you in the app at least 30 days before."] },
    { title: "Who we are", text: ["[Company name, address, registration number and contact email]"] },
  ],
};

export const PRIVACY: LegalDoc = {
  title: "Privacy policy",
  lead: "What nod knows about you, why, and how to change it.",
  sections: [
    { title: "What you give us", text: ["Your phone number, to sign you in. A name, username, photo and bio, if you add them. People see your name and username, never your number unless they already have it."] },
    { title: "Your messages", text: ["Messages are end-to-end encrypted: they can be read by you and the people you send them to, not by us.", "If you report a message, a copy of that message comes to us, so we can look at it."] },
    { title: "Your Mind", text: ["What you save in Mind is private until you share it or publish it. What you publish on Explore is public, with your name."] },
    { title: "Contacts, location, camera and microphone", text: ["nod asks first, every time it’s new. Contacts are only checked to see who’s already on nod. Your location is shared only when you send it, and live sharing ends by itself. You can say no and still use the rest of the app."] },
    { title: "On your phone", text: ["Dictation, catching up on a group, suggested cards and Ask Mind all work on your phone. What you say and write isn’t sent to us for them."] },
    { title: "What leaves your phone", text: ["When you add a link, a book or a place, nod looks it up for you. When you scan a receipt, the photo is read by an AI service to fill in the bill, and isn’t kept."] },
    { title: "What we don’t do", text: ["We don’t sell your data, and we don’t read your messages to show you ads."] },
    { title: "Who helps us", text: ["[The list of companies that process data for nod: hosting, text messages for sign-in codes, crash reports, payments, and the country each one is in]"] },
    { title: "How long we keep things", text: ["Your account’s data is kept while you have an account. Delete it and your profile, Mind and settings go. Messages you sent stay in the chats of the people you sent them to, without your name.", "[How long backups and reports are kept]"] },
    { title: "Your rights", text: ["You can see, correct, download and delete your data, and complain to your data protection authority. Write to [privacy contact]."] },
  ],
};

/** Everything the app is built with, and its licence (from each package's own package.json). */
export const LICENCES: { name: string; version: string; licence: string; by: string }[] = [
  { name: "React and React DOM", version: "19.2.8", licence: "MIT", by: "Meta Platforms, Inc. and affiliates" },
  { name: "Next.js", version: "16.3.5", licence: "MIT", by: "Vercel, Inc." },
  { name: "Tabler Icons", version: "3.49.0", licence: "MIT", by: "Paweł Kuna" },
  { name: "Recharts", version: "3.10.1", licence: "MIT", by: "Recharts Group" },
  { name: "Zod", version: "4.6.5", licence: "MIT", by: "Colin McDonnell" },
  { name: "react-file-icon", version: "1.6.0", licence: "MIT", by: "Pixel Union" },
  { name: "Anthropic SDK", version: "0.128.0", licence: "MIT", by: "Anthropic, PBC" },
  { name: "Transformers.js", version: "3.8.1", licence: "Apache 2.0", by: "Hugging Face" },
  { name: "Emoji Datasource (Apple set)", version: "16.0.0", licence: "MIT; the artwork is Apple’s", by: "Cal Henderson, Apple Inc." },
  { name: "Geist, Geist Mono, IBM Plex Sans Arabic and Outfit", version: "", licence: "SIL Open Font Licence 1.1", by: "Vercel, Inc., IBM Corp. and the Outfit project authors" },
];

export const MIT_TEXT = `Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.`;

"use client";

import { useState } from "react";
import { IconLink, IconSearch } from "@/components/chat/Icons";
import { AmountField, BookSearch, FilePicker, PasteButton, PasteField, PhotoPicker, VideoPicker, VideoPreview, type PhoneClip } from "@/components/chat/MindFields";
import { Segmented } from "@/components/chat/ui";
import type { BookHit } from "@/lib/chat/lookup";
import { findUrl } from "@/lib/chat/links";
import { formatMoney } from "@/lib/chat/money";
import m from "./mind.module.css";

/* ----------------------------------------------------------- Paste field */

export function PasteLink() {
  const [url, setUrl] = useState("");
  return (
    <div className={m.fields}>
      <PasteField
        value={url}
        onChange={setUrl}
        icon={<IconLink size={18} />}
        label="Link"
        placeholder="Paste or type a link"
        pick={(t) => findUrl(t) ?? t}
      />
      <p className={m.out}>value: {url ? `"${url}"` : "empty"}</p>
    </div>
  );
}

export function PasteSearch() {
  const [q, setQ] = useState("");
  return (
    <div className={m.fields}>
      <PasteField value={q} onChange={setQ} type="search" icon={<IconSearch size={18} />} label="Find a book" placeholder="Title, author or ISBN" />
    </div>
  );
}

export function PasteOnly() {
  const [got, setGot] = useState<string | null>(null);
  return (
    <div className={m.fields} style={{ justifyItems: "center" }}>
      <PasteButton onPaste={(t) => setGot(`pasted "${t.slice(0, 60)}"`)} onRefused={(why) => setGot(why === "empty" ? "nothing on the clipboard" : "the browser said no")} />
      <p className={m.out}>{got ?? "tap Paste"}</p>
    </div>
  );
}

/* ---------------------------------------------------------- Media picker */

export function PhotoPick() {
  const [file, setFile] = useState<File | null>(null);
  return <div className={m.fields}><PhotoPicker file={file} onFile={setFile} /></div>;
}

export function FilePick() {
  const [file, setFile] = useState<File | null>(null);
  return <div className={m.fields}><FilePicker file={file} onFile={setFile} /></div>;
}

export function VideoPick() {
  const [clip, setClip] = useState<PhoneClip | null>(null);
  return <div className={m.fields}><VideoPicker clip={clip} onClip={setClip} /></div>;
}

export function VideoStill() {
  return (
    <div className={m.fields}>
      <VideoPreview image="https://i.ytimg.com/vi/g_h1DtGIAfQ/hqdefault.jpg" duration="13:58" site="YouTube" />
    </div>
  );
}

/* ----------------------------------------------------------- Book search */

export function BookFind() {
  const [book, setBook] = useState<BookHit | null>(null);
  const [shelf, setShelf] = useState<"want" | "reading" | "read">("want");
  const [manual, setManual] = useState(false);
  return (
    <div className={m.fields}>
      <BookSearch picked={book} onPick={setBook} onManual={() => setManual(true)}>
        <Segmented value={shelf} onChange={setShelf} options={[{ id: "want", label: "Want to read" }, { id: "reading", label: "Reading" }, { id: "read", label: "Finished" }]} />
      </BookSearch>
      <p className={m.out}>{manual ? "onManual: add it by hand" : book ? `picked: ${book.title}` : "nothing picked"}</p>
    </div>
  );
}

/* ---------------------------------------------------------- Amount field */

export function AmountPick() {
  const [value, setValue] = useState("2400");
  const [currency, setCurrency] = useState("EUR");
  const n = Number(value.replace(",", "."));
  return (
    <div className={m.fields}>
      <AmountField value={value} currency={currency} onChange={setValue} onCurrency={setCurrency} />
      <p className={m.out}>{Number.isFinite(n) && value ? formatMoney(n, currency) : "no amount"}</p>
    </div>
  );
}

"use client";

import { useState, type ReactNode } from "react";
import { IconCheck, IconCopy } from "@/components/chat/Icons";
import { tokenize } from "./highlight";
import c from "./components.module.css";

/** Copies a string; shows a tick for a moment. */
export function CopyButton({ value, label = "Copy code" }: { value: string; label?: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      className={c.copy}
      aria-label={done ? "Copied" : label}
      title={done ? "Copied" : label}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(value);
          setDone(true);
          setTimeout(() => setDone(false), 1400);
        } catch { /* no clipboard */ }
      }}
    >
      {done ? <IconCheck size={14} /> : <IconCopy size={14} />}
    </button>
  );
}

/** Highlighted code, with line numbers. */
export function Lines({ code }: { code: string }) {
  const tokens = tokenize(code.trim());
  // Split the token stream into lines, keeping each token's kind.
  const lines: ReactNode[][] = [[]];
  tokens.forEach((t, n) => {
    t.text.split("\n").forEach((part, k) => {
      if (k > 0) lines.push([]);
      if (part) lines[lines.length - 1].push(<span key={`${n}-${k}`} className={c[`t-${t.kind}`]}>{part}</span>);
    });
  });
  return (
    <code className={c.lines}>
      {lines.map((l, n) => <span key={n} className={c.line}>{l.length ? l : " "}</span>)}
    </code>
  );
}

/** A code block: a title (the file, or "Usage"), the code, and Copy. */
export function CodeBlock({ code, title }: { code: string; title?: string }) {
  return (
    <figure className={c.block}>
      {title && <figcaption className={c.blockTitle}>{title}</figcaption>}
      <pre className={c.pre}><Lines code={code} /></pre>
      <CopyButton value={code.trim()} />
    </figure>
  );
}

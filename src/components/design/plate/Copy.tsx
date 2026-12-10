"use client";

import { useState, type CSSProperties, type ReactNode } from "react";

/**
 * Anything on a plate that copies a value (a hex, a token) when clicked.
 * While it's copied the button carries data-copied, so the plate's CSS can
 * swap the value it shows for "Copied".
 */
export default function Copy({ value, children, className, style }: { value: string; children: ReactNode; className?: string; style?: CSSProperties }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      className={className}
      style={style}
      title={`Copy ${value}`}
      data-copied={copied ? "" : undefined}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(value);
          setCopied(true);
          setTimeout(() => setCopied(false), 1400);
        } catch { /* no clipboard */ }
      }}
    >
      {children}
    </button>
  );
}

"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { IconDevice, IconMoon, IconSun } from "@/components/chat/Icons";
import { NodLockup } from "./NodMark";
import type { Pref } from "./theme";
import s from "./site.module.css";

const THEMES: { value: Pref; label: string; Icon: typeof IconSun }[] = [
  { value: "light", label: "Light", Icon: IconSun },
  { value: "dark", label: "Dark", Icon: IconMoon },
  { value: "system", label: "Follow the device", Icon: IconDevice },
];

export function ThemeSwitch({ value, onChange }: { value: Pref; onChange: (p: Pref) => void }) {
  return (
    <div className={s.themes} role="radiogroup" aria-label="Theme">
      {THEMES.map(({ value: v, label, Icon }) => (
        <button
          key={v}
          type="button"
          role="radio"
          aria-checked={value === v}
          aria-label={label}
          title={label}
          onClick={() => onChange(v)}
        >
          <Icon size={15} />
        </button>
      ))}
    </div>
  );
}

/** The bar across the top of every page of the site: the lockup, where you are, the theme, one action. */
export default function SiteBar({
  active,
  pref,
  onPref,
  action,
  wide,
  className,
}: {
  active: "prototype" | "design" | "changelog";
  pref: Pref;
  onPref: (p: Pref) => void;
  action?: ReactNode;
  /** Run edge to edge (the docs) rather than in the page's column. */
  wide?: boolean;
  className?: string;
}) {
  return (
    <header className={`${s.bar} ${className ?? ""}`}>
      <div className={s.barIn} style={{ maxWidth: wide ? undefined : 1248 }}>
        <Link href="/" className={s.brand} aria-label="nod, the prototype">
          <NodLockup height={24} title="nod" />
        </Link>
        <nav className={s.links} aria-label="Site">
          <Link href="/" aria-current={active === "prototype" ? "page" : undefined}>Prototype</Link>
          <Link href="/design" aria-current={active === "design" ? "page" : undefined}>Design system</Link>
          <Link href="/changelog" aria-current={active === "changelog" ? "page" : undefined}>Changelog</Link>
        </nav>
        <div className={s.actions}>
          <ThemeSwitch value={pref} onChange={onPref} />
          {action}
        </div>
      </div>
    </header>
  );
}



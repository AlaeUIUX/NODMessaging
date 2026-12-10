"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { DEFAULT_PHONE, phoneById, phoneVars, type PhoneModel } from "@/components/brand/devices";
import { PhonePicker } from "@/components/brand/Landing";
import s from "../docs.module.css";
import c from "./components.module.css";

/*
 * The docs' phone: the prototype's own iPhone frame (components/brand/devices),
 * at the chosen model's real size in points. One choice for the whole docs,
 * made from the picker under each component's title and kept for next time.
 */

const KEY = "nod.docs.phone";

interface DocsPhone {
  phone: PhoneModel;
  setPhone: (id: string) => void;
  /** How many phones the page shows; the picker only appears when there are some. */
  count: number;
  register: () => () => void;
}

const Ctx = createContext<DocsPhone | null>(null);

export function DocsPhoneProvider({ children }: { children: ReactNode }) {
  const [id, setId] = useState(DEFAULT_PHONE);
  const [count, setCount] = useState(0);
  useEffect(() => {
    try {
      const saved = localStorage.getItem(KEY);
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (saved) setId(saved);
    } catch { /* storage blocked */ }
  }, []);
  const setPhone = useCallback((next: string) => {
    setId(next);
    try { localStorage.setItem(KEY, next); } catch { /* storage blocked */ }
  }, []);
  const register = useCallback(() => {
    setCount((n) => n + 1);
    return () => setCount((n) => n - 1);
  }, []);
  const value = useMemo(() => ({ phone: phoneById(id), setPhone, count, register }), [id, setPhone, count, register]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

const FALLBACK: DocsPhone = { phone: phoneById(DEFAULT_PHONE), setPhone: () => {}, count: 0, register: () => () => {} };
export const useDocsPhone = () => useContext(Ctx) ?? FALLBACK;

/** Under a component's title, beside Copy page and Copy link: which iPhone the page's phones are. */
export function DevicePicker() {
  const { phone, setPhone, count } = useDocsPhone();
  if (!count) return null;
  return <PhonePicker phone={phone} onPhone={setPhone} className={s.pill} />;
}

/**
 * A phone, as in the prototype: body, side keys, bezel, the Dynamic Island (or
 * notch, or home button) and the status bar. `children` is the screen. When
 * the column is narrower than the phone, it's scaled down whole, so what's on
 * the screen keeps the real phone's layout.
 */
export function Phone({ children, statusBar = true, statusLeft = "9:41", className }: { children: ReactNode; statusBar?: boolean; statusLeft?: string; className?: string }) {
  const { phone, register } = useDocsPhone();
  useEffect(() => register(), [register]);
  const fit = useRef<HTMLDivElement>(null);
  const [zoom, setZoom] = useState(1);
  useEffect(() => {
    const el = fit.current;
    if (!el) return;
    const need = phone.w + 8 + 2 * phone.bx + 8;
    const measure = () => setZoom(Math.min(1, el.clientWidth / need));
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [phone]);
  return (
    <div ref={fit} className={c.phoneFit}>
      <div className={c.phone} style={{ ...phoneVars(phone), zoom }} data-cut={phone.cut}>
        <i className={`${c.phoneKey} ${c.keyAction}`} />
        <i className={`${c.phoneKey} ${c.keyVolUp}`} />
        <i className={`${c.phoneKey} ${c.keyVolDown}`} />
        <i className={`${c.phoneKey} ${c.keyPower}`} />
        <div className={c.phoneBezel}>
          <div className={`${c.phoneScreen} ${className ?? ""}`}>
            <i className={c.phoneIsland} />
            {statusBar && <PhoneStatus left={statusLeft} />}
            {children}
            <i className={c.phoneHome} />
          </div>
        </div>
      </div>
    </div>
  );
}

/** The status bar, drawn here rather than with the app's: the app hides its icons at phone width (a real phone draws its own). */
function PhoneStatus({ left }: { left: string }) {
  return (
    <div className={c.phoneStatus} aria-hidden="true">
      <span>{left}</span>
      <span className={c.phoneStatusIcons}>
        <svg width="18" height="12" viewBox="0 0 18 12" fill="currentColor">
          <rect x="0" y="8" width="3" height="4" rx="1" /><rect x="5" y="5.5" width="3" height="6.5" rx="1" />
          <rect x="10" y="3" width="3" height="9" rx="1" /><rect x="15" y="0" width="3" height="12" rx="1" />
        </svg>
        <svg width="16" height="12" viewBox="0 0 16 12" fill="currentColor">
          <path d="M8 2.2c2.3 0 4.4.9 6 2.4l1.3-1.3A10.4 10.4 0 0 0 8 .4 10.4 10.4 0 0 0 .7 3.3L2 4.6a8.6 8.6 0 0 1 6-2.4zm0 3.6c1.3 0 2.5.5 3.4 1.3l1.3-1.3A6.6 6.6 0 0 0 8 4a6.6 6.6 0 0 0-4.7 1.8l1.3 1.3C5.5 6.3 6.7 5.8 8 5.8zm0 3.6c.4 0 .8.2 1.1.4L8 11 6.9 9.8c.3-.2.7-.4 1.1-.4z" />
        </svg>
        <svg width="27" height="13" viewBox="0 0 27 13" fill="none">
          <rect x=".5" y=".5" width="23" height="12" rx="3.8" stroke="currentColor" opacity=".4" />
          <rect x="2" y="2" width="20" height="9" rx="2.5" fill="currentColor" />
          <path d="M25 4.5v4c.8-.3 1.3-1.1 1.3-2s-.5-1.7-1.3-2z" fill="currentColor" opacity=".4" />
        </svg>
      </span>
    </div>
  );
}

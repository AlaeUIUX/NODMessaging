"use client";

import { useState, type ReactNode } from "react";
import { CopyButton, Lines } from "./Code";
import c from "./components.module.css";

/**
 * A live example and its code, the way shadcn shows them: the component on a
 * stage, the first lines of its code under it, faded, and "View code" to open
 * the rest.
 */
export function Preview({ code, children, minHeight = 280, align }: { code: string; children: ReactNode; minHeight?: number; align?: "start" }) {
  const [open, setOpen] = useState(false);
  return (
    <figure className={c.preview}>
      <div className={c.stage} style={{ minHeight }} data-align={align}>{children}</div>
      <div className={c.codePane} data-open={open ? "" : undefined}>
        <pre className={c.pre}><Lines code={code} /></pre>
        {open ? (
          <>
            <CopyButton value={code.trim()} />
            <button type="button" className={c.hideCode} onClick={() => setOpen(false)}>Hide code</button>
          </>
        ) : (
          <button type="button" className={c.viewCode} onClick={() => setOpen(true)}>View code</button>
        )}
      </div>
    </figure>
  );
}

/**
 * A phone screen for the overlays (sheets, alerts, pickers): they cover the
 * screen they open on, as in the app. A quiet chat sits behind them, so the
 * glass has something to blur.
 */
export function Screen({ children, height = 560, bare }: { children: ReactNode; height?: number; bare?: boolean }) {
  // Bare: no chat behind; the children are the screen's content, scrolling under the status bar.
  if (bare) return <div className={c.screen} style={{ height }}><div className={c.screenBare}>{children}</div></div>;
  return (
    <div className={c.screen} style={{ height }}>
      <div className={c.screenChat} aria-hidden="true">
        <div className={c.screenTop}><b>Venue crew</b><span>Sara, Omar, you</span></div>
        <span className={c.bIn}>Venue moved to Hall B</span>
        <span className={c.bIn}>Can someone tell the caterer?</span>
        <span className={c.bOut}>On it</span>
        <span className={c.bIn}>Chairs go over at 14:00</span>
        <span className={c.bOut}>I&apos;ll bring the map</span>
      </div>
      <div className={c.screenLayer}>{children}</div>
    </div>
  );
}

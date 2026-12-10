import type { CSSProperties, ReactNode } from "react";
import { NodLockup, NodMark } from "@/components/brand/NodMark";
import m from "./mockups.module.css";

/*
 * Mockups for the applications plates: an iPhone (lock screen, home screen,
 * splash) and a browser window. Drawn in CSS at any width; everything inside
 * scales with --w, the phone's width.
 */

function StatusBar({ time = true }: { time?: boolean }) {
  return (
    <div className={m.status}>
      <span>{time ? "9:41" : ""}</span>
      <span className={m.statusIcons} aria-hidden="true">
        <svg viewBox="0 0 18 12" fill="currentColor"><rect x="0" y="8" width="3" height="4" rx="1" /><rect x="5" y="5.5" width="3" height="6.5" rx="1" /><rect x="10" y="3" width="3" height="9" rx="1" /><rect x="15" y="0" width="3" height="12" rx="1" /></svg>
        <svg viewBox="0 0 16 12" fill="currentColor"><path d="M8 2.2c2.3 0 4.4.9 6 2.4l1.3-1.3A10.4 10.4 0 0 0 8 .4 10.4 10.4 0 0 0 .7 3.3L2 4.6a8.6 8.6 0 0 1 6-2.4zm0 3.6c1.3 0 2.5.5 3.4 1.3l1.3-1.3A6.6 6.6 0 0 0 8 4a6.6 6.6 0 0 0-4.7 1.8l1.3 1.3C5.5 6.3 6.7 5.8 8 5.8zm0 3.6c.4 0 .8.2 1.1.4L8 11 6.9 9.8c.3-.2.7-.4 1.1-.4z" /></svg>
        <svg viewBox="0 0 27 13" fill="none"><rect x=".5" y=".5" width="23" height="12" rx="3.8" stroke="currentColor" opacity=".4" /><rect x="2" y="2" width="20" height="9" rx="2.5" fill="currentColor" /></svg>
      </span>
    </div>
  );
}

/** An iPhone: the frame, the island, the status bar, and whatever screen is inside. */
export function IPhone({ width = 200, children, screen = "dark", time = true, style }: { width?: number; children: ReactNode; screen?: "dark" | "light"; time?: boolean; style?: CSSProperties }) {
  return (
    <div className={m.phone} style={{ ["--w" as string]: `${width}px`, ...style }}>
      <div className={m.screen} data-screen={screen}>
        {children}
        <StatusBar time={time} />
        <i className={m.island} />
        <i className={m.homeBar} />
      </div>
    </div>
  );
}

/** The app icon: the mark, white, on near-black. */
export function AppIcon({ size, label }: { size: number; label?: boolean }) {
  return (
    <span className={m.appIconWrap} style={{ ["--s" as string]: `${size}px` }}>
      <span className={m.appIcon}><NodMark height={size * .38} /></span>
      {label && <span className={m.appLabel}>nod</span>}
    </span>
  );
}

/** A notification as iOS shows it: icon, title, body, time. */
export function Notification({ title, body, scale = 1 }: { title: string; body: string; scale?: number }) {
  return (
    <div className={m.note} style={{ ["--k" as string]: scale }}>
      <AppIcon size={34 * scale} />
      <div className={m.noteText}>
        <div className={m.noteHead}><b>{title}</b><small>now</small></div>
        <span>{body}</span>
      </div>
    </div>
  );
}

/** The lock screen: the date, the time, a notification from nod. */
export function LockScreen({ width = 200 }: { width?: number }) {
  return (
    <IPhone width={width} time={false}>
      <div className={m.wall} />
      <div className={m.lock}>
        <span className={m.lockDate}>Monday 7 December</span>
        <span className={m.lockTime}>9:41</span>
      </div>
      <div className={m.lockNotes}>
        <Notification title="Reema wants to edit" body="German · Tap to answer" scale={width / 330} />
      </div>
    </IPhone>
  );
}

/** A home screen: a few apps in grey, nod among them. */
export function HomeScreen({ width = 200 }: { width?: number }) {
  return (
    <IPhone width={width}>
      <div className={`${m.wall} ${m.wallLight}`} />
      <div className={m.home}>
        {Array.from({ length: 16 }, (_, i) => (i === 9 ? <AppIcon key={i} size={width * .17} label /> : <span key={i} className={m.ghostApp} />))}
      </div>
      <div className={m.dock}>{Array.from({ length: 4 }, (_, i) => <span key={i} className={m.ghostApp} />)}</div>
    </IPhone>
  );
}

/** Opening the app: black, the mark in the middle, nothing else. */
export function Splash({ width = 200 }: { width?: number }) {
  return (
    <IPhone width={width}>
      <div className={m.splash}><NodMark height={width * .16} /></div>
    </IPhone>
  );
}

/** A browser window on nod's site: the tab with the favicon, the address, the site's bar and its first lines. */
export function Browser({ children }: { children?: ReactNode }) {
  return (
    <div className={m.browser}>
      <div className={m.chrome}>
        <span className={m.lights}><i /><i /><i /></span>
        <span className={m.tab}>
          <span className={m.favicon}><NodMark height={6} micro /></span>
          <span>nod · Every group on the same page</span>
        </span>
      </div>
      <div className={m.address}><span>nod.app</span></div>
      <div className={m.page}>
        <div className={m.siteBar}>
          <NodLockup height={16} />
          <span className={m.siteLinks}><span>Prototype</span><span>Design system</span><span>Changelog</span></span>
          <span className={m.siteCta}>Open the app</span>
        </div>
        {children}
      </div>
    </div>
  );
}

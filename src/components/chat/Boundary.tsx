"use client";

import { Component, type ReactNode } from "react";
import { setFault, useFault, type Fault } from "@/lib/chat/faults";
import { useSay } from "@/lib/chat/words";
import { IconAlert, IconBack, IconRetry } from "./Icons";
import styles from "./chat.module.css";
import s from "./safety.module.css";

/**
 * When something breaks, only that part says so. A card that can't be drawn
 * leaves the rest of the chat alone; a screen that can't still lets you go back.
 */
class Catch extends Component<{ children: ReactNode; fallback: (retry: () => void) => ReactNode; onRetry?: () => void }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  retry = () => { this.props.onRetry?.(); this.setState({ failed: false }); };
  render() { return this.state.failed ? this.props.fallback(this.retry) : this.props.children; }
}

/** Throws while its developer switch is on. */
function Breaks({ kind, children }: { kind: Fault; children: ReactNode }) {
  if (useFault(kind)) throw new Error(`Broken on purpose (Developer › ${kind})`);
  return children;
}

/** One line, as small as a message: what happened, and a way to try again. */
function BrokenCard({ retry }: { retry: () => void }) {
  const say = useSay();
  return (
    <div className={s.brokenCard} role="alert" data-broken>
      <IconAlert size={17} />
      <span>{say("Couldn’t load this card")}</span>
      <button onClick={retry}>{say("Retry")}</button>
    </div>
  );
}

/** Around one card in a chat. */
export function CardBoundary({ children }: { children: ReactNode }) {
  return (
    <Catch
      onRetry={() => setFault("card", false)}
      fallback={(retry) => (
        <BrokenCard retry={retry} />
      )}
    >
      <Breaks kind="card">{children}</Breaks>
    </Catch>
  );
}

/** Around a whole screen of the app. `onBack` adds a way out. */
export function ScreenBoundary({ children, onBack }: { children: ReactNode; onBack?: () => void }) {
  return (
    <Catch
      onRetry={() => setFault("screen", false)}
      fallback={(retry) => (
        <div className={`${styles.screen} ${styles.chatScreen} ${s.broken}`} role="alert">
          {onBack && (
            <button className={`${styles.iconBtn} ${styles.glass} ${s.brokenBack}`} onClick={() => { setFault("screen", false); onBack(); }} aria-label="Back to chats"><IconBack /></button>
          )}
          <span className={s.brokenIcon}><IconAlert size={26} /></span>
          <h2>Something went wrong</h2>
          <p>Your messages are safe. Try again, and if it keeps happening, tell us in Settings › Help &amp; feedback.</p>
          <button className={`${styles.primaryWide} ${s.brokenRetry}`} onClick={retry}><IconRetry size={18} /> Try again</button>
        </div>
      )}
    >
      <Breaks kind="screen">{children}</Breaks>
    </Catch>
  );
}

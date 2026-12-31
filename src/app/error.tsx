"use client";

import { useEffect } from "react";
import Logo from "@/components/chat/Logo";
import s from "./oops.module.css";

/** Any page that fails to draw: says so, and lets you try again. */
export default function ErrorPage({ error, retry }: { error: Error & { digest?: string }; retry: () => void }) {
  useEffect(() => { console.error(error); }, [error]);
  return (
    <main className={s.page} role="alert">
      <Logo size={44} />
      <h1>Something went wrong</h1>
      <p>It’s not you, it’s us. Your messages are safe. Try again, or come back in a minute.</p>
      <div className={s.actions}>
        <button onClick={() => retry()}>Try again</button>
        {/* A full load on purpose: whatever broke starts over. */}
        {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
        <a href="/">Go to nod</a>
      </div>
    </main>
  );
}

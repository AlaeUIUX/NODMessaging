"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Fragment, useEffect, useRef, useState, type ReactNode } from "react";
import SiteBar from "@/components/brand/SiteBar";
import siteStyles from "@/components/brand/site.module.css";
import { ThemeScript, useSiteTheme } from "@/components/brand/theme";
import { IconCheck, IconClock, IconCopy, IconLink, IconListView } from "@/components/chat/Icons";
import chat from "@/components/chat/chat.module.css";
import { DocsPhoneProvider } from "./components/Phone";
import { COMPONENTS, USED_GROUPS } from "./components/registry";
import { DOC_PAGES, type DocGroup } from "./pages";
import s from "./docs.module.css";

const GROUPS: DocGroup[] = ["Brand", "Foundations", "Applications", "Components"];

/** The docs' frame: the bar, the pages, the page, and "On this page". */
export default function DocsFrame({ fontClass, children }: { fontClass: string; children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  const [pref, setPref] = useSiteTheme(root);
  const path = usePathname();
  const home = path === "/design";
  const side = useRef<HTMLElement>(null);
  // The Components list is long: keep the page you're on in view.
  useEffect(() => {
    const el = side.current?.querySelector<HTMLElement>('a[aria-current="page"]');
    const box = side.current;
    if (!el || !box) return;
    const top = el.getBoundingClientRect().top - box.getBoundingClientRect().top;
    if (top < 0 || top > box.clientHeight - 40) box.scrollTop += top - box.clientHeight / 3;
  }, [path]);

  return (
    <div ref={root} className={`${chat.theme} ${s.docs} ${fontClass}`} data-theme="light" data-pref="system" suppressHydrationWarning>
      <ThemeScript />
      <SiteBar
        active="design"
        pref={pref}
        onPref={setPref}
        wide
        action={<Link href="/" className={siteStyles.cta}>Open the prototype</Link>}
      />
      {!home && (
        <nav className={s.strip} aria-label="Pages">
          <Link href="/design" aria-current={undefined}>Overview</Link>
          {DOC_PAGES.filter((p) => !p.next).map((p) => (
            <Link key={p.slug} href={`/design/${p.slug}`} aria-current={path === `/design/${p.slug}` ? "page" : undefined}>{p.title}</Link>
          ))}
          <Link href="/design/components" aria-current={path.startsWith("/design/components") ? "page" : undefined}>Components</Link>
        </nav>
      )}
      <div className={home ? s.homeFrame : s.frame}>
        {!home && (
          <aside ref={side} className={s.side} aria-label="Pages">
            <div className={s.group}>
              <Link href="/design">Overview</Link>
            </div>
            {GROUPS.map((g) => (
              <div key={g} className={s.group}>
                <span className={s.groupName}>{`// ${g.toLowerCase()}`}</span>
                {g === "Components" && (
                  <>
                    <Link href="/design/components" aria-current={path === "/design/components" ? "page" : undefined}>All components</Link>
                    {USED_GROUPS.map((cg) => (
                      <Fragment key={cg}>
                        <span className={s.subName}>{cg}</span>
                        {COMPONENTS.filter((p) => p.group === cg).map((p) => (
                          <Link key={p.slug} href={`/design/components/${p.slug}`} aria-current={path === `/design/components/${p.slug}` ? "page" : undefined}>{p.title}</Link>
                        ))}
                      </Fragment>
                    ))}
                  </>
                )}
                {DOC_PAGES.filter((p) => p.group === g).map((p) =>
                  p.next ? (
                    <span key={p.slug} className={s.soon}>{p.title}<span className={s.soonTag}>next</span></span>
                  ) : (
                    <Link key={p.slug} href={`/design/${p.slug}`} aria-current={path === `/design/${p.slug}` ? "page" : undefined}>{p.title}</Link>
                  ),
                )}
              </div>
            ))}
            <div className={s.sideFoot}>
              <span className={s.note}>{"// v1 · 30 nov 2026"}</span>
            </div>
          </aside>
        )}
        <main className={s.main} id="docs-main"><DocsPhoneProvider>{children}</DocsPhoneProvider></main>
        {!home && <Toc key={path} />}
      </div>
    </div>
  );
}

interface Heading { id: string; text: string }

/** "On this page": the sections, the one you're in, and how far through you are. */
function Toc() {
  const [{ heads, words }, setInfo] = useState<{ heads: Heading[]; words: number }>({ heads: [], words: 0 });
  const [on, setOn] = useState("");
  const [read, setRead] = useState(0);

  useEffect(() => {
    const main = document.getElementById("docs-main");
    if (!main) return;
    const sections = [...main.querySelectorAll<HTMLElement>("section[id]")];
    // The page is in the DOM once the route renders; read it once, here.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setInfo({ heads: sections.map((el) => ({ id: el.id, text: el.querySelector("h2")?.textContent ?? el.id })), words: (main.innerText.match(/\S+/g) ?? []).length });

    let frame = 0;
    const measure = () => {
      frame = 0;
      const top = main.getBoundingClientRect().top + window.scrollY;
      const span = main.offsetHeight - window.innerHeight;
      setRead(Math.max(0, Math.min(1, span > 0 ? (window.scrollY - top + 64) / span : 1)));
      let current = sections[0]?.id ?? "";
      for (const el of sections) if (el.getBoundingClientRect().top < window.innerHeight * 0.32) current = el.id;
      setOn(current);
    };
    const onScroll = () => { if (!frame) frame = requestAnimationFrame(measure); };
    measure();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      cancelAnimationFrame(frame);
    };
  }, []);

  const left = Math.max(0, Math.ceil((words * (1 - read)) / 230));
  const c = 2 * Math.PI * 6;
  return (
    <aside className={s.toc} aria-label="On this page">
      <div className={s.tocHead}><IconListView size={16} />On this page</div>
      <ul className={s.tocList}>
        {heads.map((h) => (
          <li key={h.id}>
            <a href={`#${h.id}`} data-on={on === h.id ? "" : undefined}><span>{h.text}</span></a>
          </li>
        ))}
      </ul>
      <div className={s.stats}>
        <div>
          <svg className={s.ringMeter} viewBox="0 0 16 16" aria-hidden="true">
            <circle cx="8" cy="8" r="6" />
            <circle cx="8" cy="8" r="6" strokeDasharray={c} strokeDashoffset={c * (1 - read)} />
          </svg>
          {Math.round(read * 100)}% read
        </div>
        <div><span style={{ width: 16, textAlign: "center", fontWeight: 600 }}>T</span>{words.toLocaleString("en")} words</div>
        <div><IconClock size={16} />{left} min left</div>
      </div>
    </aside>
  );
}

/** Copy the page as text, or its link. */
export function PageActions({ title }: { title: string }) {
  const [done, setDone] = useState<"" | "page" | "link">("");
  const copy = async (what: "page" | "link") => {
    const main = document.getElementById("docs-main");
    const text = what === "link" ? location.href : `${title}\n${location.href}\n\n${main?.innerText ?? ""}`;
    try {
      await navigator.clipboard.writeText(text);
      setDone(what);
      setTimeout(() => setDone(""), 1600);
    } catch {
      /* no clipboard: nothing to say */
    }
  };
  return (
    <div className={s.pageActions}>
      <button type="button" className={s.pill} data-done={done === "page" ? "" : undefined} onClick={() => copy("page")}>
        {done === "page" ? <IconCheck size={15} /> : <IconCopy size={15} />}
        {done === "page" ? "Copied" : "Copy page"}
      </button>
      <button type="button" className={s.pill} data-done={done === "link" ? "" : undefined} onClick={() => copy("link")}>
        {done === "link" ? <IconCheck size={15} /> : <IconLink size={15} />}
        {done === "link" ? "Copied" : "Copy link"}
      </button>
    </div>
  );
}



import type { Metadata } from "next";
import Link from "next/link";
import DotReveal from "@/components/brand/DotReveal";
import { NodMark } from "@/components/brand/NodMark";
import site from "@/components/brand/site.module.css";
import HomeHero from "@/components/design/HomeHero";
import { docStyles as s, Note } from "@/components/design/kit";
import { DOC_PAGES, type DocGroup } from "@/components/design/pages";
import { COMPONENTS, USED_GROUPS } from "@/components/design/components/registry";
import c from "@/components/design/components/components.module.css";
import d from "@/components/design/demos/demos.module.css";

export const metadata: Metadata = {
  title: "nod design system",
  description: "How nod looks, speaks and moves: the brand, the foundations, and the components of the app, with live demos.",
};

const GROUPS: { group: DocGroup; note: string; title: string }[] = [
  { group: "Brand", note: "// why and how it speaks", title: "Brand" },
  { group: "Foundations", note: "// the app's tokens, live", title: "Foundations" },
  { group: "Applications", note: "// the brand, out in the world", title: "Applications" },
  { group: "Components", note: "// the app's own, live", title: "Components" },
];

/** A small picture for each page's tile. */
function Art({ slug }: { slug: string }) {
  switch (slug) {
    case "foundation":
      return (
        <span className={d.artPages}>
          <i /><i /><i />
        </span>
      );
    case "voice":
      return <span className={d.artVoice}><span>Couldn&apos;t send.</span><span>Try again.</span></span>;
    case "logo":
      return <span style={{ color: "var(--ink)" }}><NodMark height={52} /></span>;
    case "colour":
      return (
        <span className={d.artColour}>
          {["var(--bg)", "var(--surface)", "var(--fill-2)", "var(--ink-3)", "var(--ink)", "var(--accent)"].map((c) => <i key={c} style={{ background: c }} />)}
        </span>
      );
    case "typography":
      return <span className={d.artType}>Aa<small>Geist · Outfit · Mono</small></span>;
    case "shape":
      return <span className={d.artShape}><i><i><i /></i></i></span>;
    case "depth":
      return <span className={d.artDepth}><i /><i /><i /></span>;
    case "motion":
      return (
        <svg className={d.artMotion} viewBox="0 0 120 80" aria-hidden="true">
          <path d="M6 74 C32 74 30 6 114 6" />
          <circle cx="114" cy="6" r="4" />
        </svg>
      );
    case "emails":
      return (
        <svg className={d.artMail} viewBox="0 0 120 80" aria-hidden="true">
          <rect x="14" y="10" width="92" height="60" rx="10" />
          <path d="M16 16 60 46 104 16" />
        </svg>
      );
    default:
      return <span className={d.artSoon}><i /><i /><i /><i /></span>;
  }
}

export default function DesignHome() {
  return (
    <div className={s.home}>
      <section className={s.homeHero}>
        <div>
          <Note>{"// nod design system · v1"}</Note>
          <h1 className={s.homeTitle}>How nod looks, speaks <span>and moves.</span></h1>
          <p className={s.homeLede}>The brand and the app&apos;s foundations in one place, each with a live demo you can play with. Everything here follows the app: its tokens, its type, its light and dark.</p>
          <div className={s.homeCtas}>
            <Link href="/design/foundation" className={site.cta}>Start with the foundation</Link>
            <Link href="/" className={site.ghost}>Open the prototype</Link>
          </div>
        </div>
        <HomeHero />
      </section>

      {GROUPS.map((g) => (
        <section key={g.group}>
          <div className={s.groupTitle}>
            <h2>{g.title}</h2>
            <Note>{g.note}</Note>
          </div>
          {g.group === "Components" ? (
            <div className={c.homeComps}>
              {USED_GROUPS.map((cg) => (
                <div key={cg}>
                  <Note>{`// ${cg.toLowerCase()}`}</Note>
                  {COMPONENTS.filter((p) => p.group === cg).map((p) => <Link key={p.slug} href={`/design/components/${p.slug}`}>{p.title}</Link>)}
                </div>
              ))}
            </div>
          ) : (
          <div className={s.tiles}>
            {DOC_PAGES.filter((p) => p.group === g.group).map((p) => {
              const body = (
                <div className={s.ring}>
                  <div className={s.card}>
                    <div className={s.tileArt}><DotReveal radius={100} /><Art slug={p.next ? "" : p.slug} /></div>
                    <div className={s.tileBody}>
                      <b>{p.title}{p.next && <Note>{"// next"}</Note>}</b>
                      <p>{p.lede}</p>
                    </div>
                  </div>
                </div>
              );
              return p.next ? (
                <div key={p.slug} className={s.tileSoon}>{body}</div>
              ) : (
                <Link key={p.slug} href={`/design/${p.slug}`} className={s.tileLink}>{body}</Link>
              );
            })}
          </div>
          )}
        </section>
      ))}

      <footer className={s.docsFoot}>
        <Note>{"// nod design system · v1 · 30 nov 2026"}</Note>
        <Note>{"// follows the app · light and dark"}</Note>
      </footer>
    </div>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { PageActions } from "@/components/design/DocsFrame";
import { docStyles as s, Note } from "@/components/design/kit";
import { COMPONENTS, USED_GROUPS } from "@/components/design/components/registry";
import c from "@/components/design/components/components.module.css";

export const metadata: Metadata = {
  title: "Components · nod design system",
  description: "Every component in the nod app, with live examples, the code, how to use it, and its props.",
};

export default function ComponentsIndex() {
  return (
    <article className={s.col}>
      <header className={s.pageTop}>
        <Note>{"// components · the app's own"}</Note>
        <h1 className={s.h1} style={{ marginTop: 14 }}>Components</h1>
        <p className={s.lede}>Every piece the app is built from, each live and unchanged: what it&apos;s for, the code, how to use it, and its props.</p>
        <PageActions title="Components" />
      </header>

      <div className={c.index}>
        {USED_GROUPS.map((g) => (
          <section key={g} id={g.toLowerCase()} className={c.indexGroup}>
            <h2 className={s.h2}>{g}</h2>
            <div className={c.indexList}>
              {COMPONENTS.filter((p) => p.group === g).map((p) => (
                <Link key={p.slug} href={`/design/components/${p.slug}`}>{p.title}</Link>
              ))}
            </div>
          </section>
        ))}
      </div>

      <footer className={s.docsFoot}>
        <Note>{"// nod design system · v1"}</Note>
        <Note>{"// follows the app · light and dark"}</Note>
      </footer>
    </article>
  );
}

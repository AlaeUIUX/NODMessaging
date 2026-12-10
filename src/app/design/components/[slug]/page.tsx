import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { IconBack, IconChevron } from "@/components/chat/Icons";
import { PageActions } from "@/components/design/DocsFrame";
import { DevicePicker } from "@/components/design/components/Phone";
import { docStyles as s, Note } from "@/components/design/kit";
import { COMP_CONTENT } from "@/components/design/components";
import { compBySlug, COMPONENTS } from "@/components/design/components/registry";
import c from "@/components/design/components/components.module.css";

export function generateStaticParams() {
  return COMPONENTS.map((p) => ({ slug: p.slug }));
}
export const dynamicParams = false;

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = compBySlug((await params).slug);
  if (!p) return {};
  return { title: `${p.title} · nod components`, description: p.description };
}

export default async function ComponentPage({ params }: Props) {
  const { slug } = await params;
  const page = compBySlug(slug);
  const Body = COMP_CONTENT[slug];
  if (!page || !Body) notFound();
  const i = COMPONENTS.indexOf(page);
  const prev = COMPONENTS[i - 1];
  const next = COMPONENTS[i + 1];

  return (
    <article className={s.col}>
      <header className={s.pageTop} style={{ marginBottom: 8 }}>
        <Note>{`// components · ${page.group.toLowerCase()}`}</Note>
        <h1 className={s.h1} style={{ marginTop: 14 }}>{page.title}</h1>
        <p className={s.lede}>{page.description}</p>
        <div className={c.headRow}>
          <div className={c.headActions}>
            <PageActions title={page.title} />
            <DevicePicker />
          </div>
          <nav className={c.arrows} aria-label="Components">
            {prev ? <Link href={`/design/components/${prev.slug}`} aria-label={`Previous: ${prev.title}`}><IconBack size={16} /></Link> : <span><IconBack size={16} /></span>}
            {next ? <Link href={`/design/components/${next.slug}`} aria-label={`Next: ${next.title}`}><IconChevron size={16} /></Link> : <span><IconChevron size={16} /></span>}
          </nav>
        </div>
      </header>

      <Body />

      <nav className={s.pager} aria-label="More components">
        {prev ? (
          <Link href={`/design/components/${prev.slug}`}>
            <Note>{"// previous"}</Note>
            <b>{prev.title}</b>
          </Link>
        ) : (
          <Link href="/design/components">
            <Note>{"// all"}</Note>
            <b>Components</b>
          </Link>
        )}
        {next && (
          <Link href={`/design/components/${next.slug}`} className={s.nextLink}>
            <Note>{"// next"}</Note>
            <b>{next.title}</b>
          </Link>
        )}
      </nav>
      <footer className={s.docsFoot}>
        <Note>{"// nod design system · v1"}</Note>
        <Note>{"// follows the app · light and dark"}</Note>
      </footer>
    </article>
  );
}

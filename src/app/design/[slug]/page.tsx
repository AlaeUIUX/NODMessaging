import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PageActions } from "@/components/design/DocsFrame";
import { docStyles as s, Note } from "@/components/design/kit";
import { LIVE_PAGES, pageBySlug } from "@/components/design/pages";
import { CONTENT } from "@/components/design/content";

export function generateStaticParams() {
  return LIVE_PAGES.map((p) => ({ slug: p.slug }));
}
export const dynamicParams = false;

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = pageBySlug((await params).slug);
  if (!p) return {};
  return { title: `${p.title} · nod design system`, description: p.lede };
}

export default async function Page({ params }: Props) {
  const { slug } = await params;
  const page = pageBySlug(slug);
  const Body = CONTENT[slug];
  if (!page || !Body) notFound();
  const i = LIVE_PAGES.indexOf(page);
  const prev = LIVE_PAGES[i - 1];
  const next = LIVE_PAGES[i + 1];

  return (
    <article className={s.col}>
      <header className={s.pageTop}>
        <Note>{page.note}</Note>
        <h1 className={s.h1} style={{ marginTop: 14 }}>{page.title}</h1>
        <p className={s.lede}>{page.lede}</p>
        <PageActions title={page.title} />
      </header>

      <Body />

      <nav className={s.pager} aria-label="More pages">
        {prev && (
          <Link href={`/design/${prev.slug}`}>
            <Note>{"// previous"}</Note>
            <b>{prev.title}</b>
          </Link>
        )}
        {next && (
          <Link href={`/design/${next.slug}`} className={s.nextLink}>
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

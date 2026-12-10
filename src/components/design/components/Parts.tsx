import type { ReactNode } from "react";
import { Section } from "../kit";
import { SourceInfo } from "./Api";
import { CodeBlock } from "./Code";
import { compBySlug } from "./registry";

/*
 * The sections every component page has, in shadcn's order: where it lives
 * (instead of Installation: nothing to install, it's in the app), then Usage.
 */

export function Source({ slug, children }: { slug: string; children?: ReactNode }) {
  const page = compBySlug(slug)!;
  return (
    <Section title="Source">
      {children ?? <p>Already in the app; nothing to install. Import it from where it lives.</p>}
      <SourceInfo page={page} />
    </Section>
  );
}

export function Usage({ slug, code, children }: { slug: string; code: string; children?: ReactNode }) {
  const page = compBySlug(slug)!;
  return (
    <Section title="Usage">
      {children}
      <CodeBlock code={page.importFrom} />
      <CodeBlock code={code} />
    </Section>
  );
}

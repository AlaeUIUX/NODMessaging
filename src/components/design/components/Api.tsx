import type { ReactNode } from "react";
import type { CompPage } from "./registry";
import c from "./components.module.css";

export type Prop = [name: string, type: string, def: string, about: ReactNode];

/** The props a component takes: name, type, default, what it does. */
export function ApiTable({ props, name }: { props: Prop[]; name?: string }) {
  return (
    <div className={c.api}>
      {name && <div className={c.apiName}><code>{name}</code></div>}
      <div className={c.apiScroll}>
        <table>
          <thead>
            <tr><th>Prop</th><th>Type</th><th>Default</th></tr>
          </thead>
          <tbody>
            {props.map(([prop, type, def, about]) => (
              <tr key={prop}>
                <td><code className={c.apiProp}>{prop}</code><span className={c.apiAbout}>{about}</span></td>
                <td><code className={c.apiType}>{type}</code></td>
                <td><code className={c.apiDef}>{def}</code></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/** "A > B > C" as a tree, as shadcn shows composition. */
export function Tree({ lines }: { lines: string[] }) {
  return <pre className={c.tree}>{lines.join("\n")}</pre>;
}

/** Do / Don't, side by side. */
export function Guidance({ dos, donts }: { dos: ReactNode[]; donts: ReactNode[] }) {
  return (
    <div className={c.guide}>
      <div data-kind="do"><b>Do</b><ul>{dos.map((d, i) => <li key={i}>{d}</li>)}</ul></div>
      <div data-kind="dont"><b>Don&apos;t</b><ul>{donts.map((d, i) => <li key={i}>{d}</li>)}</ul></div>
    </div>
  );
}

/** Where a component lives: its file, its import, its styles. nod has no package to install; the component is already in the app. */
export function SourceInfo({ page }: { page: CompPage }) {
  return (
    <div className={c.source}>
      <div><span>File</span><code>{page.source}</code></div>
      <div><span>Import</span><code>{page.importFrom}</code></div>
      <div><span>Styles</span><code>{page.styles}</code></div>
    </div>
  );
}

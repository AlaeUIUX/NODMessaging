/**
 * A small TSX highlighter for the docs' code blocks: enough to tell keywords,
 * strings, tags, props and comments apart. No dependency, no runtime cost
 * beyond one regex pass.
 */

export type TokenKind = "plain" | "comment" | "string" | "keyword" | "tag" | "attr" | "number" | "component" | "punct";

const RULES: [TokenKind, RegExp][] = [
  ["comment", /\{?\/\*[\s\S]*?\*\/\}?|\/\/[^\n]*/y],
  ["string", /"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'|`(?:[^`\\]|\\.)*`/y],
  ["tag", /<\/?[A-Za-z][\w.]*|\/?>/y],
  ["keyword", /\b(?:import|from|export|default|const|let|function|return|if|else|true|false|null|undefined|type|interface|new|as|await|async)\b/y],
  ["attr", /\b[a-zA-Z][\w-]*(?==)/y],
  ["number", /\b\d+(?:\.\d+)?\b/y],
  ["component", /\b[A-Z][A-Za-z0-9]*\b/y],
  ["punct", /[{}()[\]=,;:.?]/y],
];

export function tokenize(code: string): { kind: TokenKind; text: string }[] {
  const out: { kind: TokenKind; text: string }[] = [];
  let i = 0;
  let plain = "";
  const flush = () => { if (plain) { out.push({ kind: "plain", text: plain }); plain = ""; } };
  outer: while (i < code.length) {
    for (const [kind, re] of RULES) {
      re.lastIndex = i;
      const m = re.exec(code);
      if (m && m[0].length) {
        flush();
        out.push({ kind, text: m[0] });
        i += m[0].length;
        continue outer;
      }
    }
    plain += code[i++];
  }
  flush();
  return out;
}

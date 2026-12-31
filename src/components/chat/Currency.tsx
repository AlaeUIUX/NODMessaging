"use client";

import { Fragment, useMemo, useState } from "react";
import { Emoji } from "@/lib/chat/emoji";
import { allCurrencies, currencyFlag, currencyMatches, currencyName, recentCurrencies } from "@/lib/chat/money";
import { CURRENCIES } from "@/lib/chat/receipt";
import { IconCheck, IconChevronDown, IconSearch } from "./Icons";
import f from "./mindfields.module.css";
import a from "./cardactions.module.css";

/**
 * Mind's currency picker in two parts, for forms where the amount is its own
 * big figure (Pay, Request, an invoice): the button with the flag and code, and
 * the list it opens. Same look, same recents, same search.
 */
export function CurrencyButton({ currency, open, onClick, disabled }: { currency: string; open: boolean; onClick: () => void; disabled?: boolean }) {
  return (
    <button type="button" className={`${f.currency} ${a.currencyBtn}`} onClick={onClick} disabled={disabled} aria-expanded={open} aria-label={`Currency: ${currencyName(currency)}`}>
      <Emoji char={currencyFlag(currency)} />
      <b>{currency}</b>
      <IconChevronDown size={14} />
    </button>
  );
}

export function CurrencyList({ currency, onPick }: { currency: string; onPick: (code: string) => void }) {
  const [q, setQ] = useState("");
  const all = useMemo(() => allCurrencies(), []);
  const [recent] = useState(recentCurrencies);
  const query = q.trim().toLowerCase();
  // Recent first (once there is one), then the common ones, then everything else; a search looks through them all.
  const groups = query
    ? [{ label: "", list: all.filter((c) => currencyMatches(c, query)) }]
    : [
      { label: "Recent", list: recent },
      { label: "Common", list: CURRENCIES.filter((c) => !recent.includes(c)) },
      { label: "All", list: all.filter((c) => !recent.includes(c) && !CURRENCIES.includes(c)) },
    ].filter((g) => g.list.length);
  const shown = groups.flatMap((g) => g.list);
  return (
    <div className={f.currencies}>
      <label className={f.currencySearch}>
        <IconSearch size={16} />
        <input
          autoFocus
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter" && shown.length) onPick(shown[0]); }}
          placeholder="Search code, name, country"
          aria-label="Search currencies"
        />
      </label>
      <div className={f.currencyList} role="listbox" aria-label="Currencies">
        {groups.map((g) => (
          <Fragment key={g.label}>
            {g.label && <p className={f.currencyHead}>{g.label}</p>}
            {g.list.map((c) => (
              <button key={c} type="button" role="option" aria-selected={c === currency} onClick={() => onPick(c)}>
                <Emoji char={currencyFlag(c)} />
                <span><b>{currencyName(c)}</b><small>{c}</small></span>
                {c === currency && <IconCheck size={14} />}
              </button>
            ))}
          </Fragment>
        ))}
        {!shown.length && <p className={f.note}>No results for “{q.trim()}”.</p>}
      </div>
    </div>
  );
}

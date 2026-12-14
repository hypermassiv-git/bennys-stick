"use client";

import { PILL } from "@/components/TokenPicker";
import { TokenIcon } from "@/components/TokenIcon";

/**
 * An amount pill that hugs its number, with the same 12px either side as the token pickers. An
 * invisible copy of the text sets the width; the input sits on top of it. Same as Mermaid Maths.
 */
export function MoneyInput({ value, onChange, label }: { value: string; onChange: (v: string) => void; label: string }) {
  return (
    <label className={`${PILL} cursor-text px-3 focus-within:ring-2 focus-within:ring-violet-strong`}>
      <span className="text-ink-muted">$</span>
      <span className="inline-grid max-w-[12ch] pl-0.5">
        <span className="invisible col-start-1 row-start-1 overflow-hidden whitespace-pre font-semibold tabular-nums" aria-hidden>
          {value || "0"}
        </span>
        <input
          inputMode="decimal"
          autoComplete="off"
          size={1}
          aria-label={label}
          value={value}
          placeholder="0"
          onChange={(e) => onChange(e.target.value.replace(/[^0-9.,]/g, ""))}
          className="col-start-1 row-start-1 w-full min-w-0 bg-transparent font-semibold tabular-nums outline-none placeholder:text-ink-muted"
        />
      </span>
    </label>
  );
}

/** A token shown in a sentence that the user can't change: it follows from the position. */
export function FixedToken({ symbol, name }: { symbol: string; name: string }) {
  return (
    <span className={`${PILL} gap-2 bg-black/15 px-3 font-semibold`}>
      <TokenIcon symbol={symbol} size={24} />
      {name}
    </span>
  );
}

export function parseAmount(s: string): number {
  const n = Number(s.replace(/,/g, ""));
  return Number.isFinite(n) && n > 0 ? n : 0;
}

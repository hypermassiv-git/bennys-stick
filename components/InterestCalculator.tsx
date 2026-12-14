"use client";

import { BennySays } from "@/components/Benny";
import { FixedToken, MoneyInput } from "@/components/MoneyInput";
import { Notice } from "@/components/Notice";
import { TokenPicker } from "@/components/TokenPicker";
import { clockTime, healthText, healthTone, money, pctTidy, price, tokenAmount } from "@/lib/format";
import { DURATIONS, displayName, interestCost, maxFirstBorrow, type Plan, type Summary, supplyEarnings } from "@/lib/strategy";

const WELL = "rounded-panel bg-white/[0.03] ring-1 ring-white/10";

export function InterestCalculator({
  plan,
  collUsd,
  onCollUsd,
  borrowUsd,
  onBorrowUsd,
  days,
  onDays,
  c,
  b,
  summary,
  checkedAt,
  refreshing,
  onRefresh,
  sample,
  stables,
  onStable,
}: {
  plan: Plan;
  collUsd: string;
  onCollUsd: (v: string) => void;
  borrowUsd: string;
  onBorrowUsd: (v: string) => void;
  days: number;
  onDays: (d: number) => void;
  c: number;
  b: number;
  summary: Summary;
  checkedAt: number | null;
  refreshing: boolean;
  onRefresh: () => void;
  sample: boolean;
  stables: string[];
  onStable: (s: string) => void;
}) {
  const x = displayName(plan.asset.symbol);
  const borrowedName = displayName(plan.borrowed.symbol);
  const collName = displayName(plan.collateral.symbol);
  const max = maxFirstBorrow(plan, c);
  const tooMuch = b > max + 0.005;
  const ready = c > 0 && b > 0 && !tooMuch;
  const i = interestCost(b, plan.borrowed.borrowApr, days, plan.borrowed.priceUsd);
  const earn = supplyEarnings(plan, c, b, days);
  const durLabel = DURATIONS.find((d) => d.days === days)?.label ?? `${days} days`;

  return (
    <section aria-labelledby="calc-title" className="panel relative z-10 p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="label" id="calc-title">
          What the loan costs
        </div>
        <div className="flex items-center gap-2 text-[12px] text-ink-muted">
          {sample && <span className="rounded-full bg-medium/10 px-2 py-0.5 text-medium ring-1 ring-medium/25">Sample rates</span>}
          {checkedAt && <span>Checked at {clockTime(checkedAt)}</span>}
          <button type="button" className="btn-ghost h-8 px-3 text-[12px]" onClick={onRefresh} disabled={refreshing}>
            ↻ Refresh
          </button>
        </div>
      </div>

      <div className="mt-4">
        <BennySays side={plan.side}>Borrowing isn&apos;t free. Put in your numbers and I&apos;ll work out the interest.</BennySays>
      </div>

      <div className="mt-3 text-lg font-semibold leading-[3rem] sm:text-xl">
        I&apos;ll supply <MoneyInput value={collUsd} onChange={onCollUsd} label="Amount you supply, in dollars" /> of{" "}
        {plan.side === "short" ? <TokenPicker value={plan.stable.symbol} options={stables} onChange={onStable} label="Stablecoin you supply" /> : <FixedToken symbol={plan.collateral.symbol} name={collName} />}, borrow <MoneyInput value={borrowUsd} onChange={onBorrowUsd} label="Amount you borrow, in dollars" />{" "}
        of {plan.side === "long" ? <TokenPicker value={plan.stable.symbol} options={stables} onChange={onStable} label="Stablecoin you borrow" /> : <FixedToken symbol={plan.borrowed.symbol} name={borrowedName} />} and keep it open for{" "}
        <TokenPicker value={String(days)} onChange={(v) => onDays(Number(v))} options={DURATIONS.map((d) => String(d.days))} format={(v) => DURATIONS.find((d) => String(d.days) === v)?.label ?? v} icons={false} label="How long" />
      </div>

      {tooMuch && (
        <Notice className="mt-4 text-ink">
          Neverland lets you borrow up to about {money(max)} against {money(c)} of {collName} ({pctTidy(plan.collateral.ltv)} of it) in one go.
          Try a smaller loan.
        </Notice>
      )}

      <div className={`${WELL} mt-5 p-4 sm:p-5 ${refreshing ? "opacity-50" : ""} transition-opacity`} aria-live="polite">
        {!ready ? (
          <p className="text-sm text-ink-secondary">Enter what you supply and what you borrow.</p>
        ) : (
          <>
            <dl className="grid gap-4 sm:grid-cols-3">
              <div>
                <dt className="text-xs text-ink-muted">{borrowedName} borrow rate today</dt>
                <dd className="mt-0.5 text-xl font-semibold tabular-nums">{pctTidy(plan.borrowed.borrowApr)} a year</dd>
                <dd className="text-[12px] text-medium">Variable, changes all the time</dd>
              </div>
              <div>
                <dt className="text-xs text-ink-muted">Interest over {durLabel}</dt>
                <dd className="mt-0.5 text-xl font-semibold tabular-nums text-medium">about {money(i.usd)}</dd>
                <dd className="text-[12px] text-ink-secondary">
                  {tokenAmount(i.tokens)} {borrowedName}, about {money(i.perDayUsd)} a day
                </dd>
              </div>
              <div>
                <dt className="text-xs text-ink-muted">Your collateral earns meanwhile</dt>
                <dd className="mt-0.5 text-xl font-semibold tabular-nums text-low">about {money(earn)}</dd>
                <dd className="text-[12px] text-ink-secondary">
                  {pctTidy(plan.collateral.supplyApr)} a year on {money(c + b)} of {collName}, also variable
                </dd>
              </div>
            </dl>
            <div className="mt-4 grid gap-4 border-t border-white/10 pt-4 sm:grid-cols-3">
              <div>
                <div className="text-xs text-ink-muted">Net cost of holding it</div>
                <div className="mt-0.5 font-semibold tabular-nums">{i.usd - earn > 0 ? `about ${money(i.usd - earn)}` : `none: you earn about ${money(earn - i.usd)}`}</div>
              </div>
              <div>
                <div className="text-xs text-ink-muted">Health factor</div>
                <div className={`mt-0.5 font-semibold tabular-nums ${healthTone(summary.hf)}`}>{healthText(summary.hf)}</div>
              </div>
              <div>
                <div className="text-xs text-ink-muted">Liquidation starts if {x}</div>
                <div className="mt-0.5 font-semibold tabular-nums text-high">
                  {summary.liquidationMove === null || summary.liquidationPriceUsd === null
                    ? "never moves enough"
                    : `${summary.liquidationMove < 0 ? "falls" : "rises"} ${Math.round(Math.abs(summary.liquidationMove) * 100)}% to ${price(summary.liquidationPriceUsd)}`}
                </div>
              </div>
            </div>
          </>
        )}
      </div>

      <div className="mt-4 rounded-xl bg-medium/10 px-4 py-3 text-[13px] leading-relaxed text-ink-secondary ring-1 ring-medium/25">
        <strong className="text-medium">Interest rates are not fixed.</strong> They move with how much of the pool is borrowed, so
        your real cost can be higher or lower, sometimes sharply. This estimate holds today&apos;s rates steady and compounds the
        way Neverland does.
        {plan.side === "short" && ` Interest on a short is owed in ${x}, so its dollar cost also rises if ${x} rises.`}
      </div>
    </section>
  );
}

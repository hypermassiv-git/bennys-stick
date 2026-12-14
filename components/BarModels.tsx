"use client";

import { useEffect, useRef, useState } from "react";
import { Badge } from "@/components/Badge";
import { price } from "@/lib/format";
import { barRows, displayName, type Plan } from "@/lib/strategy";

/** How far the slider goes each way: half the price to one and a half times it. */
const RANGE = 50;

function caption(plan: Plan, move: number): string {
  const x = displayName(plan.asset.symbol);
  if (plan.side === "long") {
    if (move === 0) return `You hold ${x} and owe a loan in dollars. Move the price and watch which bar changes.`;
    return move < 0
      ? `${x} fell, so your ${x} is worth less. The loan stays the same number of dollars. The gap is your loss, and it's bigger than if you'd only held your own ${x}: that's leverage.`
      : `${x} rose, so your ${x} is worth more. The loan stays the same number of dollars. The gap is your profit, and it's bigger than if you'd only held your own ${x}: that's leverage.`;
  }
  if (move === 0) return `You hold Stables and owe a loan in ${x}. Move the price and watch which bar changes.`;
  return move < 0
    ? `${x} fell, so your ${x} loan got cheaper to repay. Your Stables stay the same. The gap is your profit.`
    : `${x} rose, so your ${x} loan costs more to repay. Your Stables stay the same. The gap is your loss.`;
}

/** One row of the bar model: what you hold, or what you owe. */
function Row({
  heading,
  name,
  moves,
  today,
  now,
  scale,
  fill,
  profit,
}: {
  heading: string;
  name: string;
  moves: boolean;
  today: number;
  now: number;
  scale: number;
  fill: string;
  /** Whether the gap on this row is a profit (true) or a loss (false). */
  profit: boolean;
}) {
  const pct = (usd: number) => (usd / scale) * 100;
  const solid = pct(Math.min(today, now));
  const gap = moves ? Math.abs(pct(now) - pct(today)) : 0;
  const shown = gap > 0.3;
  const gapLabel = profit ? "Profit" : "Loss";
  const gapStyle = profit ? "border-low/80 bg-low/10 text-low" : "border-high/80 bg-high/10 text-high";
  const change = !shown ? "the same as today" : now > today ? "bigger than today" : "smaller than today";
  // The label goes inside the gap when it fits, otherwise just past it, so it's never cut off.
  const track = useRef<HTMLDivElement>(null);
  const [trackPx, setTrackPx] = useState(600);
  useEffect(() => {
    const el = track.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setTrackPx(e.contentRect.width));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const fits = (gap / 100) * trackPx >= 58;

  return (
    <div className="grid gap-x-4 gap-y-6 sm:grid-cols-[10.5rem_1fr] sm:gap-y-2 sm:items-center">
      <div>
        <div className="label">{heading}</div>
        <div className="mt-0.5 font-semibold">{name}</div>
        <div className={`text-[12px] ${moves ? "text-lavender" : "text-ink-muted"}`}>{moves ? "↕ Moves with the price" : "Stays the same"}</div>
      </div>

      <div ref={track} className="relative h-12" role="img" aria-label={`${name}: ${change}${shown ? `, ${gapLabel.toLowerCase()}` : ""}.`}>
        {/* The part that's still there. */}
        <div
          className={`absolute inset-y-0 left-0 rounded-md transition-[width] duration-200 ${fill}`}
          style={{ width: `${solid}%` }}
        />

        {/* The gap between today and now: the profit or loss. */}
        <div
          className={`absolute inset-y-0 flex items-center justify-center overflow-hidden rounded-md border-2 border-dashed text-[12px] font-semibold transition-[left,width,opacity] duration-200 ${gapStyle}`}
          style={{
            left: `calc(${solid}% + 3px)`,
            width: `max(0px, calc(${gap}% - 3px))`,
            opacity: shown ? 1 : 0,
            borderWidth: shown ? undefined : 0,
          }}
          aria-hidden
        >
          {fits && <span className="px-1">{gapLabel}</span>}
        </div>
        {shown && !fits && (
          <span
            className={`absolute top-1/2 -translate-y-1/2 whitespace-nowrap text-[12px] font-semibold ${profit ? "text-low" : "text-high"}`}
            style={{ left: `calc(${solid + gap}% + 8px)` }}
            aria-hidden
          >
            {gapLabel}
          </span>
        )}

        {/* Where the moving bar ended at today's price. */}
        {moves && (
          <div className="pointer-events-none absolute -inset-y-2 w-0" style={{ left: `${pct(today)}%` }} aria-hidden>
            <div className="h-full border-l-2 border-white/50" />
            <span className="absolute -top-4 left-1/2 -translate-x-1/2 text-[10px] uppercase tracking-wider text-ink-muted">today</span>
          </div>
        )}
      </div>
    </div>
  );
}

/**
 * The position as two bars on one scale, driven by a price slider (today's price in the middle):
 * what you hold and what you owe. One of them moves with the price, the other stays the same,
 * and the gap the moving one opens up against today is the profit or loss. No amounts on purpose:
 * it's a picture of the strategy, the calculator has the numbers.
 */
export function BarModels({ plan, c, b, liquidationMove }: { plan: Plan; c: number; b: number; liquidationMove: number | null }) {
  const [pct, setPct] = useState(0);
  const x = displayName(plan.asset.symbol);

  // A new side or asset starts again from today's price.
  useEffect(() => setPct(0), [plan.side, plan.asset.symbol]);

  const move = pct / 100;
  // Without amounts entered, show a typical shape: 1 part loan to 2.5 parts your own money.
  const [cc, bb] = c > 0 && b > 0 ? [c, b] : [1000, 400];
  const rows = barRows(plan.side, cc, bb, move);
  // One scale across the whole slider, so the moving bar visibly grows and shrinks.
  const ends = [barRows(plan.side, cc, bb, -RANGE / 100), rows, barRows(plan.side, cc, bb, RANGE / 100)];
  const scale = Math.max(...ends.flatMap((r) => [r.hold.now, r.owe.now]));
  const liqPct = liquidationMove !== null && Math.abs(liquidationMove) * 100 <= RANGE ? liquidationMove * 100 : null;
  const pastLiq = liqPct !== null && (liqPct < 0 ? pct <= liqPct : pct >= liqPct);
  const long = plan.side === "long";

  return (
    <div className="rounded-panel bg-white/[0.03] p-4 ring-1 ring-white/10 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="text-[14px] text-ink-secondary">
          {x} price <span className="font-semibold tabular-nums text-ink">{price(plan.asset.priceUsd * (1 + move))}</span>{" "}
          <span className={`tabular-nums ${pct > 0 ? "text-low" : pct < 0 ? "text-high" : "text-ink-muted"}`}>
            {pct === 0 ? "(today)" : `(${pct > 0 ? "+" : "−"}${Math.abs(pct)}%)`}
          </span>
        </div>
        {pct === 0 ? (
          <Badge>Where you start</Badge>
        ) : rows.resultUsd >= 0 ? (
          <Badge tone="low">In profit</Badge>
        ) : (
          <Badge tone="high">At a loss</Badge>
        )}
      </div>

      <div className="mt-4">
        <label htmlFor="price-slider" className="sr-only">
          {x} price change
        </label>
        <div className="relative">
          {liqPct !== null && (
            <span
              className="pointer-events-none absolute top-1/2 h-4 w-0.5 -translate-y-1/2 rounded-full bg-high"
              style={{ left: `calc(${((liqPct + RANGE) / (2 * RANGE)) * 100}% - 1px)` }}
              aria-hidden
            />
          )}
          <input
            id="price-slider"
            type="range"
            min={-RANGE}
            max={RANGE}
            step={1}
            value={pct}
            onChange={(e) => setPct(Number(e.target.value))}
            aria-valuetext={pct === 0 ? `${x} at today's price` : `${x} ${pct > 0 ? "up" : "down"} ${Math.abs(pct)}%`}
            className="price-slider w-full"
          />
        </div>
        <div className="mt-1.5 flex justify-between text-[12px] text-ink-muted">
          <span>
            {x} down {RANGE}%
          </span>
          <button type="button" onClick={() => setPct(0)} className="rounded-full px-2 hover:bg-white/5 hover:text-ink">
            Today
          </button>
          <span>
            {x} up {RANGE}%
          </span>
        </div>
        {liqPct !== null && (
          <div className="mt-1 flex items-center gap-1.5 text-[12px] text-ink-muted">
            <span className="inline-block h-3 w-0.5 rounded-full bg-high" aria-hidden /> Where liquidation would start
          </div>
        )}
      </div>

      <div className="mt-8 space-y-7">
        <Row
          heading="What you hold"
          name={long ? `Your ${x}` : "Your Stables"}
          moves={rows.moving === "hold"}
          today={rows.hold.today}
          now={rows.hold.now}
          scale={scale}
          fill="bg-violet/30 ring-1 ring-inset ring-violet-strong/60 text-lavender"
          profit={rows.hold.now >= rows.hold.today}
        />
        <Row
          heading="What you owe"
          name={long ? "Your loan in dollars" : `Your ${x} loan`}
          moves={rows.moving === "owe"}
          today={rows.owe.today}
          now={rows.owe.now}
          scale={scale}
          fill="bg-medium/25 ring-1 ring-inset ring-medium/50 text-medium"
          profit={rows.owe.now <= rows.owe.today}
        />
      </div>

      <p className="mt-5 min-h-[3rem] text-[14px] leading-relaxed text-ink-secondary">
        {caption(plan, move)}
        {pastLiq && (
          <span className="mt-1 block text-high">
            By here you&apos;d likely have been liquidated: a liquidator would have repaid part of your loan and taken some of your
            collateral plus a bonus.
          </span>
        )}
      </p>
    </div>
  );
}

"use client";

import { BennyCard, BennySays } from "@/components/Benny";
import { PILL, TokenPicker } from "@/components/TokenPicker";
import { type Direction, displayName, type Side } from "@/lib/strategy";

export function SideArrow({ side, className = "size-4" }: { side: Side; className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth={2.4}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      {side === "long" ? <path d="M5 17 17 5m0 0H8m9 0v9" /> : <path d="M5 7l12 12m0 0H8m9 0v-9" />}
    </svg>
  );
}

/** The position the sentence leads to. Read-only: it follows from "go up" or "go down". */
export function PositionPill({ side }: { side: Side }) {
  const tone = side === "long" ? "bg-low/15 text-low ring-low/40" : "bg-high/15 text-high ring-high/40";
  return (
    <span key={side} className={`${PILL} pop gap-1.5 px-3.5 font-semibold ring-1 ${tone}`} aria-live="polite">
      <SideArrow side={side} />
      {side === "long" ? "Long" : "Short"} position
    </span>
  );
}

/** The main question, in one sentence of pills. */
export function Question({
  asset,
  assets,
  onAsset,
  direction,
  onDirection,
  side,
  note,
}: {
  asset: string;
  assets: string[];
  onAsset: (s: string) => void;
  direction: Direction;
  onDirection: (d: Direction) => void;
  side: Side;
  note: string | null;
}) {
  const name = displayName(asset);
  return (
    <section
      aria-labelledby="question-title"
      className="panel relative z-10 rise p-5 sm:p-6"
      style={{ "--d": "240ms" } as React.CSSProperties}
    >
      <div className="label" id="question-title">
        What&apos;s your hunch?
      </div>
      <div className="sm:flex sm:items-start sm:gap-6">
        <div className="min-w-0 flex-1">
          <div className="mt-3 text-lg font-semibold leading-[3rem] sm:text-xl">
            I think <TokenPicker value={asset} onChange={onAsset} options={assets} format={displayName} label="Asset" /> will{" "}
            <TokenPicker
              value={direction}
              onChange={(v) => onDirection(v as Direction)}
              options={["up", "down"]}
              format={(v) => (v === "up" ? "go up" : "go down")}
              icons={false}
              label="Direction"
            />{" "}
            and want to take up a <PositionPill side={side} />
          </div>
          {note && <p className="mt-2 text-[13px] text-medium">{note}</p>}
          <div className="mt-4 border-t border-white/10 pt-4">
            <BennySays side={side}>
              {side === "long" ? (
                <>
                  <strong className="text-low">Stick up, that&apos;s a long!</strong> A long on {name} makes money when {name} rises. You
                  end up holding more {name} than you could pay for, using a dollar loan from Neverland. That makes it a{" "}
                  <strong className="text-ink">leveraged</strong> position: your gains and your losses are both bigger than just holding{" "}
                  {name}.
                </>
              ) : (
                <>
                  <strong className="text-high">Stick down, that&apos;s a short!</strong> A short on {name} makes money when {name} falls.
                  You borrow {name} from Neverland, sell it now, and buy it back later, hopefully for less.
                </>
              )}
            </BennySays>
          </div>
        </div>
        <BennyCard side={side} className="mt-5 sm:mt-1" />
      </div>
    </section>
  );
}

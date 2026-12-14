import { TokenIcon } from "@/components/TokenIcon";

/** The stablecoins shown for "Stables": the three main dollar coins, in this order. */
export const STABLE_ICONS = ["USDC", "USDT0", "AUSD"];

/**
 * "Stables" as one mark: the three stablecoin icons overlapped, each with a thin ring in the card
 * colour so the edges stay readable. Takes the same space as one icon plus two thirds of each extra.
 */
export function StableIcons({ size = 24 }: { size?: number }) {
  const overlap = Math.round(size * 0.42);
  return (
    <span className="inline-flex shrink-0 items-center" aria-hidden>
      {STABLE_ICONS.map((s, i) => (
        <span
          key={s}
          className="inline-flex rounded-full ring-2 ring-surface"
          style={{ marginLeft: i ? -overlap : 0, zIndex: STABLE_ICONS.length - i }}
        >
          <TokenIcon symbol={s} size={size} />
        </span>
      ))}
    </span>
  );
}

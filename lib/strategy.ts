/**
 * How a long or a short is built out of Neverland's two buttons, Supply and Borrow.
 *
 * Long X:  hold X, supply it, borrow a stablecoin, swap that for more X, supply that too.
 * Short X: hold a stablecoin, supply it, borrow X, swap X for the stablecoin, supply that too.
 *
 * Amounts are in dollars at today's price. `collateralUsd` is what the user starts with;
 * `borrowUsd` is the loan. Both models assume the swapped tokens are supplied back as collateral.
 * Everything here is pure.
 */
import type { Market, Reserve } from "@/lib/data/types";
import { familyOf } from "@/lib/families";
import { healthFactor, liquidationPrice, type Position } from "@/lib/engine/liquidation";

export type Direction = "up" | "down";
export type Side = "long" | "short";

export const sideOf = (d: Direction): Side => (d === "up" ? "long" : "short");

/** Staking tokens and PTs track MON or a dollar; people bet on the plain asset instead. */
const DERIVATIVE = /^(SMON|SHMON|GMON|HMON|EARNAUSD|SYZUSD)$|^PT-/i;
const ORDER = ["WMON", "WETH", "WBTC", "CBBTC", "XAUT0"];
const STABLE_ORDER = ["USDC", "USDT0", "AUSD"];

/** What people call the token: MON rather than WMON. */
export function displayName(symbol: string): string {
  if (symbol.toUpperCase() === "WMON") return "MON";
  return symbol;
}

/** The pool people use for this: the main one. */
export function mainMarket(markets: Market[]): Market | undefined {
  return markets.find((m) => m.kind === "main") ?? markets[0];
}

const rank = (s: string, order: string[]) => {
  const i = order.indexOf(s.toUpperCase());
  return i === -1 ? order.length : i;
};

/** Tokens that move in price on their own: not stablecoins, staking tokens or PTs. */
export function volatileAssets(market: Market): Reserve[] {
  return market.reserves
    .filter((r) => familyOf(r.symbol) !== "stable" && !DERIVATIVE.test(r.symbol) && r.priceUsd > 0)
    .sort((a, b) => rank(a.symbol, ORDER) - rank(b.symbol, ORDER));
}

/** Below this, a listing is collateral in name only (some markets set 0.01%). */
const MIN_LTV = 0.05;

/** A long needs the asset to be accepted as collateral; a short needs it to be borrowable. */
export function canDo(r: Reserve, side: Side): boolean {
  return side === "long" ? r.collateralEnabled && r.ltv >= MIN_LTV : r.borrowingEnabled;
}

export function assetsFor(market: Market, side: Side): Reserve[] {
  return volatileAssets(market).filter((r) => canDo(r, side));
}

/**
 * The dollar side: every stablecoin you can borrow (long) or supply as collateral (short). Any of
 * them works the same way; USDC comes first as the most familiar. PTs are left out: they only
 * reach $1 at maturity.
 */
export function stablesFor(market: Market, side: Side): Reserve[] {
  return market.reserves
    .filter((r) => familyOf(r.symbol) === "stable" && !/^PT-/i.test(r.symbol) && r.priceUsd > 0 && canDo(r, side === "long" ? "short" : "long"))
    .sort((a, b) => rank(a.symbol, STABLE_ORDER) - rank(b.symbol, STABLE_ORDER));
}

export interface Plan {
  side: Side;
  asset: Reserve;
  stable: Reserve;
  /** What you supply as collateral. */
  collateral: Reserve;
  /** What you borrow. */
  borrowed: Reserve;
}

/** `stableSymbol` picks the stablecoin; when it can't be used for this side, the first one that can. */
export function planFor(market: Market, assetSymbol: string, direction: Direction, stableSymbol?: string): Plan | null {
  const side = sideOf(direction);
  const asset = market.reserves.find((r) => r.symbol === assetSymbol);
  const stables = stablesFor(market, side);
  const stable = stables.find((r) => r.symbol === stableSymbol) ?? stables[0];
  if (!asset || !stable || !canDo(asset, side)) return null;
  return side === "long"
    ? { side, asset, stable, collateral: asset, borrowed: stable }
    : { side, asset, stable, collateral: stable, borrowed: asset };
}

/** The position after every step, at today's prices, in the engine's terms. */
export function positionOf(plan: Plan, collateralUsd: number, borrowUsd: number): Position {
  const c = plan.collateral;
  const b = plan.borrowed;
  return {
    collateral: [
      { symbol: c.symbol, amount: (collateralUsd + borrowUsd) / c.priceUsd, price: c.priceUsd, lt: c.liquidationThreshold, bonus: c.liquidationBonus, rate: c.supplyApr },
    ],
    debt: borrowUsd > 0 ? [{ symbol: b.symbol, amount: borrowUsd / b.priceUsd, price: b.priceUsd, lt: 0, bonus: 0, rate: b.borrowApr }] : [],
  };
}

/** Neverland's limit for the first borrow, against what you start with (before re-supplying). */
export const maxFirstBorrow = (plan: Plan, collateralUsd: number) => collateralUsd * plan.collateral.ltv;

export interface Interest {
  /** Interest owed over the period, in dollars at today's price. */
  usd: number;
  /** The same, in the borrowed token. */
  tokens: number;
  perDayUsd: number;
}

/**
 * Interest on a variable-rate loan held for `days` at today's yearly rate. Neverland (like Aave)
 * compounds every second, which is the same as continuous compounding: amount × (e^(rate × t) − 1).
 */
export function interestCost(amountUsd: number, apr: number, days: number, priceUsd = 1): Interest {
  const years = days / 365;
  const usd = amountUsd > 0 && apr > 0 && days > 0 ? amountUsd * Math.expm1(apr * years) : 0;
  return { usd, tokens: priceUsd > 0 ? usd / priceUsd : 0, perDayUsd: days > 0 ? usd / days : 0 };
}

/** What the supplied collateral earns over the same period, same compounding. */
export function supplyEarnings(plan: Plan, collateralUsd: number, borrowUsd: number, days: number): number {
  const total = collateralUsd + borrowUsd;
  return total > 0 && days > 0 ? total * Math.expm1(plan.collateral.supplyApr * (days / 365)) : 0;
}

/**
 * Profit or loss in dollars when the asset's price changes by `move` (0.2 = up 20%), before
 * interest, swap costs and liquidations. Long: you hold (C + B) worth of the asset and owe B
 * dollars. Short: you hold C + B dollars and owe B worth of the asset.
 */
export function pnl(side: Side, collateralUsd: number, borrowUsd: number, move: number): number {
  return side === "long" ? (collateralUsd + borrowUsd) * move : -borrowUsd * move;
}

export interface Summary {
  hf: number;
  /** Signed price move of the asset that brings the health factor to 1, or null when it can't. */
  liquidationMove: number | null;
  liquidationPriceUsd: number | null;
  /** How many times the asset's price move hits your money: 1 is plain holding. */
  exposure: number;
}

export function summarize(plan: Plan, collateralUsd: number, borrowUsd: number): Summary {
  const p = positionOf(plan, collateralUsd, borrowUsd);
  const lp = borrowUsd > 0 ? liquidationPrice(p, plan.asset.symbol) : null;
  const exposure = collateralUsd > 0 ? (plan.side === "long" ? (collateralUsd + borrowUsd) / collateralUsd : borrowUsd / collateralUsd) : 0;
  return {
    hf: healthFactor(p),
    liquidationMove: lp ? lp.change : null,
    liquidationPriceUsd: lp ? lp.price : null,
    exposure,
  };
}

export const DURATIONS = [
  { label: "1 week", days: 7 },
  { label: "1 month", days: 30 },
  { label: "3 months", days: 91 },
  { label: "6 months", days: 182 },
  { label: "1 year", days: 365 },
] as const;

/** Two other volatile tokens to name as collateral you could use instead of Stables. */
export function otherCollateral(assetSymbol: string): string[] {
  return ["WETH", "WBTC", "WMON"].filter((s) => s !== assetSymbol.toUpperCase()).slice(0, 2).map(displayName);
}

/** A token that moves with this one, so using it as collateral mostly cancels a short. */
export function sameFamilyExample(assetSymbol: string): string | null {
  const s = assetSymbol.toUpperCase();
  if (s === "WMON") return "shMON";
  if (s === "WBTC") return "cbBTC";
  if (s === "CBBTC") return "WBTC";
  return null;
}

export interface BarRows {
  /** Which row moves with the asset's price: what you hold on a long, what you owe on a short. */
  moving: "hold" | "owe";
  /** Dollar value of what you hold, at today's price and after the move. */
  hold: { today: number; now: number };
  /** Dollar value of what you owe, at today's price and after the move. */
  owe: { today: number; now: number };
  /** Your profit (positive) or loss (negative): the gap between the moving row and its today length. */
  resultUsd: number;
}

/**
 * The two-row bar model. One row moves with the price, the other stays the same, and the gap
 * between the moving row and where it started is the profit or loss.
 * Long: you hold (C + B) worth of the asset, which moves; you owe B dollars, which doesn't.
 * Short: you hold C + B in stables, which don't move; you owe B worth of the asset, which does.
 */
export function barRows(side: Side, c: number, b: number, move: number): BarRows {
  if (side === "long") {
    const now = (c + b) * (1 + move);
    return { moving: "hold", hold: { today: c + b, now }, owe: { today: b, now: b }, resultUsd: now - (c + b) };
  }
  const now = b * (1 + move);
  return { moving: "owe", hold: { today: c + b, now: c + b }, owe: { today: b, now }, resultUsd: b - now };
}

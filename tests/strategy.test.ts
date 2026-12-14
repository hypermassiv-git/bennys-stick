import { describe, expect, it } from "vitest";
import { MOCK_MARKETS } from "@/lib/data/mock";
import {
  assetsFor,
  barRows,
  displayName,
  interestCost,
  mainMarket,
  maxFirstBorrow,
  planFor,
  pnl,
  otherCollateral,
  sameFamilyExample,
  stablesFor,
  summarize,
  volatileAssets,
} from "@/lib/strategy";

const main = mainMarket(MOCK_MARKETS)!;

describe("assets", () => {
  it("offers plain volatile tokens, not stablecoins, staking tokens or PTs", () => {
    const syms = volatileAssets(main).map((r) => r.symbol);
    expect(syms[0]).toBe("WMON");
    expect(syms).toContain("WETH");
    expect(syms).not.toContain("USDC");
    expect(syms).not.toContain("shMON");
    expect(syms.some((s) => s.startsWith("PT-"))).toBe(false);
  });
  it("calls WMON MON", () => {
    expect(displayName("WMON")).toBe("MON");
    expect(displayName("WETH")).toBe("WETH");
  });
  it("only offers what each side can do", () => {
    const m = { ...main, reserves: main.reserves.map((r) => (r.symbol === "WETH" ? { ...r, borrowingEnabled: false } : r)) };
    expect(assetsFor(m, "long").map((r) => r.symbol)).toContain("WETH");
    expect(assetsFor(m, "short").map((r) => r.symbol)).not.toContain("WETH");
    expect(planFor(m, "WETH", "down")).toBeNull();
  });
});

describe("plans", () => {
  it("long: supply the asset, borrow a stablecoin", () => {
    const p = planFor(main, "WMON", "up")!;
    expect(p.side).toBe("long");
    expect(p.collateral.symbol).toBe("WMON");
    expect(p.borrowed.symbol).toBe("USDC");
  });
  it("short: supply a stablecoin, borrow the asset", () => {
    const p = planFor(main, "WETH", "down")!;
    expect(p.side).toBe("short");
    expect(p.collateral.symbol).toBe("USDC");
    expect(p.borrowed.symbol).toBe("WETH");
  });
  it("works with any stablecoin, falling back to the first that fits", () => {
    expect(planFor(main, "WMON", "up", "AUSD")!.borrowed.symbol).toBe("AUSD");
    expect(planFor(main, "WETH", "down", "USDT0")!.collateral.symbol).toBe("USDT0");
    expect(planFor(main, "WMON", "up", "NOPE")!.borrowed.symbol).toBe("USDC");
    // Live, earnAUSD can back a short but can't be borrowed for a long.
    const m = { ...main, reserves: main.reserves.map((r) => (r.symbol === "earnAUSD" ? { ...r, borrowingEnabled: false } : r)) };
    expect(stablesFor(m, "short").map((r) => r.symbol)).toContain("earnAUSD");
    expect(stablesFor(m, "long").map((r) => r.symbol)).not.toContain("earnAUSD");
  });
  it("caps the first borrow at the collateral's LTV", () => {
    const p = planFor(main, "WMON", "up")!;
    expect(maxFirstBorrow(p, 1000)).toBeCloseTo(1000 * p.collateral.ltv);
  });
});

describe("interest", () => {
  it("compounds continuously", () => {
    expect(interestCost(500, 0.07, 365).usd).toBeCloseTo(500 * (Math.exp(0.07) - 1), 6);
    expect(interestCost(500, 0.07, 365).usd).toBeCloseTo(36.25, 2);
  });
  it("converts to tokens and per day", () => {
    const i = interestCost(1000, 0.1, 30, 2000);
    expect(i.tokens).toBeCloseTo(i.usd / 2000, 10);
    expect(i.perDayUsd).toBeCloseTo(i.usd / 30, 10);
  });
  it("is zero with no loan or no time", () => {
    expect(interestCost(0, 0.1, 30).usd).toBe(0);
    expect(interestCost(100, 0.1, 0).usd).toBe(0);
  });
});

describe("payoff", () => {
  it("long gains (C + B) × move, short loses B × move", () => {
    expect(pnl("long", 1000, 500, 0.1)).toBeCloseTo(150);
    expect(pnl("short", 1000, 500, 0.1)).toBeCloseTo(-50);
    expect(pnl("short", 1000, 500, -0.2)).toBeCloseTo(100);
  });
});

describe("liquidation", () => {
  it("long: the asset has to fall to (B / ((C + B) × LT))", () => {
    const p = planFor(main, "WMON", "up")!;
    const s = summarize(p, 1000, 500);
    const expected = 500 / (1500 * p.collateral.liquidationThreshold) - 1;
    expect(s.liquidationMove).toBeCloseTo(expected, 6);
    expect(s.exposure).toBeCloseTo(1.5);
  });
  it("short: the asset has to rise to ((C + B) × LT / B)", () => {
    const p = planFor(main, "WETH", "down")!;
    const s = summarize(p, 1000, 500);
    const lt = p.collateral.liquidationThreshold;
    expect(s.liquidationMove!).toBeCloseTo((1500 * lt) / 500 - 1, 6);
    expect(s.liquidationMove!).toBeGreaterThan(0);
  });
  it("no loan, no liquidation", () => {
    const p = planFor(main, "WMON", "up")!;
    expect(summarize(p, 1000, 0).liquidationMove).toBeNull();
  });
});

describe("other collateral", () => {
  it("names two different tokens, never the one being shorted", () => {
    expect(otherCollateral("WETH")).toEqual(["WBTC", "MON"]);
    expect(otherCollateral("WMON")).toEqual(["WETH", "WBTC"]);
  });
  it("finds a same-family token when there is one", () => {
    expect(sameFamilyExample("WMON")).toBe("shMON");
    expect(sameFamilyExample("WETH")).toBeNull();
  });
});

describe("bar models", () => {
  it("long, price down: the loan stays, MON shrinks, the gap is the loss", () => {
    const r = barRows("long", 1000, 400, -0.2);
    expect(r.moving).toBe("hold");
    expect(r.owe.now).toBe(400);
    expect(r.hold.now).toBeCloseTo(1120);
    expect(r.resultUsd).toBeCloseTo(-280);
    expect(r.hold.now - r.hold.today).toBeCloseTo(r.resultUsd);
  });
  it("long, price up: MON grows past today, the gap is the profit", () => {
    expect(barRows("long", 1000, 400, 0.2).resultUsd).toBeCloseTo(280);
  });
  it("short, price down: the loan gets cheaper, the gap is the profit", () => {
    const r = barRows("short", 1000, 400, -0.2);
    expect(r.moving).toBe("owe");
    expect(r.hold.now).toBe(1400);
    expect(r.owe.now).toBeCloseTo(320);
    expect(r.resultUsd).toBeCloseTo(80);
    expect(r.owe.today - r.owe.now).toBeCloseTo(r.resultUsd);
  });
  it("short, price up: the loan costs more, the gap is the loss", () => {
    expect(barRows("short", 1000, 400, 0.2).resultUsd).toBeCloseTo(-80);
  });
  it("no move: no gap", () => {
    expect(barRows("long", 1000, 400, 0).resultUsd).toBe(0);
    expect(barRows("short", 1000, 400, 0).resultUsd).toBe(0);
  });
});

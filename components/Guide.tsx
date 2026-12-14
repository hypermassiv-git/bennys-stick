"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Hero } from "@/components/Hero";
import { HowItWorks } from "@/components/HowItWorks";
import { InterestCalculator } from "@/components/InterestCalculator";
import { parseAmount } from "@/components/MoneyInput";
import { Notice } from "@/components/Notice";
import { Question } from "@/components/Question";
import { Risks } from "@/components/Risks";
import { Steps } from "@/components/Steps";
import type { Market, MarketsResponse } from "@/lib/data/types";
import { assetsFor, type Direction, displayName, mainMarket, planFor, sideOf, stablesFor, summarize } from "@/lib/strategy";

type Load = { state: "loading" } | { state: "error"; message: string } | { state: "ready"; market: Market; sample: boolean; at: number };

export function Guide() {
  const [load, setLoad] = useState<Load>({ state: "loading" });
  const [refreshing, setRefreshing] = useState(false);
  const [asset, setAsset] = useState("WMON");
  const [stable, setStable] = useState("USDC");
  const [direction, setDirection] = useState<Direction>("up");
  const [note, setNote] = useState<string | null>(null);
  const [collUsd, setCollUsd] = useState("1000");
  const [borrowUsd, setBorrowUsd] = useState("400");
  const [days, setDays] = useState(91);

  const fetchMarkets = useCallback(async () => {
    const res = await fetch("/api/markets", { cache: "no-store" });
    const body = (await res.json()) as MarketsResponse | { error: string };
    if (!res.ok || "error" in body) throw new Error("error" in body ? body.error : "Something went wrong.");
    const market = mainMarket(body.markets);
    if (!market) throw new Error("Neverland's main pool didn't load.");
    return { market, sample: body.mode === "mock", at: Date.now() };
  }, []);

  const loadNow = useCallback(async () => {
    setLoad({ state: "loading" });
    try {
      setLoad({ state: "ready", ...(await fetchMarkets()) });
    } catch (e) {
      setLoad({ state: "error", message: e instanceof Error ? e.message : "Something went wrong." });
    }
  }, [fetchMarkets]);

  useEffect(() => {
    loadNow();
  }, [loadNow]);

  const refresh = async () => {
    setRefreshing(true);
    const started = Date.now();
    try {
      const next = await fetchMarkets();
      await new Promise((r) => setTimeout(r, Math.max(0, 600 - (Date.now() - started))));
      setLoad({ state: "ready", ...next });
    } catch {
      // Keep showing the last good rates.
    } finally {
      setRefreshing(false);
    }
  };

  const market = load.state === "ready" ? load.market : null;
  const side = sideOf(direction);
  const assets = useMemo(() => (market ? assetsFor(market, side).map((r) => r.symbol) : []), [market, side]);
  const current = assets.includes(asset) ? asset : (assets[0] ?? asset);
  const stables = useMemo(() => (market ? stablesFor(market, side).map((r) => r.symbol) : []), [market, side]);
  const plan = market ? planFor(market, current, direction, stable) : null;
  const c = parseAmount(collUsd);
  const b = parseAmount(borrowUsd);
  const summary = useMemo(() => (plan ? summarize(plan, c, b) : null), [plan, c, b]);

  const changeDirection = (d: Direction) => {
    setDirection(d);
    if (!market) return;
    const list = assetsFor(market, sideOf(d)).map((r) => r.symbol);
    if (!list.includes(asset) && list.length) {
      setNote(
        `${displayName(asset)} can't be ${d === "down" ? "borrowed" : "used as collateral"} on Neverland right now, so it can't be ${d === "down" ? "shorted" : "longed"} there. Switched to ${displayName(list[0])}.`,
      );
      setAsset(list[0]);
    } else setNote(null);
  };

  return (
    <div className="space-y-6 pb-6 pt-20 sm:pt-28">
      <Hero />
      {load.state === "loading" && (
        <div className="space-y-6" aria-busy>
          <div className="skeleton h-48 w-full rounded-card" />
          <div className="skeleton h-72 w-full rounded-card" />
        </div>
      )}
      {load.state === "error" && (
        <Notice action={<button type="button" className="btn-ghost h-9 text-ink" onClick={loadNow}>Try again</button>} className="text-ink">
          {load.message}
        </Notice>
      )}
      {load.state === "ready" && !plan && <Notice className="text-ink">Neverland doesn&apos;t list any token that can be {side === "long" ? "longed" : "shorted"} this way right now.</Notice>}
      {load.state === "ready" && plan && summary && (
        <>
          <Question asset={current} assets={assets} onAsset={(s) => { setAsset(s); setNote(null); }} direction={direction} onDirection={changeDirection} side={side} note={note} />
          <HowItWorks plan={plan} c={c} b={b} liquidationMove={summary.liquidationMove} />
          <Steps plan={plan} />
          <InterestCalculator
            stables={stables}
            onStable={setStable}
            plan={plan}
            collUsd={collUsd}
            onCollUsd={setCollUsd}
            borrowUsd={borrowUsd}
            onBorrowUsd={setBorrowUsd}
            days={days}
            onDays={setDays}
            c={c}
            b={b}
            summary={summary}
            checkedAt={load.at}
            refreshing={refreshing}
            onRefresh={refresh}
            sample={load.sample}
          />
          <Risks plan={plan} c={c} b={b} summary={summary} />
        </>
      )}
    </div>
  );
}

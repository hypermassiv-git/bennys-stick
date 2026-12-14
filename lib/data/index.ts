/** Picks mock or live market data and caches live reads. Server-only. */
import "server-only";
import { getDataMode } from "@/config/mode";
import { MOCK_MARKETS } from "./mock";
import type { MarketInternal } from "./onchain";
import type { MarketsResponse } from "./types";

const MARKETS_TTL = 60_000;

let marketsCache: { at: number; value: MarketInternal[] } | null = null;
let marketsInFlight: Promise<MarketInternal[]> | null = null;

async function liveMarkets(): Promise<MarketInternal[]> {
  if (marketsCache && Date.now() - marketsCache.at < MARKETS_TTL) return marketsCache.value;
  if (!marketsInFlight) {
    marketsInFlight = (async () => {
      const { readAllMarkets } = await import("./onchain");
      try {
        const value = await readAllMarkets();
        marketsCache = { at: Date.now(), value };
        return value;
      } catch (e) {
        // Serve the last good read rather than nothing.
        if (marketsCache) return marketsCache.value;
        throw e;
      } finally {
        marketsInFlight = null;
      }
    })();
  }
  return marketsInFlight;
}

export async function getMarkets(): Promise<MarketsResponse> {
  if (getDataMode() === "mock") return { mode: "mock", markets: MOCK_MARKETS };
  return { mode: "live", markets: (await liveMarkets()).map((m) => m.market) };
}

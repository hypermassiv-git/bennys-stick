import { BennySays } from "@/components/Benny";
import { Badge, type BadgeTone } from "@/components/Badge";
import { money, pctTidy, price } from "@/lib/format";
import { displayName, otherCollateral, type Plan, type Summary } from "@/lib/strategy";

interface Risk {
  tone: BadgeTone;
  level: string;
  title: string;
  body: string;
}

function risksFor(plan: Plan, c: number, b: number, s: Summary): Risk[] {
  const x = displayName(plan.asset.symbol);
  const coll = plan.side === "long" ? displayName(plan.collateral.symbol) : "Stables";
  const bonus = pctTidy(plan.collateral.liquidationBonus);
  const liq =
    s.liquidationMove !== null && s.liquidationPriceUsd !== null && b > 0
      ? `With your numbers, that happens if ${x} ${s.liquidationMove < 0 ? "falls" : "rises"} about ${Math.round(Math.abs(s.liquidationMove) * 100)}%, to ${price(s.liquidationPriceUsd)}.`
      : "";
  const out: Risk[] = [
    {
      tone: "high",
      level: "High",
      title: "Liquidation",
      body: `If ${x} ${plan.side === "long" ? "falls" : "rises"} far enough, your health factor drops below 1. Anyone can then repay part of your loan and take that much of your ${coll}, plus a ${bonus} bonus. You don't lose everything, but you lose that bonus each time and your position shrinks. ${liq}`.trim(),
    },
  ];
  if (plan.side === "long") {
    out.push({
      tone: "high",
      level: "High",
      title: "Leverage: bigger losses on the way down",
      body: `This is a leveraged position. With ${money(c + b)} of ${x} on ${money(c)} of your own, every move in ${x} hits you about ${s.exposure.toFixed(1)}× as hard. A 20% fall costs about ${money((c + b) * 0.2)}, not ${money(c * 0.2)}.`,
    });
  } else {
    out.push({
      tone: "high",
      level: "High",
      title: "No ceiling on losses",
      body: `A price can only fall to zero, but it can rise without limit. If ${x} doubles, buying it back costs twice what you sold it for. Gains on a short are capped at the ${money(b)} you sold, losses aren't.`,
    });
  }
  if (plan.side === "short") {
    const [other] = otherCollateral(plan.asset.symbol);
    out.push({
      tone: "medium",
      level: "Medium",
      title: "Collateral that isn't a stablecoin",
      body: `If you back the short with a token like ${other} instead of Stables, two prices can hurt you. Your health factor drops if ${x} rises or if ${other} falls, and both at once can liquidate you much sooner. Your dollar result also moves with ${other}. The numbers on this page assume Stables.`,
    });
  }
  out.push(
    {
      tone: "medium",
      level: "Medium",
      title: "Interest adds up, and rates change",
      body: `You pay interest for as long as the loan is open, at a rate that moves with demand. A busy pool can push it up sharply.${
        plan.side === "short" ? ` On a short it builds up in ${x}, so you owe more ${x} over time.` : ""
      } The longer you wait to be proven right, the more it costs.`,
    },
    {
      tone: "medium",
      level: "Medium",
      title: "Timing",
      body: `Being right eventually isn't enough. If ${x} moves against you first and you're liquidated, you won't be in the position when it turns.`,
    },
    {
      tone: "low",
      level: "Low",
      title: "Swap costs",
      body: "Every swap has a fee and some price impact, more for larger amounts or thinly traded tokens. Opening and closing means paying them twice.",
    },
    {
      tone: "low",
      level: "Low",
      title: "Smart contracts, oracles and stablecoins",
      body: "Neverland, the DEX and the price feeds are software and can fail. Stablecoins can briefly lose their $1 peg, which changes the value of your collateral or loan.",
    },
  );
  return out;
}

export function Risks({ plan, c, b, summary }: { plan: Plan; c: number; b: number; summary: Summary }) {
  return (
    <section aria-labelledby="risks-title" className="panel p-5 sm:p-6">
      <div className="label">The risks</div>
      <h2 id="risks-title" className="mt-2 text-lg font-semibold tracking-[0.02em]">
        What can go wrong with a {plan.side}
      </h2>
      <div className="mt-4">
        <BennySays side={plan.side}>Every stick has two ends. Here&apos;s the other one, so nothing catches you off guard.</BennySays>
      </div>
      <ul className="mt-4 grid gap-3 sm:grid-cols-2">
        {risksFor(plan, c, b, summary).map((r) => (
          <li key={r.title} className="rounded-panel bg-white/[0.03] p-4 ring-1 ring-white/10">
            <div className="flex items-center justify-between gap-2">
              <span className="font-semibold">{r.title}</span>
              <Badge tone={r.tone}>{r.level}</Badge>
            </div>
            <p className="mt-1.5 text-[14px] leading-relaxed text-ink-secondary">{r.body}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}

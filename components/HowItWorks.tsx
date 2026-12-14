import { BennySays } from "@/components/Benny";
import { TokenIcon } from "@/components/TokenIcon";
import { StableIcons } from "@/components/StableIcons";
import { BarModels } from "@/components/BarModels";
import { displayName, otherCollateral, type Plan, sameFamilyExample } from "@/lib/strategy";

const WELL = "rounded-panel bg-white/[0.03] ring-1 ring-white/10";

/** Stands for any stablecoin in the pictures. */
const STABLES = "STABLES";

function Mark({ token, size }: { token: string; size: number }) {
  return token === STABLES ? <StableIcons size={size} /> : <TokenIcon symbol={token} size={size} />;
}

interface Node {
  where: string;
  title: string;
  token: string;
  detail: string;
}

function nodesFor(plan: Plan): Node[] {
  const x = displayName(plan.asset.symbol);
  if (plan.side === "long") {
    return [
      { where: "Your wallet", title: `Start with ${x}`, token: plan.asset.symbol, detail: "The token you think will rise" },
      { where: "Neverland", title: `Supply your ${x}`, token: plan.asset.symbol, detail: "It becomes your collateral" },
      { where: "Neverland", title: "Borrow Stables", token: STABLES, detail: "USDC, USDT0 or AUSD, against your collateral" },
      { where: "Any DEX", title: `Buy more ${x}`, token: plan.asset.symbol, detail: `Swap the Stables for ${x}` },
      { where: "Neverland", title: "Supply that too", token: plan.asset.symbol, detail: "More collateral, a safer loan" },
    ];
  }
  return [
    { where: "Your wallet", title: "Start with Stables", token: STABLES, detail: "USDC, USDT0, AUSD or similar" },
    { where: "Neverland", title: "Supply your Stables", token: STABLES, detail: "They become your collateral" },
    { where: "Neverland", title: `Borrow ${x}`, token: plan.asset.symbol, detail: "The token you think will fall" },
    { where: "Any DEX", title: `Sell the ${x}`, token: STABLES, detail: `Swap it for Stables at today's price` },
    { where: "Neverland", title: "Supply that too", token: STABLES, detail: "More collateral, a safer loan" },
  ];
}

/** The whole idea in one picture: what you end up owning and what you end up owing. */
function Idea({ plan }: { plan: Plan }) {
  const x = displayName(plan.asset.symbol);
  const long = plan.side === "long";
  const own = long
    ? { token: plan.asset.symbol, name: x, note: `Goes up and down with ${x}` }
    : { token: STABLES, name: "Stables", note: "Stay at about $1 each" };
  const owe = long
    ? { token: STABLES, name: "Stables", note: "Stays the same in dollars" }
    : { token: plan.asset.symbol, name: x, note: `Goes up and down with ${x}` };
  const Box = ({ label, t, tone }: { label: string; t: typeof own; tone: string }) => (
    <div className={`${WELL} flex-1 p-4`}>
      <div className={`label ${tone}`}>{label}</div>
      <div className="mt-2 flex items-center gap-3">
        <Mark token={t.token} size={40} />
        <div>
          <div className="text-xl font-semibold">{t.name}</div>
          <div className="text-[13px] text-ink-secondary">{t.note}</div>
        </div>
      </div>
    </div>
  );
  return (
    <div>
      <div className="flex flex-col gap-3 sm:flex-row">
        <Box label="You own" t={own} tone="!text-low" />
        <Box label="You owe" t={owe} tone="!text-medium" />
      </div>
      <p className="mt-4 text-[15px] leading-relaxed text-ink-secondary">
        {long ? (
          <>
            Going <strong className="text-ink">long</strong> means holding more {x} than you paid for. You borrow dollars and use them to
            buy extra {x}. Your debt is a fixed number of dollars, so if {x} rises, everything above that debt is yours. That&apos;s why
            it&apos;s called long: you hold the token and wait for it to grow. Because some of your {x} is bought with borrowed money,
            it&apos;s a <strong className="text-ink">leveraged</strong> position: {x} moving up or down hits you harder than if you only
            held your own {x}.
          </>
        ) : (
          <>
            Going <strong className="text-ink">short</strong> means selling {x} you don&apos;t own yet. You borrow {x}, sell it for dollars
            today, and later buy the same amount back to repay the loan. If {x} is cheaper by then, the difference is yours. You profit from
            a fall.
          </>
        )}
      </p>
    </div>
  );
}

function Arrow() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="size-5 shrink-0 rotate-90 text-violet-strong md:rotate-0"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d="M5 12h14m-6-6 6 6-6 6" />
    </svg>
  );
}

function Flow({ plan }: { plan: Plan }) {
  const nodes = nodesFor(plan);
  return (
    <ol className="flex flex-col items-stretch gap-2 md:flex-row" aria-label="How the position is built">
      {nodes.map((n, i) => (
        <li key={i} className="contents">
          {i > 0 && (
            <span className="flex items-center justify-center">
              <Arrow />
            </span>
          )}
          <div className={`${WELL} flex flex-1 items-center gap-3 p-3 md:flex-col md:justify-start md:p-3.5 md:text-center`}>
            <Mark token={n.token} size={32} />
            <div className="min-w-0">
              <div
                className={`text-[11px] uppercase tracking-label ${n.where === "Neverland" ? "text-lavender" : n.where === "Any DEX" ? "text-reward" : "text-ink-muted"}`}
              >
                {n.where}
              </div>
              <div className="mt-0.5 font-semibold">{n.title}</div>
              <div className="text-[13px] text-ink-secondary">{n.detail}</div>
            </div>
          </div>
        </li>
      ))}
    </ol>
  );
}

/** Stables are the simple choice for a short, not the only one. */
function CollateralNote({ plan }: { plan: Plan }) {
  const x = displayName(plan.asset.symbol);
  const [a, b] = otherCollateral(plan.asset.symbol);
  const twin = sameFamilyExample(plan.asset.symbol);
  return (
    <div className="mt-4 rounded-panel bg-violet/10 p-4 text-[14px] leading-relaxed text-ink-secondary ring-1 ring-violet/25">
      <strong className="text-lavender">Stables aren&apos;t the only option.</strong> Any token Neverland accepts as collateral, such as {a}{" "}
      or {b}, can back the loan. But then you&apos;re also betting on that token: you&apos;re short {x} and still holding {a}, so the trade
      becomes &quot;{x} does worse than {a}&quot;. Stables keep it a pure bet that {x} falls.
      {twin && (
        <>
          {" "}
          Avoid collateral that moves with {x}, such as {twin}: the two mostly cancel out and you&apos;re left paying interest.
        </>
      )}
    </div>
  );
}

export function HowItWorks({ plan, c, b, liquidationMove }: { plan: Plan; c: number; b: number; liquidationMove: number | null }) {
  const x = displayName(plan.asset.symbol);
  return (
    <section aria-labelledby="how-title" className="panel p-5 sm:p-6">
      <div className="label">How it works</div>
      <h2 id="how-title" className="mt-2 text-lg font-semibold tracking-[0.02em]">
        The idea behind a {plan.side}
      </h2>
      <div className="mt-4">
        <BennySays side={plan.side}>
          {plan.side === "long"
            ? "Going long is just owning more of something you think will grow. Here's the trick."
            : "Going short sounds fancy, but it's just selling now and buying back later. Here's the trick."}
        </BennySays>
      </div>
      <div className="mt-4">
        <Idea plan={plan} />
      </div>

      <h3 className="mt-7 font-semibold">Building it on Neverland</h3>
      <div className="mt-4">
        <Flow plan={plan} />
      </div>
      {plan.side === "short" && <CollateralNote plan={plan} />}

      <h3 className="mt-7 font-semibold">See where the profit comes from</h3>
      <p className="mt-1 text-[14px] text-ink-secondary">
        Drag the price of {x} and watch the bar. Its proportions follow the numbers in the calculator below.
      </p>
      <div className="mt-4">
        <BarModels plan={plan} c={c} b={b} liquidationMove={liquidationMove} />
      </div>
    </section>
  );
}

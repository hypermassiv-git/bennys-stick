import { BennySays } from "@/components/Benny";
import type { ReactNode } from "react";
import { Badge, type BadgeTone } from "@/components/Badge";
import { NEVERLAND_APP } from "@/config/links";
import { displayName, otherCollateral, type Plan, sameFamilyExample } from "@/lib/strategy";

type Where = "wallet" | "neverland" | "dex";

const WHERE: Record<Where, { text: string; tone: BadgeTone }> = {
  wallet: { text: "In your wallet", tone: "neutral" },
  neverland: { text: "On Neverland", tone: "violet" },
  dex: { text: "On any Monad DEX", tone: "low" },
};

interface Step {
  where: Where;
  title: string;
  /** Shown under the step, for a side note that needs more room. */
  extra?: ReactNode;
  body: ReactNode;
  optional?: boolean;
}

const Link = ({ children }: { children: ReactNode }) => (
  <a href={NEVERLAND_APP} target="_blank" rel="noopener noreferrer" className="text-lavender underline decoration-white/30 underline-offset-4 hover:decoration-white/70">
    {children} ↗
  </a>
);

/** Stables are the simple choice for a short, not the only one. */
function CollateralNote({ plan }: { plan: Plan }) {
  const x = displayName(plan.asset.symbol);
  const [a, b] = otherCollateral(plan.asset.symbol);
  const twin = sameFamilyExample(plan.asset.symbol);
  return (
    <div className="mt-3 rounded-panel bg-violet/10 p-4 text-[14px] leading-relaxed text-ink-secondary ring-1 ring-violet/25">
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

function openSteps(plan: Plan): Step[] {
  const x = displayName(plan.asset.symbol);
  const xs = plan.asset.symbol;
  const s = "Stables";
  const wrapped = xs !== x ? ` On Neverland it's listed as ${xs}.` : "";
  const hf = (
    <>
      Neverland shows your <strong className="text-ink">health factor</strong> before you confirm. Below 1 means liquidation, so
      the further above 1 you stay, the more room the price has to move against you.
    </>
  );
  if (plan.side === "long") {
    return [
      { where: "wallet", title: `Get some ${x}`, body: <>This is what you&apos;re betting on. If you only hold dollars, swap some for {x} on any Monad DEX first.{wrapped}</> },
      {
        where: "neverland",
        title: `Supply your ${x}`,
        body: (
          <>
            Open <Link>app.neverland.money</Link>, connect your wallet, find {xs} under Supply and supply it. Check that it&apos;s
            switched on as collateral.
          </>
        ),
      },
      { where: "neverland", title: `Borrow ${s}`, body: <>Under Borrow, pick a stablecoin such as USDC, USDT0 or AUSD and enter an amount. {hf}</> },
      { where: "dex", title: `Swap the ${s} for ${x}`, body: <>Swap the borrowed stablecoin for {x}. Check the price impact and slippage before you confirm.</> },
      {
        where: "neverland",
        title: `Supply the new ${x} too`,
        optional: true,
        body: <>Supplying the extra {x} adds to your collateral and pushes your health factor back up. Left in your wallet, it doesn&apos;t protect the loan.</>,
      },
    ];
  }
  return [
    {
      where: "wallet",
      title: `Get some ${s}`,
      body: <>The short is backed by dollars. USDC, USDT0, AUSD or any other stablecoin Neverland accepts works the same way: use whichever you already hold.</>,
      extra: <CollateralNote plan={plan} />,
    },
    {
      where: "neverland",
      title: `Supply your ${s}`,
      body: (
        <>
          Open <Link>app.neverland.money</Link>, connect your wallet, find your stablecoin under Supply and supply it. Check that it&apos;s
          switched on as collateral.
        </>
      ),
    },
    { where: "neverland", title: `Borrow ${x}`, body: <>Under Borrow, pick {xs} and enter an amount. {hf}</> },
    { where: "dex", title: `Sell the ${x} for ${s}`, body: <>Swap the borrowed {x} for a stablecoin straight away: that locks in today&apos;s price. Check the price impact and slippage first.</> },
    {
      where: "neverland",
      title: `Supply the ${s} too`,
      optional: true,
      body: <>Supplying it adds to your collateral, so {x} has to rise further before you can be liquidated.</>,
    },
  ];
}

function closeSteps(plan: Plan): Step[] {
  const x = displayName(plan.asset.symbol);
  const s = "Stables";
  if (plan.side === "long") {
    return [
      { where: "neverland", title: `Withdraw some ${x}`, body: <>Take out enough {x} to cover the loan plus interest. Your health factor must stay above 1, so you may need to do this in rounds.</> },
      { where: "dex", title: `Swap it for ${s}`, body: <>Enough to repay what you owe, interest included.</> },
      { where: "neverland", title: `Repay the ${s} and withdraw the rest`, body: <>Once the loan is repaid, everything left is yours to withdraw. If {x} rose by more than the interest cost, you end up with more than you started with.</> },
    ];
  }
  return [
    { where: "dex", title: `Buy back the ${x}`, body: <>Buy the {x} you owe, plus the interest, which also builds up in {x}. Withdraw some of your Stables first if you need it.</> },
    { where: "neverland", title: `Repay the ${x}`, body: <>Repay the full {x} loan.</> },
    { where: "neverland", title: `Withdraw your ${s}`, body: <>Everything supplied is now free to withdraw. If {x} fell by more than the interest cost, you end up with more Stables than you started with.</> },
  ];
}

function StepList({ steps, start = 1 }: { steps: Step[]; start?: number }) {
  return (
    <ol className="space-y-3">
      {steps.map((st, i) => (
        <li key={i} className="flex gap-3.5 rounded-panel bg-white/[0.03] p-4 ring-1 ring-white/10">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-violet/20 text-sm font-semibold text-lavender ring-1 ring-violet/40">
            {start + i}
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-semibold">{st.title}</span>
              <Badge tone={WHERE[st.where].tone}>{WHERE[st.where].text}</Badge>
              {st.optional && <Badge>Recommended</Badge>}
            </div>
            <p className="mt-1.5 text-[14px] leading-relaxed text-ink-secondary">{st.body}</p>
            {st.extra}
          </div>
        </li>
      ))}
    </ol>
  );
}

export function Steps({ plan }: { plan: Plan }) {
  const open = openSteps(plan);
  return (
    <section aria-labelledby="steps-title" className="panel p-5 sm:p-6">
      <div className="label">Step by step</div>
      <h2 id="steps-title" className="mt-2 text-lg font-semibold tracking-[0.02em]">
        Opening your {plan.side}
      </h2>
      <div className="mt-4">
        <BennySays side={plan.side}>Here&apos;s exactly what to do, in order. Take it one step at a time.</BennySays>
      </div>
      <div className="mt-4">
        <StepList steps={open} />
      </div>
      <p className="mt-4 text-[14px] leading-relaxed text-ink-secondary">
        <strong className="text-ink">While it&apos;s open:</strong> check your health factor now and then, especially when{" "}
        {displayName(plan.asset.symbol)} moves fast. Adding collateral or repaying part of the loan pushes it back up.
      </p>
      <h3 className="mt-6 font-semibold">Closing it</h3>
      <div className="mt-3">
        <StepList steps={closeSteps(plan)} />
      </div>
    </section>
  );
}

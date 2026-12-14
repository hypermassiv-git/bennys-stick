import { BennySays } from "@/components/Benny";
import { TokenIcon } from "@/components/TokenIcon";
import { StableIcons } from "@/components/StableIcons";
import { BarModels } from "@/components/BarModels";
import { displayName, type Plan } from "@/lib/strategy";

const WELL = "rounded-panel bg-white/[0.03] ring-1 ring-white/10";

/** Stands for any stablecoin in the pictures. */
const STABLES = "STABLES";

function Mark({ token, size }: { token: string; size: number }) {
  return token === STABLES ? <StableIcons size={size} /> : <TokenIcon symbol={token} size={size} />;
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

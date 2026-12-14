import { Disclaimer } from "@/components/Disclaimer";
import { Guide } from "@/components/Guide";
import { Sticks } from "@/components/Sticks";

export default function Home() {
  return (
    <div className="relative isolate overflow-x-clip">
      <Sticks />
      <main className="mx-auto max-w-4xl px-4 sm:px-6">
        <Guide />
      </main>
      <Disclaimer />
    </div>
  );
}

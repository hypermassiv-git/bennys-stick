/**
 * Benny's Stick's motif: small candlesticks drifting behind every screen, some rising and some
 * falling, like long and short. Purely decorative: no pointer events, hidden from screen readers,
 * and still (not removed) when someone prefers reduced motion. Fixed numbers, not random, so the
 * server and browser render the same thing.
 */
const STICKS: { left: number; rest: number; w: number; h: number; dur: number; delay: number; up: boolean }[] = [
  { left: 5, rest: 18, w: 8, h: 26, dur: 24, delay: 0, up: true },
  { left: 11, rest: 64, w: 6, h: 18, dur: 19, delay: 7, up: false },
  { left: 18, rest: 40, w: 10, h: 34, dur: 28, delay: 12, up: true },
  { left: 26, rest: 82, w: 6, h: 20, dur: 21, delay: 3, up: false },
  { left: 33, rest: 10, w: 7, h: 24, dur: 26, delay: 15, up: true },
  { left: 41, rest: 55, w: 9, h: 30, dur: 30, delay: 9, up: false },
  { left: 49, rest: 90, w: 6, h: 16, dur: 18, delay: 1, up: true },
  { left: 57, rest: 30, w: 8, h: 28, dur: 25, delay: 17, up: false },
  { left: 64, rest: 72, w: 10, h: 36, dur: 29, delay: 5, up: true },
  { left: 71, rest: 14, w: 6, h: 18, dur: 20, delay: 13, up: false },
  { left: 78, rest: 48, w: 8, h: 26, dur: 23, delay: 8, up: true },
  { left: 85, rest: 86, w: 7, h: 22, dur: 27, delay: 19, up: false },
  { left: 91, rest: 26, w: 9, h: 32, dur: 26, delay: 4, up: true },
  { left: 96, rest: 60, w: 6, h: 18, dur: 22, delay: 11, up: false },
];

export function Sticks() {
  return (
    <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden" aria-hidden>
      {/* The same soft glow behind the title as the rest of Hyper's family. */}
      <div className="absolute left-1/2 top-24 h-72 w-[42rem] max-w-[120vw] -translate-x-1/2">
        <div className="glow-pulse h-full w-full rounded-full bg-violet/25 blur-3xl" />
      </div>
      {STICKS.map((s, i) => (
        <span
          key={i}
          className={`stick ${s.up ? "stick-up" : "stick-down"}`}
          style={
            {
              left: `${s.left}%`,
              "--rest": s.rest,
              "--w": `${s.w}px`,
              "--h": `${s.h}px`,
              "--dur": `${s.dur}s`,
              "--delay": `-${s.delay}s`,
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  );
}

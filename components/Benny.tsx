import type { ReactNode } from "react";
import type { Side } from "@/lib/strategy";

/**
 * Benny, the Lost Boy with the stick (character art from the veDUST Field Guide). As drawn, his
 * stick points down to the right: a short. Mirrored, it points up: a long. `side` picks which.
 */
export function BennyPortrait({ side, size, face = false, className = "" }: { side?: Side; size: number; face?: boolean; className?: string }) {
  const flip = side === "long";
  return (
    <span
      className={`relative inline-block shrink-0 overflow-hidden rounded-full bg-surface-top ring-2 ring-lavender/40 ${className}`}
      style={{ width: size, height: size }}
    >
      {/* Mirroring and the face close-up are separate layers, so the close-up stays on his face either way. */}
      <span className="block h-full w-full transition-transform duration-300" style={{ transform: flip ? "scaleX(-1)" : undefined }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/benny.avif"
          alt={face ? "" : `Benny holding his stick${side ? (flip ? ", pointing up" : ", pointing down") : ""}`}
          width={size}
          height={size}
          className="h-full w-full object-cover"
          style={face ? { transform: "scale(1.8)", transformOrigin: "55% 40%" } : { transform: "scale(1.15)", transformOrigin: "50% 60%" }}
        />
      </span>
    </span>
  );
}

/** Benny's voice: his face and a short line in a speech bubble, at the top of a section. */
export function BennySays({ side, children }: { side?: Side; children: ReactNode }) {
  return (
    <div className="flex items-start gap-3">
      <BennyPortrait side={side} size={44} face />
      <div className="relative mt-1 rounded-2xl rounded-tl-sm bg-white/[0.06] px-3.5 py-2 text-[14px] leading-relaxed text-ink ring-1 ring-white/10">
        {children}
      </div>
    </div>
  );
}

/** Benny in full, stick and all, pointing the way of the chosen position. */
export function BennyCard({ side, className = "" }: { side: Side; className?: string }) {
  const long = side === "long";
  return (
    <figure className={`flex flex-col items-center ${className}`}>
      <span className="relative block size-36 overflow-hidden rounded-panel ring-1 ring-white/15 sm:size-40">
        <span className="block h-full w-full transition-transform duration-500" style={{ transform: long ? "scaleX(-1)" : undefined }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/benny.avif" alt={`Benny holding his stick pointing ${long ? "up" : "down"}`} width={160} height={160} className="h-full w-full object-cover" />
        </span>
      </span>
      <figcaption key={side} className={`pop mt-2 text-[13px] font-semibold ${long ? "text-low" : "text-high"}`}>
        Stick {long ? "up: long" : "down: short"}
      </figcaption>
    </figure>
  );
}

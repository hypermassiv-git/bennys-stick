import { shareImage } from "@/lib/brand";

export const alt = "Benny's Stick: Long or short on Neverland, explained";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function Image() {
  return shareImage({ motif: "sticks", name: "Benny's Stick", tagline: "Long or short on Neverland, explained", domain: "bennys-stick.vercel.app" });
}

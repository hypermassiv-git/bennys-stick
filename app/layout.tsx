import type { Metadata, Viewport } from "next";
import { Cinzel, Quicksand } from "next/font/google";
import "./globals.css";

const quicksand = Quicksand({ subsets: ["latin"], variable: "--font-quicksand" });
const cinzel = Cinzel({ subsets: ["latin"], weight: ["400", "700"], variable: "--font-cinzel" });

const TITLE = "Benny's Stick: Long or short on Neverland, explained";
const DESCRIPTION = "Think a token will go up or down? See how to take a long or short position on Neverland, step by step, and what the loan costs. Read-only, no wallet connection.";

// Tints the browser bar on phones to match the night-purple backdrop.
export const viewport: Viewport = { themeColor: "#12002c" };

export const metadata: Metadata = {
  metadataBase: new URL("https://bennys-stick.vercel.app"),
  title: TITLE,
  description: DESCRIPTION,
  // Used for link previews in X, Telegram, Discord, iMessage and Slack.
  openGraph: {
    type: "website",
    url: "/",
    siteName: "Benny's Stick",
    title: TITLE,
    description: DESCRIPTION,
  },
  twitter: {
    card: "summary_large_image",
    title: TITLE,
    description: DESCRIPTION,
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${quicksand.variable} ${cinzel.variable}`}>
      {/* Browser extensions (e.g. ColorZilla) add attributes to <body> before React loads. */}
      <body className="font-sans antialiased" suppressHydrationWarning>
        {children}
      </body>
    </html>
  );
}

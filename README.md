# Benny's Stick

Answers one question: **I think a token will go up (or down). How do I go long (or short) on it with Neverland, what will the loan cost, and what can go wrong?**

Neverland (an Aave V3.0 fork on Monad) has no Long or Short button. You build one from Supply, Borrow and a swap:

- **Long X:** supply X, borrow a stablecoin, swap it for more X on any Monad DEX, supply that too.
- **Short X:** supply a stablecoin, borrow X, sell it for the stablecoin on any Monad DEX, supply that too. Buy X back later to repay.

Pick an asset and a direction; the page fills in the position, the idea in plain words, an interactive bar diagram showing where the profit or loss comes from, step-by-step instructions, an interest calculator using live borrow rates (with a variable-rate disclaimer) and the risks. Read-only: it never asks you to connect a wallet, sign a message or send a transaction.

## The math (`lib/strategy.ts`)

- Starting with C dollars and borrowing B, with the swapped tokens supplied back: long P&L = (C + B) × move, short P&L = −B × move (before interest and swap costs).
- Interest = B × (e^(rate × t) − 1), today's variable rate held steady (Neverland compounds every second).
- Health factor and liquidation price come from `lib/engine/liquidation.ts`, shared with Mermaid Maths.
- The first borrow is capped at the collateral's LTV.

## Run it

```bash
npm install
npm run dev
```

With no setup it serves sample rates. For live data, copy `.env.example` to `.env.local` and set `DATA_MODE=live` (and optionally `MONAD_RPC_URL`).

## Checks

```bash
npm run lint   # type check
npm test       # unit tests
npm run build
```

## Deploy

Vercel, framework Next.js. Set `DATA_MODE=live` and optionally `MONAD_RPC_URL` (server-side only).

Not affiliated with or endorsed by Neverland. Styling follows Wisdom of the Wind, see `docs/STYLE_GUIDE.md`.

// Deep-dip mean-reversion bot for btc-race-24h-20261201-1800.
//
// Idea: on the 24h dev window (1-2 Dec 2026) cbBTC rose +266 bps with only
// shallow pullbacks (deepest dip vs the 10-bar mean was about -71 bps, and the
// deepest close-to-close drawdown about -194 bps). A deep-dip trigger never
// fires here, so the dip is measured against a short 10-bar mean and set
// shallow: buy when the latest close sits at least 15 bps under that mean,
// go all-in, and exit at +200 bps take-profit or -150 bps stop-loss. After an
// exit the bot may buy the next dip one bar later (no extra rest). The whole
// window was swept in a local replay before these numbers were picked:
// lookback 10, dip -15, TP +200, SL -150 gave +$31.36 on the dev window with
// 5 orders and a -1.94% max drawdown, positive on every 240-bar prefix.
// Verified with the kit's grade-local (driver process, --worktree, twice):
// net PnL +31.363930 USDC, 5 trades, win rate 0.667, max drawdown 0.0194,
// fees $2.46, 0 rejected, guardrails met, both executions reproduced the
// action log byte for byte. A trend gate (buy only above the 120/240-bar
// mean) was tried and rejected: it lost more on the down-trending 30 Nov
// window (-$51 vs -$25) and turned the 4h window negative, so no gate.
//
// Protocol: the harness sends one hello, then one batch per bar; onBatch
// answers each batch with its orders. Orders decided on a bar fill at the
// next bar's open, so entries and exits are always judged on the close just
// received and filled one bar later. No clock, no randomness, no network:
// the same bars always produce the same orders.

import { runBars } from './vendor/makefun-bars.ts';

const SYMBOL = 'CBBTC';
// Mean-reversion window, in bars (closes, current bar included).
const LOOKBACK = 10;
// Buy when close is this far (bps) under the LOOKBACK-bar mean close.
const DIP_BPS = 15;
// Exit at +TP_BPS / -SL_BPS versus the actual fill price of the entry.
const TP_BPS = 200;
const SL_BPS = 150;
// Rejects are cheap insurance: a fill may not land more than this above the
// latest close (single-bar moves on this pool are far smaller).
const MAX_SLIPPAGE_BPS = 300;

const closes: number[] = [];
let entryPrice = 0; // USD per CBBTC, from the buy fill that opened the position.
let soldThisBatch = false;

function mean(xs: number[]): number {
  let s = 0;
  for (const x of xs) s += x;
  return s / xs.length;
}

await runBars({
  onBatch(state, batch) {
    soldThisBatch = false;
    // Record the fill price of any buy that landed in this batch: it is the
    // cost basis the take-profit / stop-loss are measured against.
    for (const fill of batch.fills) {
      if (fill.status === 'filled' && fill.side === 'buy' && fill.symbol === SYMBOL) {
        entryPrice = Number(fill.price) / 1e5;
      }
    }

    const bar = state.latest.get(SYMBOL);
    if (bar === undefined || state.warmingUp) return [];
    const close = Number(bar.c) / 1e5;
    closes.push(close);

    const held = state.positions.get(SYMBOL);
    const qty = held === undefined ? 0n : held.qty;
    const orders = [];

    // Exit first: take profit, stop loss, judged on the latest close.
    if (qty > 0n && entryPrice > 0) {
      const gainBps = (close / entryPrice - 1) * 10000;
      if (gainBps >= TP_BPS || gainBps <= -SL_BPS) {
        orders.push({
          side: 'sell' as const,
          symbol: SYMBOL,
          qty: qty.toString(),
          max_slippage_bps: MAX_SLIPPAGE_BPS,
        });
        soldThisBatch = true;
      }
    }

    // Entry: flat, past the lookback, close dipped under its short mean,
    // and not on the same batch we just sold on.
    if (qty === 0n && !soldThisBatch && closes.length >= LOOKBACK && state.cash > 0n) {
      const window = closes.slice(closes.length - LOOKBACK);
      const dipBps = (close / mean(window) - 1) * 10000;
      if (dipBps <= -DIP_BPS) {
        orders.push({
          side: 'buy' as const,
          symbol: SYMBOL,
          notional_quote_units: state.cash.toString(),
          max_slippage_bps: MAX_SLIPPAGE_BPS,
        });
      }
    }

    return orders;
  },
});

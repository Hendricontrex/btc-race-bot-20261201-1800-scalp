// Dip Scalper — Trail 2.0 / Target 1.2
//
// Trades Coinbase Wrapped BTC (CBBTC) on 1-minute bars, $1,000 paper, long
// only, one position at a time. The idea is small and mechanical: after a
// short pullback from the recent high, buy the first two-bar uptick, then
// ride the bounce with a trailing stop and a fixed target. Every exit is a
// trend-mode exit — there is no "recover back to the high" exit.
//
// Entry (all four must hold on the same bar):
//   - no open position
//   - close <= HIGH * (1 - 0.5%), HIGH = highest close of the last 60 bars
//     (current bar included)
//   - uptick2: close > previous close > close two bars back
//   - at least 30 bars since the last sell
//   - never while warming up
//
// Exit (sell everything when any one fires, checked on every bar held):
//   - trailing stop: close <= peak-since-entry * (1 - 2.0%)
//   - target:       close >= entry * (1 + 1.2%)
//   - hard stop:    close <= entry * (1 - 1.5%)
//
// All prices are bigints in 1e-5 USD (the bar unit). No clock, no random,
// no network, no environment reads: two runs on the same bars decide the
// same orders.

import { runBars } from './vendor/makefun-bars.ts';
import type { BarsState, Batch, OrderInput } from './vendor/makefun-bars.ts';

const SYMBOL = 'CBBTC';
const MAX_SLIPPAGE_BPS = 100;

// Lookback for the reference high, in bars (current bar included).
const LOOKBACK = 60;
// Dip depth that arms an entry, in basis points below the high.
const DIP_BPS = 50n;
// Bars that must pass after a sell before the next buy.
const COOLDOWN_BARS = 30;
// Exit thresholds, in basis points.
const TRAIL_BPS = 200n;
const TARGET_BPS = 120n;
const STOP_BPS = 150n;
const BPS = 10_000n;

// Recent closes, oldest first; only the last LOOKBACK + 2 are ever needed
// (60 for the high, plus two more for the uptick confirmation).
const closes: bigint[] = [];

// Price the current position was entered at (the close of the bar the buy
// was decided on), and the highest close seen since that entry. Both are
// 0n while flat.
let entryPrice = 0n;
let peakSinceEntry = 0n;
// Seq of the bar the last sell was decided on; -1_000_000 so the first buy
// is never blocked by the cooldown.
let lastSellSeq = -1_000_000;

function pctBelow(price: bigint, bps: bigint): bigint {
  return (price * (BPS - bps)) / BPS;
}

function pctAbove(price: bigint, bps: bigint): bigint {
  return (price * (BPS + bps)) / BPS;
}

await runBars({
  onBatch(state: BarsState, batch: Batch): OrderInput[] {
    // No fresh bar for our symbol this minute: nothing to decide.
    if (!batch.bars.some((b) => b.symbol === SYMBOL)) return [];
    const close = state.close(SYMBOL);
    if (close === null) return [];

    closes.push(close);
    if (closes.length > LOOKBACK + 2) closes.shift();

    const held = state.positions.get(SYMBOL)?.qty ?? 0n;
    const inPosition = held > 0n;

    if (inPosition) {
      // Track the peak from the entry bar onward; the entry close itself is
      // the first candidate, so a buy bar can never trigger its own exit.
      if (entryPrice === 0n) {
        entryPrice = close;
        peakSinceEntry = close;
      } else if (close > peakSinceEntry) {
        peakSinceEntry = close;
      }
      const trailLine = pctBelow(peakSinceEntry, TRAIL_BPS);
      const targetLine = pctAbove(entryPrice, TARGET_BPS);
      const stopLine = pctBelow(entryPrice, STOP_BPS);
      if (close <= trailLine || close >= targetLine || close <= stopLine) {
        entryPrice = 0n;
        peakSinceEntry = 0n;
        lastSellSeq = state.seq;
        return [{ side: 'sell', symbol: SYMBOL, qty: held, max_slippage_bps: MAX_SLIPPAGE_BPS }];
      }
      return [];
    }

    // Flat: a stale entry record must never leak into the next trade.
    entryPrice = 0n;
    peakSinceEntry = 0n;
    if (state.warmingUp) return [];
    if (closes.length < LOOKBACK) return [];
    if (state.seq - lastSellSeq < COOLDOWN_BARS) return [];

    const window = closes.slice(-LOOKBACK);
    let high = window[0]!;
    for (const c of window) if (c > high) high = c;
    const dipLine = pctBelow(high, DIP_BPS);
    if (close > dipLine) return [];

    const n = closes.length;
    const prev = closes[n - 2]!;
    const prev2 = closes[n - 3]!;
    if (!(close > prev && prev > prev2)) return [];

    // Full cash, capped by the weight room so the order can never breach
    // the harness caps.
    const room = state.weightRoom(SYMBOL);
    const spend = state.cash < room ? state.cash : room;
    if (spend <= 0n) return [];
    entryPrice = close;
    peakSinceEntry = close;
    return [{ side: 'buy', symbol: SYMBOL, notional_quote_units: spend, max_slippage_bps: MAX_SLIPPAGE_BPS }];
  },
});

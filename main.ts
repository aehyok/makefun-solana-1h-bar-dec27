import { runBars, type Bar, type BuyInput, type SellInput } from './vendor/makefun-bars.ts';

interface WilderSeries {
  previousClose: number | null;
  changesSeen: number;
  avgGain: number;
  avgLoss: number;
}

const wilder = new Map<string, WilderSeries>();
const closeHistory = new Map<string, number[]>();
// Each book keeps its own membership and exit rule; only portfolio targets use their union.
const bookA = new Set<string>();
const bookB = new Set<string>();

function rsi(avgGain: number, avgLoss: number): number {
  return avgLoss === 0 ? 100 : 100 - 100 / (1 + avgGain / avgLoss);
}

function updateIndicators(bar: Bar): void {
  const symbol = bar.symbol;
  const close = Number(bar.c);
  let series = wilder.get(symbol);
  if (series === undefined) {
    series = { previousClose: null, changesSeen: 0, avgGain: 0, avgLoss: 0 };
    wilder.set(symbol, series);
  }

  if (series.previousClose !== null) {
    const change = close - series.previousClose;
    const gain = Math.max(change, 0);
    const loss = Math.max(-change, 0);
    series.changesSeen++;
    // Accumulate seven changes, then seed Wilder's averages with their arithmetic means.
    if (series.changesSeen <= 7) {
      series.avgGain += gain;
      series.avgLoss += loss;
      if (series.changesSeen === 7) {
        series.avgGain /= 7;
        series.avgLoss /= 7;
      }
    } else {
      series.avgGain = (series.avgGain * 6 + gain) / 7;
      series.avgLoss = (series.avgLoss * 6 + loss) / 7;
    }
    if (series.changesSeen >= 7) {
      const value = rsi(series.avgGain, series.avgLoss);
      // Book A enters only on a strictly lower close, not on an oversold rebound.
      if (value < 19 && close < series.previousClose) bookA.add(symbol);
      else if (value > 55) bookA.delete(symbol);
    }
  }
  series.previousClose = close;

  let history = closeHistory.get(symbol);
  if (history === undefined) {
    history = [];
    closeHistory.set(symbol, history);
  }
  history.push(close);
  if (history.length > 15) history.shift();
  if (history.length === 15) {
    let gain = 0;
    let loss = 0;
    for (let i = 1; i < history.length; i++) {
      const change = history[i] - history[i - 1];
      gain += Math.max(change, 0);
      loss += Math.max(-change, 0);
    }
    const value = rsi(gain / 14, loss / 14);
    if (value < 26) bookB.add(symbol);
    else if (value > 52) bookB.delete(symbol);
  }
}

await runBars({
  onBatch(state, batch) {
    for (const bar of batch.bars) updateIndicators(bar);
    if (state.warmingUp || state.equity <= 0n) return [];

    const active = new Set([...bookA, ...bookB]);
    const targetBps = active.size === 0 ? 0 : active.size === 1 ? 1500 : Math.min(2500, Math.floor(9900 / active.size));
    const tolerance = (state.equity * 3n) / 100n;
    const sells: SellInput[] = [];
    const buys: (BuyInput & { notional_quote_units: bigint })[] = [];

    for (const { symbol } of state.hello.symbols) {
      const qty = state.positions.get(symbol)?.qty ?? 0n;
      const value = state.value(symbol, qty);
      const target = active.has(symbol) ? (state.equity * BigInt(targetBps)) / 10000n : 0n;
      if (target === 0n && qty > 0n) {
        sells.push({ side: 'sell', symbol, qty, max_slippage_bps: 300 });
      } else if (value > target + tolerance) {
        sells.push({ side: 'sell', symbol, qty: (qty * (value - target)) / value, max_slippage_bps: 300 });
      } else if (target > value + tolerance) {
        const gap = target - value;
        const room = state.weightRoom(symbol);
        const amount = gap < room ? gap : room;
        if (amount >= 1_000_000n) {
          buys.push({ side: 'buy', symbol, notional_quote_units: amount, max_slippage_bps: 300 });
        }
      }
    }

    // Budget only 99.5% of current cash; pending sells cannot fund this reply's buys.
    const cashBudget = (state.cash * 995n) / 1000n;
    const totalBuys = buys.reduce((sum, order) => sum + order.notional_quote_units, 0n);
    if (totalBuys > cashBudget) {
      for (const order of buys) {
        order.notional_quote_units = (order.notional_quote_units * cashBudget) / totalBuys;
      }
    }
    return [...sells, ...buys.filter((order) => order.notional_quote_units >= 1_000_000n)];
  },
});

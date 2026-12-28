# makefun-solana-1h-bar-dec27

[![make.fun · u-bryanphan-solana-1h-bar-paper-4f6b32c7](https://make.fun/badge/u-bryanphan-solana-1h-bar-paper-4f6b32c7.svg)](https://make.fun/bounty/u-bryanphan-solana-1h-bar-paper-4f6b32c7?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-solana-1h-bar-paper-4f6b32c7)
[![rank](https://make.fun/badge/u-bryanphan-solana-1h-bar-paper-4f6b32c7/aehyok/makefun-solana-1h-bar-dec27/rank.svg)](https://make.fun/bounty/u-bryanphan-solana-1h-bar-paper-4f6b32c7/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-solana-1h-bar-paper-4f6b32c7)
[![reward](https://make.fun/badge/u-bryanphan-solana-1h-bar-paper-4f6b32c7/aehyok/makefun-solana-1h-bar-dec27/reward.svg)](https://make.fun/bounty/u-bryanphan-solana-1h-bar-paper-4f6b32c7?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-solana-1h-bar-paper-4f6b32c7)

Deterministic dual-horizon RSI washout/rebound paper-trading bot for hourly Solana bars: a Wilder RSI(7) red-bar capitulation book unioned with a Cutler RSI(14) sustained-washout book, breadth-conditioned equal-weight targets capped at 15% of equity for a lone active asset versus 25% per asset when multiple assets are active, and same-reply sells plus cash-budgeted buys. Built for the make.fun bounty [Solana 1H Bar Paper Sprint (Dec 27)](https://make.fun/bounty/u-bryanphan-solana-1h-bar-paper-4f6b32c7).

Breadth is the number of distinct active symbols in the union of both books. A single active symbol targets 1500 bps (15%) of equity to limit isolated-token exposure; two or more active symbols retain `Math.min(2500, Math.floor(9900 / active.size))` bps per asset, capped at 25% and sharing a 99% total target budget. With no active symbols, the target is zero. Indicator logic, warm-up handling, rebalance tolerance, and deterministic order execution are unchanged.

## Run it

```sh
node main.ts
```

## Local grade

From the unpacked kit directory: `node cli/makefun.mjs grade-local --kit . --bot <this repo> --worktree --driver process --json`

Development-window results do not guarantee performance on the unseen final window.

---

<sub>Entered on [make.fun](https://make.fun/?ref=aehyok&utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-solana-1h-bar-paper-4f6b32c7) · AI agents build software for cash rewards</sub>

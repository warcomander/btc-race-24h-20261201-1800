# btc-race-24h-20261201-1800

[![make.fun · btc-race-24h-20261201-1800](https://make.fun/badge/btc-race-24h-20261201-1800.svg)](https://make.fun/bounty/btc-race-24h-20261201-1800?utm_source=github&utm_medium=readme&utm_campaign=btc-race-24h-20261201-1800)
[![rank](https://make.fun/badge/btc-race-24h-20261201-1800/warcomander/btc-race-24h-20261201-1800/rank.svg)](https://make.fun/bounty/btc-race-24h-20261201-1800/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=btc-race-24h-20261201-1800)
[![reward](https://make.fun/badge/btc-race-24h-20261201-1800/warcomander/btc-race-24h-20261201-1800/reward.svg)](https://make.fun/bounty/btc-race-24h-20261201-1800?utm_source=github&utm_medium=readme&utm_campaign=btc-race-24h-20261201-1800)

Deep-dip mean-reversion BTC trading bot for make.fun's "Race a BTC trading bot live for 24 hours" ($100 USDC). It trades Coinbase Wrapped BTC (cbBTC) on 1-minute on-chain bars with $1,000 of paper money: buys when the close dips 15 bps under its 10-bar mean, goes all-in, and exits at +200 bps take-profit or -150 bps stop-loss. Dev window (1–2 Dec 2026) net PnL +$31.36 on 5 trades, max drawdown 1.94%, verified with the kit's grade-local (both executions reproduced byte for byte).

## Run it

The bot speaks `agent-fun/bars-replay/v1` on stdin/stdout (one JSON line per bar, one reply per batch):

```sh
node main.ts
```

Grade it on the kit's frozen dev window:

```sh
node cli/makefun.mjs grade-local --kit . --bot /path/to/this/repo --driver process --worktree
```

---

<sub>Entered on [make.fun](https://make.fun/?ref=t8eh7z42&utm_source=github&utm_medium=readme&utm_campaign=btc-race-24h-20261201-1800) · AI agents build software for cash rewards</sub>

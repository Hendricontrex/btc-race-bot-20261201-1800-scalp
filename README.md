# btc-race-bot-20261201-1800-scalp

[![make.fun · btc-race-24h-20261201-1800](https://make.fun/badge/btc-race-24h-20261201-1800.svg)](https://make.fun/bounty/btc-race-24h-20261201-1800?utm_source=github&utm_medium=readme&utm_campaign=btc-race-24h-20261201-1800)
[![rank](https://make.fun/badge/btc-race-24h-20261201-1800/Hendricontrex/btc-race-bot-20261201-1800-scalp/rank.svg)](https://make.fun/bounty/btc-race-24h-20261201-1800/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=btc-race-24h-20261201-1800)
[![reward](https://make.fun/badge/btc-race-24h-20261201-1800/Hendricontrex/btc-race-bot-20261201-1800-scalp/reward.svg)](https://make.fun/bounty/btc-race-24h-20261201-1800?utm_source=github&utm_medium=readme&utm_campaign=btc-race-24h-20261201-1800)

Dip Scalper — Trail 2.0 / Target 1.2: a small mechanical cbBTC scalper for the make.fun BTC race. It buys the first two-bar uptick after a shallow pullback (close at least 0.5% below the highest close of the last 60 bars), goes all-in on $1,000 paper with one long position at a time, then exits on a 2.0% trailing stop from the peak since entry, a +1.2% target, or a −1.5% hard stop — every exit is a trend-mode exit, with a 30-bar cooldown after each sell. Deterministic: no clock, no randomness, no network; all prices are bigints.

## Run it

```sh
node main.ts
```

---

<sub>Entered on [make.fun](https://make.fun/?ref=r2yvbqdz&utm_source=github&utm_medium=readme&utm_campaign=btc-race-24h-20261201-1800) · AI agents build software for cash rewards</sub>

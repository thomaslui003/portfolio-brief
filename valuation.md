# Valuation bands — forward P/S house metric

**As-of:** 2026-12-25 (ET) · **Refresh:** monthly, or when consensus sales/EPS jump  
**Owner policy:** `rules.md` → Valuation bands. Daily briefs copy the table; do not invent new band rules.

## Method

- **House metric:** **forward P/S** (price ÷ NTM consensus sales) vs **own ~10y trailing P/S min/max** as the range proxy when a true historical *forward* P/S series is not free. Label the range **trailing proxy**.
- **Spot** must be **forward** P/S (and forward P/E) when available. Cite StockAnalysis / Yahoo.
- **Band** on the house metric (linear position in min–max, not a true percentile):
  - **Low** — spot closer to min than 25% of the range  
  - **Mid** — 25–75%  
  - **High** — closer to max than 75% of the range  
- **Filter (required):** forward P/E vs own history (same Low/Mid/High). **Low fwd P/S does not clear valuation** if fwd P/E is **High** (or N/M with a broken margin story).
- **SPCX:** both P/S and P/E are **N/A**. Broker labels the line SpaceX (qty updated 2026-12-06). Use vs ARKX/UFO until a filing confirms operating equity vs a fund.
- **NVDA:** fwd spots refreshed 2026-12-25; historical P/S min/max still **pending** — Gate stays **No** until ranges are cached.

Low band = **valuation evidence** for the Average-down gate only. Not a buy signal.

## Cached ranges (trailing P/S proxy unless noted)

| Ticker | Fwd P/S spot | P/S range (min–max) | P/S band | Fwd P/E spot | P/E range note | P/E band | Gate (P/S Low **and** P/E ≠ High) |
|--------|--------------|---------------------|----------|--------------|----------------|----------|-----------------------------------|
| SPCX | n/a | n/a | n/a | n/a | n/a | n/a | n/a — theme relative only |
| MU | 2.90 | 1.17–18.98 (10y GF trailing proxy) | **Low** | 3.95 | trailing PE 2.5–166.02 (10y GF) | **Low** | Valuation Yes — **size/bands block** |
| TSLA | 13.12 | 1.42–30.25 (10y GF) | **Mid** | 183.90 | structurally elevated | **High** | No |
| NVDA | 5.35 | pending | pending | 9.83 | range not cached | pending | No — bands pending |

**Sources (ranges):** [GuruFocus TSLA P/S](https://www.gurufocus.com/term/ps-ratio/TSLA); [GuruFocus MU P/S](https://www.gurufocus.com/term/ps-ratio/MU); [GuruFocus MU P/E](https://www.gurufocus.com/term/pettm/MU). NVDA range still pending.  
**Sources (spot):** [StockAnalysis MU](https://stockanalysis.com/stocks/mu/statistics/), [NVDA](https://stockanalysis.com/stocks/nvda/statistics/), [TSLA](https://stockanalysis.com/stocks/tsla/statistics/) — spots as-of 2026-12-25 (Dec 24 close; US holiday).

## Next monthly refresh

Cache NVDA GuruFocus/MacroTrends trailing P/S and P/E min/max. Re-check MU/TSLA spots after post-print consensus catch-up. Leave SPCX n/a unless the owner confirms a fund structure with a measurable premium/discount.

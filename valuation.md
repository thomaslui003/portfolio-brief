# Valuation bands — forward P/S house metric

**As-of:** 2026-08-19 (ET) · **Refresh:** monthly, or when consensus sales/EPS jump  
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
- **NVDA / MU:** ranges not cached on the 2026-12-06 book change. Do not invent spots; pull them on the next monthly refresh before using the average-down gate.

Low band = **valuation evidence** for the Average-down gate only. Not a buy signal.

## Cached ranges (trailing P/S proxy unless noted)

| Ticker | Fwd P/S spot | P/S range (min–max) | P/S band | Fwd P/E spot | P/E range note | P/E band | Gate (P/S Low **and** P/E ≠ High) |
|--------|--------------|---------------------|----------|--------------|----------------|----------|-----------------------------------|
| SPCX | n/a | n/a | n/a | n/a | n/a | n/a | n/a — theme relative only |
| MU | pending | pending | pending | pending | not cached at 2026-12-06 book change | pending | No — bands pending |
| TSLA | 12.33 | 1.42–30.25 (10y GF) | **Mid** | 174.74 | structurally elevated | **High** | No |
| NVDA | pending | pending | pending | pending | not cached at 2026-12-06 book change | pending | No — bands pending |

**Sources (ranges):** [GuruFocus TSLA P/S](https://www.gurufocus.com/term/ps-ratio/TSLA). MU and NVDA ranges are not cached yet.  
**Sources (spot):** [StockAnalysis](https://stockanalysis.com/) statistics pages, TSLA spot 2026-08-19. Re-pull TSLA with MU and NVDA on the next refresh.

## Next monthly refresh

Re-pull GuruFocus/MacroTrends min/max and StockAnalysis forward P/S + forward P/E for **NVDA, MU, and TSLA**. Leave SPCX n/a unless the owner confirms a fund structure with a measurable premium/discount.

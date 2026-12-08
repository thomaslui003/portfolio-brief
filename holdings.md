# Holdings

Qty and cost from last broker snapshot; Price / MV / Weight / P&L refreshed from Yahoo each run.
**Marks as-of:** 2026-12-08 · **Qty/cost as-of:** 2026-12-06 · Currency: USD · Total MV ≈ **$30,014**

| Ticker | Name | Qty | Price | Cost/sh | MV ($) | Weight | P&L vs cost | Tags | Thesis (1 line) | Kill / review if |
|--------|------|-----|-------|---------|--------|--------|-------------|------|-----------------|------------------|
| SPCX | SpaceX | 99 | 129.69 | 141.414 | 12,839.31 | 42.8% | −8.3% | space, thematic, high-beta, US | Broker-labeled SpaceX line; largest weight — multiples n/a until the listing is confirmed | Instrument-identity break, or theme failure while the line is still through the hard single-name band |
| MU | Micron Technology | 16 | 681.37 | 782.712 | 10,901.92 | 36.3% | −12.9% | semiconductors, memory, cyclical, US | Memory / HBM cycle exposure; large line and underwater vs cost | Memory-price downturn or HBM share loss while the line is still above the hard single-name band |
| TSLA | Tesla | 10.179 | 356.05 | 399.316 | 3,624.23 | 12.1% | −10.8% | auto, EV, tech-adjacent, high-beta, US | Optional auto / AI growth; satellite next to SPCX and MU | Repeated delivery misses + margin collapse without an offsetting energy/AI story |
| NVDA | NVIDIA | 20 | 132.45 | 165.79 | 2,649.00 | 8.8% | −20.1% | semiconductors, AI, technology, US, large-cap | AI accelerator franchise; smaller line beside MU | Guide-down or accelerator share loss that breaks the AI-compute case |

## Portfolio notes

- **Largest weights:** SPCX, MU, TSLA (~91% combined) — SPCX and MU are each through the hard single-name band (25%).
- **Semiconductors:** NVDA + MU (~45%) — accelerators + memory; this sleeve uses the 35% cyclical soft band.
- **High-beta / thematic:** TSLA + SPCX (~55%) — above the 20% thematic soft max.
- **SPCX & MU & TSLA & NVDA** are underwater vs cost — average-down only if `rules.md` Average-down gate passes (fwd P/S band + P/E filter + thesis + risk bands).
- **Cash (broker, outside weights):** $27,160.85 US. Not included in MV or weights.
- **Excluded:** NBIS Dec 18 2026 $200 call (2 contracts, shown MV $18.42) — owner instructed this option out of the book.
- **SPCX** — broker labels this line **SpaceX** (qty 99, cost 141.414), replacing the prior 10-share lot. P/S and P/E stay **n/a** until a filing confirms operating equity vs a fund. Until then: theme relative vs ARKX/UFO only.
- **Valuation house metric:** forward P/S vs own history (`valuation.md` + `rules.md` Valuation bands). P/E filter required. Low P/S ≠ buy. MU trailing-proxy range cached; spots refreshed 2026-12-08; NVDA range still pending.

## Peers & leading indicators (agent must-check)

Use for **relative performance** and **leading-indicator** checks each run. Cite sources. Skip quiet peers with one line if co-moves are normal.

| Ticker | Peer set (primary) | Leading indicators / KPIs to skim |
|--------|--------------------|-----------------------------------|
| SPCX | ARKX, UFO (space theme) | Theme ETF relative performance; listing / instrument identity; premium-discount if it is a fund |
| MU | WDC, Samsung, SK Hynix (memory context) | DRAM/NAND contract prices; HBM share and supply commentary; inventory / gross margin |
| TSLA | GM, F, RIVN (context); NIO/XPEV for China EV tape | Deliveries / ASP; auto gross margin & FCF; China EV competitive tone |
| NVDA | AMD, AVGO, TSM | Datacenter / accelerator demand and guide; export-control headlines; customer capex commentary |

**Relative-performance rule:** Flag when a holding **materially diverges** from its peer set (same-day or ~5-session). Industry-wide moves ≠ idiosyncratic thesis change.

**Leading-indicator rule:** Adverse move in a name’s KPI column should appear under attention or position notes even if the stock is quiet.

## Sector rotation map (money flow → this book)

Public proxies for a Bloomberg-style “where is the money” skim. Prefer last session % on sector SPDRs; add ~5-day when useful. Cite source.

**Always write `TICKER (Sector name)` in briefs** (never bare `XLY` alone).

| ETF | Sector name (use in prose) | Sleeve in this book | Why it matters |
|-----|----------------------------|---------------------|----------------|
| **XLK** | Technology | NVDA, MU, TSLA (context) | AI / mega-cap growth leadership vs market |
| **XLY** | Consumer Discretionary | TSLA | High-beta discretionary tone |
| **SMH** | Semiconductors | NVDA, MU | Memory + accelerator tape — not a GICS sector SPDR |
| **XLC** | Communication Services | — (tape context) | Risk appetite / mega-cap platforms |
| **XLF** | Financials | — (tape context) | Cyclical / rates-sensitive financials |
| **XLE** | Energy | — (tape context) | Commodity / inflation tone |
| **XLB** | Materials | — (tape context) | Cyclical industrials-adjacent |
| **XLI** | Industrials | — (tape context) | Broad industrial cycle |
| **XLV** | Health Care | — (tape context) | Defensive / policy tape |
| **XLP** | Consumer Staples | — (tape context) | Defensive ballast |
| **XLRE** | Real Estate | — (tape context) | Rates / duration |
| **XLU** | Utilities | — (tape context) | Bond-proxy / duration |
| Theme | ARKX / UFO (space theme ETFs) | SPCX | Thematic money — not a GICS sector SPDR |
| Style | IWF (growth) / IWD (value); IWM (small caps) vs SPY/QQQ | Whole book | Risk-on/off and small-cap participation |

**Rotation rule:** Call out when money is leaving the book’s heavy sleeves (XLK / semiconductors / space theme) or crowding into them. Price leadership ≠ confirmed fund flows — label fund-flow claims only when a source exists.

**Site chart:** Every brief’s Money flow section must include the `| ETF | Sector | 1D % | ~5D % |` table so Pages can render the rotation graph.

## How to update

After any trade, edit **Qty** and **Cost/sh** only and set **Qty/cost as-of** to the broker date. Do not hand-edit Price / MV / Weight / P&L — `python3 scripts/refresh-holdings.py` (start of every brief) recomputes those from Yahoo. Thesis / kill / peers: edit when the case or instrument identity changes.
Refresh `valuation.md` min/max **monthly** (or when estimates jump).

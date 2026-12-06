# Owner notes (overrides)

Write free-form intent here. The automation must respect these.

## Intent

- Dual goal: **quant risk awareness** + **fundamental suggestion quality**.
- Prefer clarity over trade frequency. Default bias: **Hold policy** unless material.
- Brief length: **~1 page**. Do not repeat the same print across sections — the site splits Decision / Book / Tape / Names.
- Each brief should include **dual-lens position ratings** (Trim/Hold/Add/Watch/Review) for every name, a short **book-level stance**, then ≤3 ranked items that agree with Net ratings.

## Constraints

- Private repo — do not suggest publishing holdings externally.
- Book is **TSLA, SPCX, NVDA, MU** only. The NBIS Dec 18 2026 $200 call is **out** of the book.
- **SPCX** is the broker line labeled **SpaceX** (not the old 10-share ETF lot). P/S and P/E stay **n/a** until the listing is confirmed.
- Cash shown on the broker (**$27,160.85**) sits outside position weights.
- SPCX / NVDA / MU are underwater vs the new cost — **average-down is allowed** only via **[Consider]** when `rules.md` **Average-down gate** passes (thesis intact + **fwd P/S Low with fwd P/E not High** + risk bands + event awareness). Down vs cost alone is not a reason to add. Low P/S is evidence, not a buy.

## Manual updates

- Qty/cost last broker paste: **2026-12-06** (NBIS call excluded). Price / MV / Weight / P&L refresh from Yahoo every run (`python3 scripts/refresh-holdings.py`). After trades, edit Qty and Cost/sh and the **Qty/cost as-of** date — do not paste a full price snapshot.

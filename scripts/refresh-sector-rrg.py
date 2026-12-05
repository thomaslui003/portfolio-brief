#!/usr/bin/env python3
"""Refresh daily adjusted closes for SPY + 11 sector SPDRs + ARKX into data/sector-rrg.json.

Uses Yahoo Finance's v8 chart endpoint (stdlib only, zero third-party packages).
Intended to run alongside refresh-holdings.py in CI and manual brief passes:

    python3 scripts/refresh-sector-rrg.py
"""

from __future__ import annotations

import argparse
import json
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from datetime import datetime, timezone
from http.cookiejar import CookieJar
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUT_PATH = ROOT / "data" / "sector-rrg.json"

BENCHMARK = "SPY"
UNIVERSE = [
    "SPY",
    "XLK",
    "XLF",
    "XLE",
    "XLV",
    "XLI",
    "XLY",
    "XLP",
    "XLU",
    "XLRE",
    "XLB",
    "XLC",
    "ARKX",
]

UA = (
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
    "(KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36"
)


def _opener() -> urllib.request.OpenerDirector:
    opener = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(CookieJar()))
    opener.addheaders = [
        ("User-Agent", UA),
        ("Accept", "application/json,text/plain,*/*"),
        ("Accept-Language", "en-US,en;q=0.9"),
    ]
    return opener


def _open(opener: urllib.request.OpenerDirector, url: str, timeout: int = 20) -> bytes:
    last: Exception | None = None
    for attempt, delay in enumerate((0, 3, 7, 14)):
        if delay:
            time.sleep(delay)
        try:
            with opener.open(url, timeout=timeout) as resp:
                return resp.read()
        except urllib.error.HTTPError as e:
            last = e
            if e.code in {429, 500, 502, 503, 504} and attempt < 3:
                continue
            raise
        except (urllib.error.URLError, TimeoutError) as e:
            last = e
            if attempt < 3:
                continue
            raise
    raise last or RuntimeError(f"failed to open {url}")


def fetch_daily_closes(
    opener: urllib.request.OpenerDirector,
    symbol: str,
    chart_range: str = "18mo",
) -> dict[str, float]:
    """Fetch daily split/dividend-adjusted closes keyed by YYYY-MM-DD (UTC)."""
    url = (
        f"https://query2.finance.yahoo.com/v8/finance/chart/{urllib.parse.quote(symbol)}"
        f"?range={urllib.parse.quote(chart_range)}&interval=1d&includeAdjustedClose=true"
    )
    data = json.loads(_open(opener, url))
    result = (data.get("chart") or {}).get("result") or []
    if not result:
        raise RuntimeError(f"no chart result for {symbol}")

    node = result[0]
    timestamps = node.get("timestamp") or []
    indicators = node.get("indicators") or {}
    adj_list = (indicators.get("adjclose") or [{}])[0].get("adjclose") or []
    close_list = (indicators.get("quote") or [{}])[0].get("close") or []

    out: dict[str, float] = {}
    for i, ts in enumerate(timestamps):
        if ts is None:
            continue
        raw_val = adj_list[i] if i < len(adj_list) and adj_list[i] is not None else None
        if raw_val is None and i < len(close_list):
            raw_val = close_list[i]
        if raw_val is None:
            continue
        try:
            val = float(raw_val)
        except (TypeError, ValueError):
            continue
        if val <= 0:
            continue
        day = datetime.fromtimestamp(int(ts), tz=timezone.utc).date().isoformat()
        out[day] = round(val, 3)

    if len(out) < 40:
        raise RuntimeError(f"too few daily closes for {symbol}: {len(out)}")
    return out


def build_dataset(chart_range: str = "18mo") -> dict[str, object]:
    opener = _opener()
    raw: dict[str, dict[str, float]] = {}

    for sym in UNIVERSE:
        closes = fetch_daily_closes(opener, sym, chart_range=chart_range)
        raw[sym] = closes
        print(f"{sym:5} {len(closes):4d} daily closes ({min(closes)} .. {max(closes)})")
        time.sleep(0.18)

    # Align on SPY trading dates where every symbol has a close (or forward-fill rare single-day gaps).
    spy_dates = sorted(raw[BENCHMARK].keys())
    dates: list[str] = []
    aligned: dict[str, list[float]] = {sym: [] for sym in UNIVERSE}
    last_seen: dict[str, float] = {}

    for d in spy_dates:
        # Update last_seen for symbols present today
        for sym in UNIVERSE:
            if d in raw[sym]:
                last_seen[sym] = raw[sym][d]
        # Skip leading dates until every ticker has at least one observation
        if len(last_seen) < len(UNIVERSE):
            continue
        dates.append(d)
        for sym in UNIVERSE:
            aligned[sym].append(last_seen[sym])

    if not dates:
        raise SystemExit("no overlapping trading dates across universe")

    return {
        "asOf": dates[-1],
        "benchmark": BENCHMARK,
        "source": "Yahoo Finance daily adjusted closes",
        "dates": dates,
        "series": aligned,
    }


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--out", type=Path, default=OUT_PATH)
    parser.add_argument("--range", dest="chart_range", default="18mo")
    args = parser.parse_args()

    payload = build_dataset(chart_range=args.chart_range)
    args.out.parent.mkdir(parents=True, exist_ok=True)
    args.out.write_text(
        json.dumps(payload, separators=(",", ":")) + "\n",
        encoding="utf-8",
    )
    size_kb = args.out.stat().st_size / 1024.0
    print(
        f"Wrote {args.out} ({len(payload['dates'])} trading days through "
        f"{payload['asOf']}, {size_kb:.1f} KB)"
    )
    return 0


if __name__ == "__main__":
    sys.exit(main())

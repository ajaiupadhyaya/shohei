from __future__ import annotations

import pandas as pd
import yfinance as yf


def _normalize_yfinance_columns(df: pd.DataFrame) -> pd.DataFrame:
    out = df.copy()
    if isinstance(out.columns, pd.MultiIndex):
        # For single-ticker download, drop ticker level.
        if out.columns.nlevels == 2 and len(set(out.columns.get_level_values(1))) == 1:
            out.columns = out.columns.get_level_values(0)
        else:
            out.columns = [
                "_".join(str(level) for level in tup if level is not None and str(level) != "")
                for tup in out.columns
            ]
    return out


def fetch_market_data(tickers: list[str], start_date: str, end_date: str) -> pd.DataFrame:
    frames: list[pd.DataFrame] = []
    for ticker in tickers:
        data = yf.download(
            ticker,
            start=start_date,
            end=end_date,
            auto_adjust=False,
            progress=False,
        )
        if data.empty:
            continue
        data = _normalize_yfinance_columns(data)
        data = data.rename(
            columns={
                "Open": "open",
                "High": "high",
                "Low": "low",
                "Close": "close",
                "Adj Close": "adj_close",
                "Volume": "volume",
            }
        )
        for required_col in ["open", "high", "low", "close", "adj_close", "volume"]:
            if required_col not in data.columns:
                data[required_col] = pd.NA
        data = data.loc[:, ~data.columns.duplicated()].copy()
        data = data[["open", "high", "low", "close", "adj_close", "volume"]]
        data["date"] = pd.to_datetime(data.index).tz_localize(None)
        data["asset"] = ticker
        frames.append(data.reset_index(drop=True))

    if not frames:
        return pd.DataFrame(columns=["date", "asset"])
    out = pd.concat(frames, ignore_index=True)
    return out.sort_values(["asset", "date"]).reset_index(drop=True)

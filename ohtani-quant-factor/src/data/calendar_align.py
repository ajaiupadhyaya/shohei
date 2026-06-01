from __future__ import annotations

import pandas as pd
import pandas_market_calendars as mcal


def get_trading_sessions(start_date: str, end_date: str) -> pd.DatetimeIndex:
    nyse = mcal.get_calendar("NYSE")
    sched = nyse.schedule(start_date=start_date, end_date=end_date)
    return pd.DatetimeIndex(sched.index.tz_localize(None))


def map_to_next_session(date: pd.Timestamp, sessions: pd.DatetimeIndex) -> pd.Timestamp:
    idx = sessions.searchsorted(date, side="left")
    if idx >= len(sessions):
        return sessions[-1]
    return sessions[idx]


def align_games_to_signal_dates(games: pd.DataFrame, sessions: pd.DatetimeIndex) -> pd.DataFrame:
    if games.empty:
        return games.assign(signal_date=pd.NaT)

    aligned = games.copy()
    aligned["game_date"] = pd.to_datetime(aligned["game_date"]).dt.normalize()
    aligned["signal_date"] = aligned["game_date"].apply(
        lambda d: map_to_next_session(d + pd.Timedelta(days=1), sessions)
    )
    return aligned


def aggregate_by_signal_date(aligned_games: pd.DataFrame) -> pd.DataFrame:
    if aligned_games.empty:
        return aligned_games

    numeric_cols = aligned_games.select_dtypes(include=["number"]).columns.tolist()
    agg_map = {col: "sum" for col in numeric_cols if col not in {"game_pk"}}
    agg_map["game_date"] = "max"

    grouped = (
        aligned_games.groupby("signal_date", as_index=False)
        .agg(agg_map)
        .sort_values("signal_date")
        .reset_index(drop=True)
    )
    grouped["games_aggregated"] = aligned_games.groupby("signal_date").size().values
    return grouped

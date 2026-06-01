import pandas as pd

from src.data.calendar_align import aggregate_by_signal_date, align_games_to_signal_dates, get_trading_sessions


def test_align_games_maps_to_future_sessions():
    sessions = get_trading_sessions("2024-06-01", "2024-06-20")
    games = pd.DataFrame(
        {
            "game_date": pd.to_datetime(["2024-06-07", "2024-06-08", "2024-06-09"]),
            "home_runs": [1, 0, 2],
        }
    )
    aligned = align_games_to_signal_dates(games, sessions)
    assert (aligned["signal_date"] > aligned["game_date"]).all()


def test_aggregate_by_signal_date_combines_multiple_games():
    df = pd.DataFrame(
        {
            "signal_date": pd.to_datetime(["2024-06-10", "2024-06-10"]),
            "game_date": pd.to_datetime(["2024-06-08", "2024-06-09"]),
            "home_runs": [1, 2],
            "hits": [2, 3],
        }
    )
    out = aggregate_by_signal_date(df)
    assert len(out) == 1
    assert out.loc[0, "home_runs"] == 3

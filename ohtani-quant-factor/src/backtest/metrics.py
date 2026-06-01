from __future__ import annotations

import numpy as np
import pandas as pd


def max_drawdown(equity: pd.Series) -> float:
    peak = equity.cummax()
    drawdown = (equity / peak) - 1.0
    return float(drawdown.min())


def summarize_returns(strategy_returns: pd.Series, benchmark_returns: pd.Series | None = None) -> dict:
    r = strategy_returns.dropna()
    if r.empty:
        return {}

    ann_factor = 252
    ann_return = float((1 + r.mean()) ** ann_factor - 1)
    ann_vol = float(r.std(ddof=0) * np.sqrt(ann_factor))
    sharpe = float((r.mean() / r.std(ddof=0)) * np.sqrt(ann_factor)) if r.std(ddof=0) > 0 else 0.0
    downside = r[r < 0].std(ddof=0)
    sortino = float((r.mean() / downside) * np.sqrt(ann_factor)) if downside and downside > 0 else 0.0
    equity = (1 + r).cumprod()
    mdd = max_drawdown(equity)
    calmar = ann_return / abs(mdd) if mdd != 0 else 0.0

    wins = r[r > 0]
    losses = r[r < 0]
    profit_factor = float(wins.sum() / abs(losses.sum())) if not losses.empty and losses.sum() != 0 else float("inf")

    out = {
        "cumulative_return": float(equity.iloc[-1] - 1),
        "annualized_return": ann_return,
        "annualized_volatility": ann_vol,
        "sharpe": sharpe,
        "sortino": sortino,
        "max_drawdown": mdd,
        "calmar": float(calmar),
        "win_rate": float((r > 0).mean()),
        "avg_win": float(wins.mean()) if not wins.empty else 0.0,
        "avg_loss": float(losses.mean()) if not losses.empty else 0.0,
        "profit_factor": profit_factor,
    }

    if benchmark_returns is not None and not benchmark_returns.dropna().empty:
        aligned = pd.concat([r.rename("s"), benchmark_returns.rename("b")], axis=1).dropna()
        if not aligned.empty and aligned["b"].var() > 0:
            beta = float(aligned["s"].cov(aligned["b"]) / aligned["b"].var())
            alpha = float(aligned["s"].mean() - beta * aligned["b"].mean())
            tracking_err = float((aligned["s"] - aligned["b"]).std(ddof=0))
            info_ratio = float((aligned["s"] - aligned["b"]).mean() / tracking_err) if tracking_err > 0 else 0.0
            out["alpha_vs_benchmark"] = alpha
            out["beta_vs_benchmark"] = beta
            out["information_ratio"] = info_ratio
    return out

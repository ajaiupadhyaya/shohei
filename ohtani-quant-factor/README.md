# The Ohtani Factor

A quant research dashboard testing whether Shohei Ohtani's game-by-game performance contains predictive signal for selected market assets. The project combines MLB Statcast data, financial time series, feature engineering, walk-forward modeling, and backtesting to evaluate a playful but rigorous alternative-data hypothesis.

## Research Question
Can public sports-performance data be transformed into a measurable, out-of-sample trading signal once realistic timing, transaction costs, and validation constraints are enforced?

## Data Sources
- MLB Statcast via `pybaseball` (`statcast_batter`, optional `statcast_pitcher`)
- Market data via `yfinance`
- Trading calendar via `pandas-market-calendars`

## Methodology
- Build game-level Ohtani features from Statcast
- Align each game to the next tradable NYSE session (`signal_date`)
- Merge with daily market returns and controls
- Evaluate event baselines, linear models, and ML models
- Convert scores to tradable positions and run cost-aware backtests
- Compare against buy-and-hold and random baselines

## Installation
```bash
uv sync
```

## Run Pipeline
```bash
uv run python scripts/run_pipeline.py
```

## Run Backtests
```bash
uv run python scripts/run_backtest.py
```

## Launch Dashboard
```bash
uv run streamlit run src/dashboard/app.py
```

## Backtesting Assumptions
- Signals execute on next market session (default: next open proxy using daily bars)
- Default friction: 2 bps transaction cost + 5 bps slippage on position changes
- Long-only baseline strategy
- No lookahead in feature generation

## Key Findings (Template)
- Fill after executing the full pipeline over the chosen date range
- Report out-of-sample metrics, robustness checks, and failure cases
- Prefer "no alpha found" over overfitting

## Limitations
- Small sample and sparse event frequency
- Proxy assets may be weakly related to baseball outcomes
- Daily OHLC data cannot model true intraday execution quality
- Signal instability across market regimes is likely

## Future Work
- Add external media-attention features (Google Trends / GDELT)
- Add intraday execution variants
- Evaluate portfolio allocation instead of single-asset rules
- Add model explainability and uncertainty intervals

## Disclaimer
Educational research only. Not financial advice. Sports performance is unlikely to be a stable causal driver of financial returns, and observed patterns may be noise.

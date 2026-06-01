# Final Report: The Ohtani Factor

## Objective
Evaluate whether Shohei Ohtani game-level performance can serve as a useful alternative-data signal for short-horizon returns in proxy assets.

## Research Design
- Build daily game features from Statcast events
- Align each game to the next NYSE trading session
- Merge with market controls and next-day return targets
- Compare baseline/event rules and model-based scores
- Run cost-aware backtests with turnover penalties

## Placeholder Results
Run `uv run python scripts/run_pipeline.py` and `uv run python scripts/run_backtest.py` to populate this section with empirical outputs.

## Warnings
- Educational research only, not investment advice
- Effects may be non-causal or unstable
- Small samples and multiple testing risk overfitting
- Passing backtests does not imply tradability in production

## Next Extensions
- Add media-attention features
- Add intraday timing logic
- Add uncertainty-aware model confidence

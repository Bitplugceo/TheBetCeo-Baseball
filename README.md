# TheBetCeo Baseball

A new engine in the style of the other four. Status: past games collected and tested; the app and the worker are not built yet.

| Step | Command |
|---|---|
| Collect past MLB seasons (ESPN, about 15,000 games) | `node tools/mlb-games.mjs data/mlb 2021 2022 2023 2024 2025 2026` |
| What was known before each game | `python3 research/features.py` |
| Our numbers against the bookmakers' | `python3 research/backtest.py` |
| Do the odds move toward our number? | `python3 research/line-moves.py` |

Needs Node 22 and Python with pandas, scipy, scikit-learn and statsmodels. Results: [docs/BACKTEST-1.md](docs/BACKTEST-1.md).

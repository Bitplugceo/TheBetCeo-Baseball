# TheBetCeo Baseball

The baseball engine, with the same app as the other four. MLB, six markets: Total Runs, First 5 Innings, Home Team Runs, Away Team Runs, Run Line, Winner.

**All six markets play.** On past seasons no market has proved a profit yet ([docs/BACKTEST-1.md](docs/BACKTEST-1.md)). One whose picks have clearly lost money (at least 300 of them, a loss of more than twice its uncertainty) stops by itself.

**Hard and Normal.** The page always starts in Hard: a pick stays only when the meetings and the last ten games both back it with 60%. Without meetings the last ten games decide alone. Normal only shows both checks.

**It sleeps without games.** Two days after the last MLB game the server and the jobs stop working, and they start again by themselves two to three days before the next one. Spring games do not count.

## How a prediction is made

1. Both starting pitchers, the bats, the line-up, the relief pitchers and how tired they are, the ground and the league's level give our own runs for each side (`tools/ratings-core.mjs`).
2. The bookmaker's line and his fair chance (his margin taken out) are the start. Our number moves them only as far as past games have shown our difference to be real (`shared/bz-formula.js`).
3. The edge is our win chance less the bookmaker's fair chance. No price is asked for.
4. A game waits until both starting pitchers are named.

## Setting it up

In the settings of this repository, under Secrets and variables, Actions:

| Secret | What |
|---|---|
| `CLOUDFLARE_API_TOKEN` | A token of the Cloudflare account that also runs the tennis engine: Workers, R2 storage, Account Analytics (read) |
| `CLOUDFLARE_ACCOUNT_ID` | The ID of that account |
| `ENGINE_PIN` | The PIN of the app, 4 to 8 digits |
| `CLOUDBET_API_KEY` | Not needed; a second source of lines |

Then GitHub Pages: deploy from the branch `main`. The server is put up, the past seasons are read and the ratings are made without any further step; without the secrets the jobs do nothing.

## Limits

The account's 100,000 free requests a day are shared with tennis: the server's own jobs stop at 90,000, and everything heavy runs on GitHub and goes straight to the storage. SportyBet is asked only through the tennis engine's gate, one request at a time for all engines on it.

## Jobs

| Job | When | What |
|---|---|---|
| `deploy-bz-worker.yml` | after a change | tests, then the server |
| `clock.yml` | every hour; without games a short look every three hours | ratings of the coming games; starts what is late |
| `shadow-run.yml` | every hour with games in the next two days | predictions of every game, for the learner |
| `backtest.yml` | every day of the season | new results, the past seasons played again, the markets' profit |
| `tests.yml` | after a change | all tests |

Node 22. `for f in tests/*.test.mjs; do node $f; done`. The first study (Python) is in `research/`.

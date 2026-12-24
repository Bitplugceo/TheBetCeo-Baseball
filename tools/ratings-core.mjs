/* Design: How many runs each side of a baseball game is expected to score. Everybody who has a part in it carries his own numbers, learnt from every past
   game and fading with time: the starting pitcher (strike-outs, walks, home runs, other hits, how long he stays), the relief pitchers and how tired they
   are, each batter of the line-up, the team's bat, its runs for and against, and the ground. Someone with few games behind him is pulled toward the
   average. What each of these is worth in runs is fitted again every day on all past games (fit(): a Poisson curve). Nothing is taken from a game before
   it was over. */
import { createRequire } from "module"; const require = createRequire(import.meta.url), F = require("../shared/bz-formula.js");
export const DAY = 864e5, OVER = 4 * 36e5;
/* a fading sum of several numbers and its weight */
class Fade {
  constructor() { this.s = null; this.w = 0; this.t = 0; }
  weight(t, tau) { return this.s ? this.w * Math.exp(-(t - this.t) / DAY / tau) : 0; }
  /* the average, pulled toward `prior` as if that had been seen k times */
  get(t, tau, prior, k) { if (!this.s) return prior; const d = Math.exp(-(t - this.t) / DAY / tau); return prior.map((p, i) => (this.s[i] * d + (Array.isArray(k) ? k[i] : k) * p) / (this.w * d + (Array.isArray(k) ? k[i] : k))); }
  add(t, tau, v, n) { const d = this.s ? Math.exp(-(t - this.t) / DAY / tau) : 1; this.s = v.map((x, i) => (this.s ? this.s[i] * d : 0) + x); this.w = this.w * d + n; this.t = t; }
}
const bag = () => { const m = new Map(); return (k) => { let x = m.get(k); if (!x) m.set(k, x = new Fade()); return x; }; };
const START = { p: [0.225, 0.085, 0.031, 0.29], b: [0.225, 0.085, 0.031, 0.24], team: [0.225, 0.095, 0.031, 0.19, 0.055, 0.017] };
/* how many batters it takes until half of a pitcher's (batter's) own number counts: strike-outs, walks, home runs, other hits */
const TRUST_P = [90, 190, 500, 900], TRUST_B = [60, 120, 300, 900];
/* pitching against the average, in runs: home runs, walks, strike-outs */
const worth = (v) => 13 * v[2] + 3 * v[1] - 2 * v[0], bat = (v) => 0.7 * v[1] + 2 * v[2] * (1 - v[1]) + 0.95 * v[3] * (1 - v[1]), clip = (x, a, b) => Math.min(b, Math.max(a, x)), none = (a, from, to) => a.slice(from, to).some((x) => x === null || x === undefined);
export const COLS = ["home", "bat", "lineup", "runs", "starter K", "starter BB", "starter HR", "starter hits", "relief", "runs against", "tired", "ground", "level"];
export const real = (g) => !!(g && g.done && (g.ty === 2 || g.ty === 3) && Number.isFinite(g.hs) && Number.isFinite(g.as) && g.hs !== g.as && g.ph && g.pa && g.ph[0] && g.pa[0] && g.ph[0][1] && g.pa[0][1] && Number(g.h) <= 30 && Number(g.a) <= 30);

export function follow() {
  const P = bag(), PEN = bag(), B = bag(), RUN = bag(), T = bag(), DEF = bag(), LEN = bag(), PARK = bag(), ROAD = bag(), lgp = new Fade(), lgb = new Fade(), lgr = new Fade(), relief = new Map(), played = new Map(), order = new Map(); const get = (m, k) => { let x = m.get(k); if (!x) m.set(k, x = []); return x; };
  const level = (t) => lgr.get(t, 60, [9], 50)[0];
  function learn(g) {
    const t = g.t;
    for (const [s, ps, bs, rs, tt] of [[g.h, g.ph, g.bh, g.hs, g.th], [g.a, g.pa, g.ba, g.as, g.ta]]) {
      let pen = [0, 0, 0, 0], pn = 0; const last = get(relief, s);
      for (const p of ps) {
        if (none(p, 2, 9)) continue; const bf = p[2] + p[3] + p[6]; if (bf <= 0) continue; const v = [p[7], p[6], p[8], p[3] - p[8]]; P(p[0]).add(t, 300, v, bf); lgp.add(t, 120, v, bf);
        if (p[1]) LEN(p[0]).add(t, 150, [p[2]], 1); else { pen = pen.map((x, i) => x + v[i]); pn += bf; last.push([t, p[9] || 0]); }
      }
      if (pn) PEN(s).add(t, 120, pen, pn); if (last.length > 60) last.splice(0, last.length - 60);
      for (const b of bs) { if (none(b, 3, 8)) continue; const n = b[3] + b[6]; if (n <= 0) continue; const v = [b[7], b[6], b[5], b[4] - b[5]]; B(b[0]).add(t, 400, v, n); lgb.add(t, 120, v, n); }
      const starters = bs.filter((b) => b[1]).map((b) => b[0]); if (starters.length >= 8) { const o = get(order, s); o.push(starters); if (o.length > 10) o.shift(); }
      if (tt && tt[0]) T(s).add(t, 120, [tt[7], tt[6] + (tt[8] || 0), tt[5], tt[2] - tt[5], (tt[3] || 0) + 2 * (tt[4] || 0), tt[9] || 0], tt[0]);
      RUN(s).add(t, 100, [rs], 1); played.set(s, (played.get(s) || 0) + 1);
    }
    const all = g.hs + g.as; lgr.add(t, 60, [all], 1); DEF(g.h).add(t, 100, [g.as], 1); DEF(g.a).add(t, 100, [g.hs], 1); if (!g.ns && g.v) PARK(g.v).add(t, 1000, [all], 1); ROAD(g.a).add(t, 1000, [all], 1);
  }
  const batter = (id, t, avg) => { const q = B(id); return bat(q.weight(t, 400) > 1 ? q.get(t, 400, avg, TRUST_B) : avg); };
  /* the nine who started most often in the team's last ten games: the line-up that is to be expected while the real one is not known */
  const usual = (team) => { const n = new Map(); for (const l of order.get(team) || []) for (const id of l) n.set(id, (n.get(id) || 0) + 1); return [...n].sort((a, b) => b[1] - a[1] || a[0] - b[0]).slice(0, 9).map((x) => x[0]); };
  /* the numbers of a coming game, one row for each side that bats. g: { t, h, a, v, ns }, sp: the two starting pitchers, line: the two line-ups or null */
  function rows(g, sp, line) {
    const t = g.t, lp = lgp.get(t, 120, START.p, 500), lb = lgb.get(t, 120, START.b, 500), L = level(t), ground = g.ns || !g.v ? 0 : PARK(g.v).get(t, 1000, [L], 60)[0] - ROAD(g.h).get(t, 1000, [L], 60)[0], S = [g.h, g.a];
    const pit = [0, 1].map((i) => {
      const q = P(sp[i]), z = q.weight(t, 300) > 1 ? q.get(t, 300, lp, TRUST_P) : lp, share = clip(LEN(sp[i]).get(t, 150, [15], 4)[0], 9, 19.5) / 27, d = z.map((x, k) => (x - lp[k]) * share * 1.5);
      return { d, relief: (worth(PEN(S[i]).get(t, 120, lp, 1000)) - worth(lp)) * (1 - share) * 2, against: DEF(S[i]).get(t, 100, [L / 2], 20)[0] - L / 2, tired: (relief.get(S[i]) || []).reduce((n, x) => n + (t - x[0] < 3.2 * DAY ? x[1] : 0), 0) / 100 };
    });
    return [0, 1].map((i) => {
      const o = pit[1 - i], q = T(S[i]).get(t, 120, START.team, 300), who = line && line[i] && line[i].length >= 8 ? line[i] : usual(S[i]), l = who.length >= 8 ? who : null;
      return [i ? 0 : 1, 0.69 * q[1] + 1.6 * q[2] + 0.9 * q[3] + 0.35 * q[4], l ? l.reduce((n, id) => n + batter(id, t, lb), 0) / l.length : bat(lb), RUN(S[i]).get(t, 100, [L / 2], 20)[0] - L / 2, o.d[0], o.d[1], o.d[2], o.d[3], o.relief, o.against, o.tired, ground, Math.log(L)];
    });
  }
  return { learn, rows, level, games: (g) => Math.min(played.get(g.h) || 0, played.get(g.a) || 0), starts: (id, t) => LEN(id).weight(t, 150) };
}
/* every past game with its rows as they stood before it: x: with the line-up to be expected, y: with the real one */
export function walk(games) {
  const K = follow(), out = [], open = []; const list = games.filter(real).sort((a, b) => a.t - b.t || (a.id < b.id ? -1 : 1)), first = list.length ? list[0].t : 0;
  for (const g of list) {
    while (open.length && open[0].t <= g.t - OVER) K.learn(open.shift()); open.push(g); const sp = [g.ph[0][0], g.pa[0][0]], up = (l) => l.filter((b) => b[1]).map((b) => b[0]);
    out.push({ g, n: K.games(g), warm: g.t > first + 60 * DAY, soon: K.rows(g, sp, null), late: K.rows(g, sp, [up(g.bh), up(g.ba)]) });
  }
  while (open.length) K.learn(open.shift()); return { K, list: out };
}
/* the weights of the columns: a Poisson curve, each column brought to the same size first, held back a little (ridge), found step by step */
export function fit(list, which = "late") {
  const X = [], y = []; for (const r of list) { if (!r.warm || r.g.ns) continue; X.push(r[which][0], r[which][1]); y.push(r.g.hs, r.g.as); } const n = X.length, k = COLS.length; if (n < 1500) return null;
  const m = COLS.map((_c, j) => X.reduce((s, x) => s + x[j], 0) / n), s = COLS.map((_c, j) => Math.sqrt(X.reduce((v, x) => v + (x[j] - m[j]) ** 2, 0) / n) || 1), Z = X.map((x) => [1].concat(x.map((v, j) => (v - m[j]) / s[j]))); let w = [Math.log(y.reduce((a, b) => a + b, 0) / n)].concat(new Array(k).fill(0));
  for (let round = 0; round < 12; round++) {
    const A = Array.from({ length: k + 1 }, () => new Float64Array(k + 2));
    for (let i = 0; i < n; i++) { const z = Z[i]; let e = 0; for (let j = 0; j <= k; j++) e += z[j] * w[j]; const mu = Math.exp(e), r = y[i] - mu; for (let a = 0; a <= k; a++) { for (let b = 0; b <= k; b++) A[a][b] += mu * z[a] * z[b]; A[a][k + 1] += r * z[a]; } }
    for (let a = 1; a <= k; a++) { A[a][a] += 1e-3 * n; A[a][k + 1] -= 1e-3 * n * w[a]; } const d = solve(A); w = w.map((v, i) => v + d[i]); if (Math.max(...d.map(Math.abs)) < 1e-8) break;
  }
  return { m, s, w, n };
}
function solve(A) { const n = A.length; for (let i = 0; i < n; i++) for (let k = i + 1; k < n; k++) { const f = A[k][i] / A[i][i]; for (let j = i; j <= n; j++) A[k][j] -= f * A[i][j]; } const c = new Array(n).fill(0); for (let i = n - 1; i >= 0; i--) { c[i] = A[i][n]; for (let j = i + 1; j < n; j++) c[i] -= A[i][j] * c[j]; c[i] /= A[i][i]; } return c; }
/* the runs of the home and away side -> the total and margin the formula wants */
export function rate(W, rows) { const r = rows.map((x) => Math.exp(W.w[0] + x.reduce((s, v, j) => s + (v - W.m[j]) / W.s[j] * W.w[j + 1], 0))); return { t: r[0] + r[1], d: r[0] - r[1] }; }
export const RATING_ID = F.codeId([START, TRUST_P, TRUST_B, COLS, worth, bat, follow, walk, fit, rate]);

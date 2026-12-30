/* PART of index.html. */
function bzTokenEditDistanceOne(a, b) {
  if (a === b) return false;
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0, j = 0, edits = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) { i++; j++; continue; }
    if (++edits > 1) return false;
    if (a.length > b.length) i++;
    else if (b.length > a.length) j++;
    else { i++; j++; }
  }
  if (i < a.length || j < b.length) edits++;
  return edits <= 1;
}
/* LOCKED INPUT bzVerifiedSamePlayer: owner order, do not change. */
function bzVerifiedSamePlayer(a, b) {
  const A = bzTok(a), B = bzTok(b);
  if (!A.length || A.length !== B.length) return false;
  const used = new Set(); let exact = 0, near = 0;
  for (const x of A) {
    let hit = -1, kind = 0;
    for (let j = 0; j < B.length; j++) {
      if (used.has(j)) continue;
      const y = B[j], folded = bzFoldTok(x) === bzFoldTok(y);
      const score = x === y ? 3 : folded ? 2 : (Math.min(x.length, y.length) >= 7 && bzTokenEditDistanceOne(x, y) ? 1 : 0);
      if (score > kind) { kind = score; hit = j; }
    }
    if (hit < 0 || kind === 0) return false;
    used.add(hit);
    if (kind >= 2) exact++; else near++;
    if (near > 1) return false;
  }
  return exact >= Math.max(0, A.length - 1);
}
/* END LOCKED INPUT */

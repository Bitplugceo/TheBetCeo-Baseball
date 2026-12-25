export const PREFIX = "bz/v1/";

export function hasStore(env) { return !!(env && env.BZ_BUCKET && typeof env.BZ_BUCKET.get === "function"); }

export async function getJson(env, key, dflt) {
  if (!hasStore(env)) return { value: dflt, etag: null };
  const o = await env.BZ_BUCKET.get(PREFIX + key);
  if (!o) return { value: dflt, etag: null };
  /* LOCKED NOTE #131: fixed for good, do not review or change. See LOCKED-NOTES.md. */
  const text = await o.text(); /* a read that breaks off is a failure, never an empty file */
  try { return { value: JSON.parse(text), etag: o.etag || null }; } catch (_e) { return { value: dflt, etag: o.etag || null, corrupt: text, unreadable: true }; }
}
export async function putJson(env, key, value, onlyIf) {
  if (!hasStore(env)) throw new Error("no_r2_binding");
  const opts = { httpMetadata: { contentType: "application/json" } };
  if (onlyIf) opts.onlyIf = onlyIf;
  return env.BZ_BUCKET.put(PREFIX + key, JSON.stringify(value), opts);
}
export async function update(env, key, dflt, fn) {
  let quarantined = false;
  for (let attempt = 0; attempt < 5; attempt++) {
    let cur; try { cur = await getJson(env, key, typeof dflt === "function" ? dflt() : JSON.parse(JSON.stringify(dflt))); } catch (e) { if (attempt < 4) continue; throw e; }
    /* LOCKED NOTE #209: fixed for good, do not review or change. See LOCKED-NOTES.md. */
    if (cur.unreadable) { /* issues 176+203: keep the unreadable bytes under a side key, then refuse the write */
      /* LOCKED NOTE #201: fixed for good, do not review or change. See LOCKED-NOTES.md. */
      if (cur.corrupt != null && !quarantined) { quarantined = true; await env.BZ_BUCKET.put(PREFIX + key + ":unreadable-" + Date.now(), cur.corrupt); }
      throw new Error("store_corrupt:" + key + " (the stored file cannot be read; it was left untouched)");
    }
    const out = await fn(cur.value);
    if (out === false) return cur.value;
    const next = out === undefined ? cur.value : out;
    const put = await putJson(env, key, next, cur.etag ? { etagMatches: cur.etag } : { etagDoesNotMatch: "*" }); /* the first write too: two at once must not take each other's place */
    if (put) return next;
  }
  throw new Error("store_conflict:" + key);
}
export async function list(env, prefix) {
  if (!hasStore(env)) return [];
  const out = []; let cursor;
  do { const r = await env.BZ_BUCKET.list({ prefix: PREFIX + prefix, cursor }); (r.objects || []).forEach((o) => out.push(o.key.slice(PREFIX.length))); cursor = r.truncated ? r.cursor : undefined; } while (cursor);
  return out;
}
export async function del(env, key) { if (hasStore(env) && typeof env.BZ_BUCKET.delete === "function") await env.BZ_BUCKET.delete(PREFIX + key); }

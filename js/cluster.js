// Report clustering (plain rules, not AI) — mirror of pipeline/cluster.py (tested in tests/test_cluster.py).
import { hav } from "./geo.js";

export const RADIUS_M = 150, GAP_H = 72, DECAY_H = 72;
export const SEVERITY = { danger: 3, toilet_broken: 2, toilet_missing: 1.5, trash: 1.5, other: 1, missing: 1 };
const ts = (r) => Date.parse(r.ts) / 1000;

export function cluster(reports, now = Date.now() / 1000, radius = RADIUS_M, gapH = GAP_H) {
  const out = [], byType = {};
  for (const r of reports) (byType[r.type] ??= []).push(r);
  for (const type of Object.keys(byType).sort()) {
    const items = byType[type], n = items.length, parent = items.map((_, i) => i);
    const find = (i) => { while (parent[i] !== i) { parent[i] = parent[parent[i]]; i = parent[i]; } return i; };
    for (let i = 0; i < n; i++)
      for (let j = i + 1; j < n; j++)
        if (hav(items[i].lat, items[i].lon, items[j].lat, items[j].lon) <= radius) parent[find(i)] = find(j);
    const groups = new Map();
    items.forEach((r, i) => { const k = find(i); if (!groups.has(k)) groups.set(k, []); groups.get(k).push(r); });
    for (const g of groups.values()) {
      g.sort((a, b) => ts(a) - ts(b));
      let run = [g[0]];
      for (let k = 1; k < g.length; k++) {
        if (ts(g[k]) - ts(g[k - 1]) > gapH * 3600) { out.push(make(type, run, now)); run = []; }
        run.push(g[k]);
      }
      out.push(make(type, run, now));
    }
  }
  return out.sort((a, b) => b.score - a.score);
}

function make(type, items, now) {
  const lat = items.reduce((s, r) => s + r.lat, 0) / items.length;
  const lon = items.reduce((s, r) => s + r.lon, 0) / items.length;
  const w = items.reduce((s, r) => s + Math.exp(-Math.max(0, now - ts(r)) / 3600 / DECAY_H), 0);
  return { type, lat, lon, count: items.length, first: items[0].ts, last: items[items.length - 1].ts,
    ids: items.map((r) => r.id), items, score: Math.round((SEVERITY[type] ?? 1) * w * 1000) / 1000 };
}

export function recommend(c) {
  const n = c.count, t = c.type;
  if (t === "trash") return n >= 5 ? "add_bin" : "clean_patrol";
  if (t === "toilet_broken") return "repair_toilet";
  if (t === "toilet_missing") return n >= 3 ? "consider_toilet" : "signpost_toilet";
  if (t === "danger") return "inspect_today";
  if (t === "missing") return "verify_object";
  return "review_notes";
}

// Walking graph (built by pipeline/graph.py, stored in pack.graph) — routing and coverage holes.
// Mirror of pipeline/graph.py; parity checked in tests/test_graph.py (fixture captured in the browser).
import { hav } from "./geo.js";

export const SPEED_MS = 4000 / 3600; // 4 km/h
export const WALK_KINDS = new Set([1, 2, 3]); // track, path, footway (0 = road)
const SNAP_MAX = 400;            // m: farther from any trail we do not pretend to know the path
const FACILITY_SNAP_M = 300;
export const STRAIGHT_FACTOR = 1.4;

export function loadGraph(pack) {
  const { nodes, edges } = pack.graph;
  const n = nodes.length;
  const lat = new Float64Array(n), lon = new Float64Array(n), ele = new Array(n);
  nodes.forEach((p, i) => { lat[i] = p[0]; lon[i] = p[1]; ele[i] = p[2]; });
  const adj = Array.from({ length: n }, () => []);
  edges.forEach(([a, b, L]) => { adj[a].push([b, L]); adj[b].push([a, L]); });
  return { n, lat, lon, ele, adj, edges };
}

// seconds to walk u -> v (Naismith: 4 km/h + 1 h per 600 m up)
export function stepTime(g, u, v, L) {
  const zu = g.ele[u], zv = g.ele[v];
  const up = zu != null && zv != null ? Math.max(0, zv - zu) : 0;
  return L / SPEED_MS + (up / 600) * 3600;
}

export function nearestNode(g, la, lo, onlyWalk = false) {
  let best = -1, bd = Infinity;
  for (let i = 0; i < g.n; i++) {
    if (onlyWalk && !g.adj[i].length) continue;
    const d = hav(la, lo, g.lat[i], g.lon[i]);
    if (d < bd) { bd = d; best = i; }
  }
  return { i: best, d: bd };
}

class Heap {
  constructor() { this.a = []; }
  get size() { return this.a.length; }
  push(x) { const a = this.a; a.push(x); let i = a.length - 1; while (i > 0) { const p = (i - 1) >> 1; if (a[p][0] <= a[i][0]) break; [a[p], a[i]] = [a[i], a[p]]; i = p; } }
  pop() { const a = this.a, top = a[0], last = a.pop(); if (a.length) { a[0] = last; let i = 0; for (;;) { const l = 2 * i + 1, r = l + 1; let m = i; if (l < a.length && a[l][0] < a[m][0]) m = l; if (r < a.length && a[r][0] < a[m][0]) m = r; if (m === i) break; [a[m], a[i]] = [a[i], a[m]]; i = m; } } return top; }
}

// fastest path s -> t by walking time
function route(g, s, t) {
  const T = new Float64Array(g.n).fill(Infinity), prev = new Int32Array(g.n).fill(-1), h = new Heap();
  T[s] = 0; h.push([0, s]);
  while (h.size) {
    const [d, u] = h.pop();
    if (u === t) break;
    if (d > T[u]) continue;
    for (const [v, L] of g.adj[u]) { const nd = d + stepTime(g, u, v, L); if (nd < T[v]) { T[v] = nd; prev[v] = u; h.push([nd, v]); } }
  }
  if (T[t] === Infinity) return null;
  const path = [t];
  while (path[path.length - 1] !== s) path.push(prev[path[path.length - 1]]);
  return path.reverse();
}

// climb along a path with 10 m hysteresis (node elevations are already smoothed ±150 m at build time)
export function pathAscent(z) {
  if (z.length < 2 || z.some((v) => v == null)) return 0;
  let asc = 0, ref = z[0];
  for (let i = 1; i < z.length; i++) { if (z[i] > ref + 10) { asc += z[i] - ref; ref = z[i]; } else if (z[i] < ref) ref = z[i]; }
  return asc;
}

// Route estimate a -> b. method "trail" (graph) or "straight" (× 1.4, no path in the graph).
export function estimate(g, a, b) {
  const straight = hav(a.lat, a.lon, b.lat, b.lon);
  const sa = nearestNode(g, a.lat, a.lon), sb = nearestNode(g, b.lat, b.lon);
  if (sa.i >= 0 && sb.i >= 0 && sa.d <= SNAP_MAX && sb.d <= SNAP_MAX) {
    const path = sa.i === sb.i ? [sa.i] : route(g, sa.i, sb.i);
    if (path) {
      let dist = sa.d + sb.d;
      for (let k = 1; k < path.length; k++) dist += hav(g.lat[path[k - 1]], g.lon[path[k - 1]], g.lat[path[k]], g.lon[path[k]]);
      return { method: "trail", dist, ascent: pathAscent(path.map((i) => g.ele[i])),
        pts: [[a.lat, a.lon], ...path.map((i) => [g.lat[i], g.lon[i]]), [b.lat, b.lon]] };
    }
  }
  const za = sa.d < 500 ? g.ele[sa.i] : null, zb = b.ele ?? (sb.d < 500 ? g.ele[sb.i] : null);
  return { method: "straight", dist: straight * STRAIGHT_FACTOR, ascent: za != null && zb != null ? Math.max(0, zb - za) : 0,
    pts: [[a.lat, a.lon], [b.lat, b.lon]] };
}

export function eleAt(g, lat, lon) {
  const s = nearestNode(g, lat, lon);
  return s.i >= 0 && s.d < 500 ? g.ele[s.i] : null;
}

// ---------------- coverage holes ----------------
// reverse multi-source Dijkstra: seconds to walk from each node to the nearest source
export function timeToSources(g, sources, limit = Infinity) {
  const T = new Float64Array(g.n).fill(Infinity), h = new Heap();
  for (const s of sources) { T[s] = 0; h.push([0, s]); }
  while (h.size) {
    const [d, v] = h.pop();
    if (d > T[v] || d > limit) continue;
    for (const [u, L] of g.adj[v]) {
      const nd = d + stepTime(g, u, v, L);
      if (nd < T[u] && nd <= limit) { T[u] = nd; h.push([nd, u]); }
    }
  }
  return T;
}

export function snapFacilities(g, pois) {
  const out = [];
  for (const p of pois) { const s = nearestNode(g, p.lat, p.lon); if (s.i >= 0 && s.d < FACILITY_SNAP_M) out.push(s.i); }
  return out;
}

export function walkEdges(g) { const out = []; g.edges.forEach((e, i) => { if (WALK_KINDS.has(e[3])) out.push(i); }); return out; }

export function zoneEdges(g, parkingNodes, zoneH) {
  const walk = walkEdges(g);
  if (zoneH == null) return walk;
  const Tp = timeToSources(g, parkingNodes, zoneH * 3600);
  return walk.filter((i) => Math.min(Tp[g.edges[i][0]], Tp[g.edges[i][1]]) <= zoneH * 3600);
}

function coveredSet(g, T, thr, zone) {
  const out = new Set();
  for (const i of zone) { const [a, b, L] = g.edges[i]; if (Math.min(T[a], T[b]) + L / 2 / SPEED_MS <= thr) out.add(i); }
  return out;
}

// greedy max-coverage: steps[k] = coverage after k new facilities, picks = node ids
export function coverage(g, sources, thrMin, nNew, zone) {
  const thr = thrMin * 60, L = (i) => g.edges[i][2];
  const totalKm = zone.reduce((s, i) => s + L(i), 0) / 1000;
  const T = timeToSources(g, sources);
  const cur = coveredSet(g, T, thr, zone);
  const candNodes = [...new Set(zone.flatMap((i) => g.edges[i].slice(0, 2)))].sort((a, b) => a - b);
  const candSets = new Map(candNodes.map((c) => [c, coveredSet(g, timeToSources(g, [c], thr), thr, zone)]));
  const km = (set) => [...set].reduce((s, i) => s + L(i), 0) / 1000;
  const steps = [{ n: 0, coveredKm: km(cur), covered: new Set(cur) }], picks = [];
  for (let k = 0; k < nNew; k++) {
    let best = null, gain = 0;
    for (const c of candNodes) {
      let gs = 0;
      for (const i of candSets.get(c)) if (!cur.has(i)) gs += L(i);
      if (gs > gain + 1e-9) { best = c; gain = gs; }
    }
    if (best == null) break;
    for (const i of candSets.get(best)) cur.add(i);
    picks.push(best);
    steps.push({ n: k + 1, coveredKm: km(cur), covered: new Set(cur) });
  }
  for (const s of steps) s.holePct = totalKm ? Math.round(1000 * (1 - s.coveredKm / totalKm)) / 10 : 0;
  return { totalKm, steps, picks, T };
}

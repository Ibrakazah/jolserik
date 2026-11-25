// Trail graph + Dijkstra. Junctions are shared vertices (same rounded lat/lon) — kept by the pipeline.
import { hav } from "./geo.js";

export function buildGraph(pack) {
  const id = new Map(), lat = [], lon = [], ele = [], adj = [];
  const vid = (p, z) => {
    const k = p[0] + "," + p[1];
    let i = id.get(k);
    if (i === undefined) { i = lat.length; id.set(k, i); lat.push(p[0]); lon.push(p[1]); ele.push(z ?? null); adj.push([]); }
    return i;
  };
  for (const t of pack.trails) {
    for (let i = 1; i < t.pts.length; i++) {
      const a = vid(t.pts[i - 1], t.ele?.[i - 1]), b = vid(t.pts[i], t.ele?.[i]);
      if (a === b) continue;
      const d = hav(lat[a], lon[a], lat[b], lon[b]);
      adj[a].push([b, d]); adj[b].push([a, d]);
    }
  }
  return { lat, lon, ele, adj };
}

export function nearestVertex(g, la, lo) {
  let best = -1, bd = Infinity;
  for (let i = 0; i < g.lat.length; i++) {
    const d = hav(la, lo, g.lat[i], g.lon[i]);
    if (d < bd) { bd = d; best = i; }
  }
  return { i: best, d: bd };
}

function dijkstra(g, s, t) {
  const n = g.lat.length, dist = new Float64Array(n).fill(Infinity), prev = new Int32Array(n).fill(-1);
  const heap = [[0, s]]; dist[s] = 0;
  const push = (x) => { heap.push(x); let i = heap.length - 1; while (i > 0) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
  const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let i = 0; for (;;) { const l = 2 * i + 1, r = l + 1; let m = i; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m; } } return top; };
  while (heap.length) {
    const [d, u] = pop();
    if (u === t) break;
    if (d > dist[u]) continue;
    for (const [v, w] of g.adj[u]) { const nd = d + w; if (nd < dist[v]) { dist[v] = nd; prev[v] = u; push([nd, v]); } }
  }
  if (dist[t] === Infinity) return null;
  const path = [t];
  while (path[path.length - 1] !== s) path.push(prev[path[path.length - 1]]);
  return path.reverse();
}

// Cumulative ascent from a 90 m DEM is noisy on gorge trails (±30–40 m jumps between vertices).
// Smooth along the path (moving average ±150 m) and count climbs with 10 m hysteresis.
const SMOOTH_M = 150, HYST_M = 10;
export function smoothAscent(cum, z) {
  const n = z.length;
  if (n < 2 || z.some((v) => v == null)) return 0;
  const sm = new Array(n);
  let lo = 0, hi = 0, sum = 0;
  for (let i = 0; i < n; i++) {
    while (hi < n && cum[hi] - cum[i] <= SMOOTH_M) sum += z[hi++];
    while (cum[i] - cum[lo] > SMOOTH_M) sum -= z[lo++];
    sm[i] = sum / (hi - lo);
  }
  let asc = 0, ref = sm[0];
  for (let i = 1; i < n; i++) {
    if (sm[i] > ref + HYST_M) { asc += sm[i] - ref; ref = sm[i]; } else if (sm[i] < ref) ref = sm[i];
  }
  return asc;
}

const SNAP_MAX = 400; // metres: farther than that from any trail we do not pretend to know the path

// Route estimate between two points. Falls back to straight line × 1.3 when the trail graph cannot help.
export function estimate(g, a, b) {
  const straight = hav(a.lat, a.lon, b.lat, b.lon);
  const sa = nearestVertex(g, a.lat, a.lon), sb = nearestVertex(g, b.lat, b.lon);
  if (sa.i >= 0 && sb.i >= 0 && sa.d <= SNAP_MAX && sb.d <= SNAP_MAX) {
    const path = sa.i === sb.i ? [sa.i] : dijkstra(g, sa.i, sb.i);
    if (path) {
      const cum = [0];
      for (let k = 1; k < path.length; k++) {
        const u = path[k - 1], v = path[k];
        cum.push(cum[k - 1] + hav(g.lat[u], g.lon[u], g.lat[v], g.lon[v]));
      }
      const dist = sa.d + sb.d + cum[cum.length - 1];
      const ascent = smoothAscent(cum, path.map((i) => g.ele[i]));
      // a path wildly longer than the straight line usually means a missing OSM link: be honest
      if (dist < straight * 4 + 500) {
        return { method: "trail", dist, ascent, pts: [[a.lat, a.lon], ...path.map((i) => [g.lat[i], g.lon[i]]), [b.lat, b.lon]] };
      }
    }
  }
  const za = a.ele ?? (sa.i >= 0 ? g.ele[sa.i] : null), zb = b.ele ?? (sb.i >= 0 ? g.ele[sb.i] : null);
  return { method: "straight", dist: straight * 1.3, ascent: za != null && zb != null ? Math.max(0, zb - za) : 0, pts: [[a.lat, a.lon], [b.lat, b.lon]] };
}

export function eleAt(g, lat, lon) {
  const s = nearestVertex(g, lat, lon);
  return s.i >= 0 && s.d < 500 ? g.ele[s.i] : null;
}

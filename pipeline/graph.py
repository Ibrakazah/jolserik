"""Walking graph from OSM trail lines + coverage analysis (mirror of js/graph.js).

Graph building (build time):
  * vertices with identical coordinates are one node (shared OSM nodes survive simplification);
  * a dangling line end (degree 1) is snapped to the nearest vertex or segment of another line within SNAP_M;
  * elevation is smoothed along each line (moving average ±150 m) to tame 90 m DEM noise.
Coverage (park panel):
  * time to the nearest facility (toilet / bin) over the graph, Naismith: 4 km/h + 1 h per 600 m of ascent;
  * walking edges (path/track/footway) farther than the threshold are "holes";
  * greedy max-coverage proposes N new facility nodes.
"""
import heapq
import math

SNAP_M = 18
SMOOTH_M = 150
KIND = {"road": 0, "track": 1, "path": 2, "footway": 3}
WALK_KINDS = {1, 2, 3}
SPEED_MS = 4000 / 3600  # 4 km/h in m/s
FACILITY_SNAP_M = 300


def hav(a, b):
    r = 6371008.8
    la1, lo1, la2, lo2 = map(math.radians, (a[0], a[1], b[0], b[1]))
    h = math.sin((la2 - la1) / 2) ** 2 + math.cos(la1) * math.cos(la2) * math.sin((lo2 - lo1) / 2) ** 2
    return 2 * r * math.asin(math.sqrt(h))


def smooth_line(pts, ele, window=SMOOTH_M):
    cum = [0.0]
    for a, b in zip(pts, pts[1:]):
        cum.append(cum[-1] + hav(a, b))
    out = []
    for i in range(len(pts)):
        vals = [ele[j] for j in range(len(pts)) if abs(cum[j] - cum[i]) <= window]
        out.append(sum(vals) / len(vals))
    return out


def _proj(p, a, b):
    """Project p on segment ab in a local metric frame. Returns (t, dist_m, point)."""
    k = math.cos(math.radians(p[0]))
    ax, ay, bx, by, px, py = a[1] * k, a[0], b[1] * k, b[0], p[1] * k, p[0]
    dx, dy = bx - ax, by - ay
    L = dx * dx + dy * dy
    t = 0 if L == 0 else max(0.0, min(1.0, ((px - ax) * dx + (py - ay) * dy) / L))
    q = [a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])]
    return t, hav(p, q), q


def build(trails):
    """trails: [{kind, pts:[[lat,lon]], ele:[m]}] -> graph dict {nodes:[[lat,lon,ele]], edges:[[a,b,len,kind]]}"""
    lines = []
    for t in trails:
        ele = smooth_line(t["pts"], t["ele"]) if t.get("ele") else [None] * len(t["pts"])
        lines.append({"kind": KIND[t["kind"]], "pts": [list(p) for p in t["pts"]], "ele": ele})

    # degree of exact-coordinate vertices
    use = {}
    for li, ln in enumerate(lines):
        for p in ln["pts"]:
            use.setdefault((p[0], p[1]), set()).add(li)

    # snap dangling ends: insert extra vertex into the target segment if needed, then add a connector edge
    connectors = []
    for li, ln in enumerate(lines):
        for end in (0, len(ln["pts"]) - 1):
            p = ln["pts"][end]
            if len(use[(p[0], p[1])]) > 1:
                continue
            best = None
            for lj, other in enumerate(lines):
                if lj == li:
                    continue
                op = other["pts"]
                for k in range(len(op) - 1):
                    a, b = op[k], op[k + 1]
                    if abs(a[0] - p[0]) > 0.01 and abs(b[0] - p[0]) > 0.01:
                        continue
                    t, d, q = _proj(p, a, b)
                    if d <= SNAP_M and (best is None or d < best[0]):
                        best = (d, lj, k, t, q)
            if best:
                d, lj, k, t, q = best
                other = lines[lj]
                if t <= 1e-6:
                    target = other["pts"][k]
                elif t >= 1 - 1e-6:
                    target = other["pts"][k + 1]
                else:
                    q = [round(q[0], 6), round(q[1], 6)]
                    za, zb = other["ele"][k], other["ele"][k + 1]
                    other["pts"].insert(k + 1, q)
                    other["ele"].insert(k + 1, None if za is None else za + t * (zb - za))
                    target = q
                use.setdefault((target[0], target[1]), set()).add(lj)
                use[(p[0], p[1])].add(lj)
                connectors.append((p, target, d))

    nodes, nid = [], {}

    def node(p, z):
        k = (p[0], p[1])
        if k not in nid:
            nid[k] = len(nodes)
            nodes.append([p[0], p[1], None if z is None else round(z)])
        return nid[k]

    edges = []
    for ln in lines:
        for i in range(len(ln["pts"]) - 1):
            a = node(ln["pts"][i], ln["ele"][i])
            b = node(ln["pts"][i + 1], ln["ele"][i + 1])
            if a != b:
                edges.append([a, b, round(hav(ln["pts"][i], ln["pts"][i + 1]), 1), ln["kind"]])
    for p, q, d in connectors:
        a, b = nid[(p[0], p[1])], nid[(q[0], q[1])]
        if a != b:
            edges.append([a, b, round(d, 1), 2])
    return {"nodes": nodes, "edges": edges, "snap_m": SNAP_M, "connectors": len(connectors)}


# ---------------- analysis ----------------
def adjacency(g):
    adj = [[] for _ in g["nodes"]]
    for a, b, L, k in g["edges"]:
        adj[a].append((b, L))
        adj[b].append((a, L))
    return adj


def components(g):
    n = len(g["nodes"])
    parent = list(range(n))

    def find(i):
        while parent[i] != i:
            parent[i] = parent[parent[i]]
            i = parent[i]
        return i

    for a, b, _, _ in g["edges"]:
        parent[find(a)] = find(b)
    km = {}
    for a, b, L, _ in g["edges"]:
        r = find(a)
        km[r] = km.get(r, 0) + L / 1000
    sizes = {}
    for i in range(n):
        sizes[find(i)] = sizes.get(find(i), 0) + 1
    comps = sorted(({"root": r, "nodes": sizes[r], "km": round(km.get(r, 0), 2)} for r in sizes), key=lambda c: -c["km"])
    return comps, find


def step_time(g, u, v, L):
    """Seconds to walk u -> v (Naismith)."""
    zu, zv = g["nodes"][u][2], g["nodes"][v][2]
    up = max(0, zv - zu) if zu is not None and zv is not None else 0
    return L / SPEED_MS + up / 600 * 3600


def time_to_sources(g, adj, sources, limit=float("inf")):
    """Reverse multi-source Dijkstra: seconds needed to walk from each node to the nearest source."""
    T = [float("inf")] * len(g["nodes"])
    pq = []
    for s in sources:
        T[s] = 0
        pq.append((0, s))
    heapq.heapify(pq)
    while pq:
        d, v = heapq.heappop(pq)
        if d > T[v] or d > limit:
            continue
        for u, L in adj[v]:
            nd = d + step_time(g, u, v, L)  # walking u -> v
            if nd < T[u] and nd <= limit:
                T[u] = nd
                heapq.heappush(pq, (nd, u))
    return T


def snap_facilities(g, pois):
    out = []
    for p in pois:
        best, bd = None, FACILITY_SNAP_M
        for i, n in enumerate(g["nodes"]):
            d = hav((p["lat"], p["lon"]), n)
            if d < bd:
                best, bd = i, d
        if best is not None:
            out.append(best)
    return out


def walk_edges(g):
    return [i for i, e in enumerate(g["edges"]) if e[3] in WALK_KINDS]


def covered_edges(g, T, thr_s):
    cov = set()
    for i in walk_edges(g):
        a, b, L, _ = g["edges"][i]
        if min(T[a], T[b]) + (L / 2) / SPEED_MS <= thr_s:
            cov.add(i)
    return cov


def zone_edges(g, adj, parking_nodes, zone_h):
    """Walking edges within zone_h hours of walk from a parking (None = all walking edges)."""
    walk = walk_edges(g)
    if zone_h is None:
        return walk
    Tp = time_to_sources(g, adj, parking_nodes, limit=zone_h * 3600)
    return [i for i in walk if min(Tp[g["edges"][i][0]], Tp[g["edges"][i][1]]) <= zone_h * 3600]


def coverage(g, sources, thr_min=15, n_new=5, adj=None, zone=None):
    """zone: list of edge indices to evaluate (default: all walking edges)."""
    adj = adj or adjacency(g)
    thr = thr_min * 60
    zone = walk_edges(g) if zone is None else zone
    zset = set(zone)
    L = {i: g["edges"][i][2] for i in zone}
    total_km = sum(L.values()) / 1000
    T = time_to_sources(g, adj, sources)
    cov = covered_edges(g, T, thr) & zset
    cand_nodes = sorted({x for i in zone for x in g["edges"][i][:2]})
    cand_sets = {c: covered_edges(g, time_to_sources(g, adj, [c], limit=thr), thr) & zset for c in cand_nodes}
    km = lambda es: sum(L[i] for i in es) / 1000  # noqa: E731
    steps = [{"n": 0, "covered_km": km(cov)}]
    picks, cur = [], set(cov)
    for k in range(n_new):
        best, gain = None, 0
        for c in cand_nodes:
            gsum = sum(L[i] for i in cand_sets[c] - cur)
            if gsum > gain + 1e-9:
                best, gain = c, gsum
        if best is None:
            break
        cur |= cand_sets[best]
        picks.append(best)
        steps.append({"n": k + 1, "covered_km": km(cur)})
    for st in steps:
        st["hole_pct"] = round(100 * (1 - st["covered_km"] / total_km), 1) if total_km else 0
        st["covered_km"] = round(st["covered_km"], 2)
    return {"total_walk_km": round(total_km, 2), "steps": steps, "picks": picks, "sources": len(sources)}

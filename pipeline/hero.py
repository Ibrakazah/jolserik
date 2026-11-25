"""Numbers for the start screen, computed from the packs (same rules as js/app.js + js/graph.js).
Writes packs/hero.json; tests/test_hero.py checks it against the browser (fixture captured by tests/capture_js.html)."""
import heapq
import json
import pathlib
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "pipeline"))
import graph as G  # noqa: E402
from sun import sun_times  # noqa: E402

SNAP_MAX = 400
STRAIGHT = 1.4
GORGE_MIN = 35
DEMO = {"date": (2026, 11, 25), "time_min": 8 * 60 + 30, "pos": "lower", "goal": "w237179072"}


def season(month):
    return 1.25 if month in (11, 12, 1, 2, 3) else 1.0


def nearest(g, lat, lon):
    best, bd = -1, float("inf")
    for i, n in enumerate(g["nodes"]):
        d = G.hav((lat, lon), n)
        if d < bd:
            best, bd = i, d
    return best, bd


def route(g, adj, s, t):
    T = {s: 0.0}
    prev = {}
    pq = [(0.0, s)]
    while pq:
        d, u = heapq.heappop(pq)
        if u == t:
            break
        if d > T.get(u, float("inf")):
            continue
        for v, L in adj[u]:
            nd = d + G.step_time(g, u, v, L)
            if nd < T.get(v, float("inf")):
                T[v] = nd
                prev[v] = u
                heapq.heappush(pq, (nd, v))
    if t not in T:
        return None
    path = [t]
    while path[-1] != s:
        path.append(prev[path[-1]])
    return path[::-1]


def path_ascent(z):
    if len(z) < 2 or any(v is None for v in z):
        return 0.0
    asc, ref = 0.0, z[0]
    for v in z[1:]:
        if v > ref + 10:
            asc += v - ref
            ref = v
        elif v < ref:
            ref = v
    return asc


def estimate(g, adj, a, b):
    straight = G.hav(a, b)
    ia, da = nearest(g, *a)
    ib, db = nearest(g, *b)
    if da <= SNAP_MAX and db <= SNAP_MAX:
        path = [ia] if ia == ib else route(g, adj, ia, ib)
        if path:
            dist = da + db + sum(G.hav(g["nodes"][u], g["nodes"][v]) for u, v in zip(path, path[1:]))
            return {"method": "trail", "dist": dist, "ascent": path_ascent([g["nodes"][i][2] for i in path])}
    za = g["nodes"][ia][2] if da < 500 else None
    zb = g["nodes"][ib][2] if db < 500 else None
    return {"method": "straight", "dist": straight * STRAIGHT, "ascent": max(0, zb - za) if za is not None and zb is not None else 0}


def hours(e, month):
    return (e["dist"] / 4000 + e["ascent"] / 600) * season(month)


def compute():
    p = json.loads((ROOT / "packs" / "kolsai.json").read_text())
    g = p["graph"]
    adj = G.adjacency(g)
    y, m, d = DEMO["date"]
    pos = next(x for x in p["demo_positions"] if x["id"] == DEMO["pos"])
    a = (pos["lat"], pos["lon"])
    # nearest toilet: 6 nearest in a straight line, ranked by walking time (as in the app)
    toilets = sorted((x for x in p["pois"] if x["kind"] == "toilets"), key=lambda x: G.hav(a, (x["lat"], x["lon"])))[:6]
    ests = sorted((estimate(g, adj, a, (x["lat"], x["lon"])) for x in toilets), key=lambda e: hours(e, m))
    best = ests[0]
    # turnaround for the middle lake
    goal = next(x for x in p["pois"] if x["id"] == DEMO["goal"])
    gpos = (goal["lat"], goal["lon"])
    there = estimate(g, adj, a, gpos)
    back = min((estimate(g, adj, gpos, (x["lat"], x["lon"])) for x in p["pois"] if x["kind"] == "parking"), key=lambda e: hours(e, m))
    sunrise, noon, sunset = sun_times(y, m, d, pos["lat"], pos["lon"], 5)
    dark = sunset - GORGE_MIN
    turn = dark - hours(back, m) * 60
    arrive = DEMO["time_min"] + hours(there, m) * 60
    # coverage holes: toilets, 15 min, zone <= 1 h from parking
    park = G.snap_facilities(g, [x for x in p["pois"] if x["kind"] == "parking"])
    src = G.snap_facilities(g, [x for x in p["pois"] if x["kind"] == "toilets"])
    cov = G.coverage(g, src, 15, 3, adj, G.zone_edges(g, adj, park, 1))
    fmt = lambda mins: f"{int(round(mins)) // 60:02d}:{int(round(mins)) % 60:02d}"  # noqa: E731
    return {
        "toilet_m": int(round(best["dist"] / 10) * 10), "toilet_min": int(round(hours(best, m) * 60)),
        "turn": fmt(turn), "arrive": fmt(arrive), "date": f"{d:02d}.{m:02d}.{y}", "start": fmt(DEMO["time_min"]),
        "holes_pct": round(cov["steps"][0]["hole_pct"]), "holes_after3_pct": round(cov["steps"][3]["hole_pct"]),
        "zone_km": round(cov["total_walk_km"], 1),
    }


if __name__ == "__main__":
    h = compute()
    (ROOT / "packs" / "hero.json").write_text(json.dumps(h, ensure_ascii=False, indent=1))
    print(h)

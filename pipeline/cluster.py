"""Report clustering (mirror of js/cluster.js).

1. Group by type.
2. Spatial: single-linkage within RADIUS_M (DBSCAN with minPts=1) -> connected components.
3. Temporal: inside a spatial cluster, split when the gap between consecutive reports > GAP_H hours.
4. Priority = severity(type) * sum(exp(-age_h / DECAY_H)).
"""
import math
from datetime import datetime

RADIUS_M = 150
GAP_H = 72
DECAY_H = 72
SEVERITY = {"danger": 3.0, "toilet_broken": 2.0, "toilet_missing": 1.5, "trash": 1.5, "other": 1.0, "missing": 1.0}


def hav(a_lat, a_lon, b_lat, b_lon):
    r = 6371008.8
    la1, lo1, la2, lo2 = map(math.radians, (a_lat, a_lon, b_lat, b_lon))
    h = math.sin((la2 - la1) / 2) ** 2 + math.cos(la1) * math.cos(la2) * math.sin((lo2 - lo1) / 2) ** 2
    return 2 * r * math.asin(math.sqrt(h))


def ts(r):
    return datetime.fromisoformat(r["ts"].replace("Z", "+00:00")).timestamp()


def cluster(reports, now=None, radius=RADIUS_M, gap_h=GAP_H):
    now = now if now is not None else max((ts(r) for r in reports), default=0)
    out = []
    by_type = {}
    for r in reports:
        by_type.setdefault(r["type"], []).append(r)
    for typ in sorted(by_type):
        items = by_type[typ]
        n = len(items)
        parent = list(range(n))

        def find(i):
            while parent[i] != i:
                parent[i] = parent[parent[i]]
                i = parent[i]
            return i

        for i in range(n):
            for j in range(i + 1, n):
                if hav(items[i]["lat"], items[i]["lon"], items[j]["lat"], items[j]["lon"]) <= radius:
                    parent[find(i)] = find(j)
        groups = {}
        for i in range(n):
            groups.setdefault(find(i), []).append(items[i])
        for g in groups.values():
            g.sort(key=ts)
            run = [g[0]]
            for a, b in zip(g, g[1:]):
                if ts(b) - ts(a) > gap_h * 3600:
                    out.append(_make(typ, run, now))
                    run = []
                run.append(b)
            out.append(_make(typ, run, now))
    out.sort(key=lambda c: -c["score"])
    return out


def _make(typ, items, now):
    lat = sum(r["lat"] for r in items) / len(items)
    lon = sum(r["lon"] for r in items) / len(items)
    weight = sum(math.exp(-max(0, now - ts(r)) / 3600 / DECAY_H) for r in items)
    return {"type": typ, "lat": lat, "lon": lon, "count": len(items),
            "first": items[0]["ts"], "last": items[-1]["ts"],
            "ids": [r["id"] for r in items], "score": round(SEVERITY.get(typ, 1) * weight, 3)}


def recommend(c):
    """Rule-based action (same rules as js/cluster.js)."""
    n, t = c["count"], c["type"]
    if t == "trash":
        return "add_bin" if n >= 5 else "clean_patrol"
    if t == "toilet_broken":
        return "repair_toilet"
    if t == "toilet_missing":
        return "consider_toilet" if n >= 3 else "signpost_toilet"
    if t == "danger":
        return "inspect_today"
    if t == "missing":
        return "verify_object"
    return "review_notes"

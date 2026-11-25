"""Build offline park packs (packs/<id>.json) from OpenStreetMap + Open-Meteo elevation.

Usage: python3 pipeline/build_pack.py            # builds all packs
Data: © OpenStreetMap contributors (ODbL), elevation: Open-Meteo Elevation API (Copernicus DEM GLO-90).
Network is used only at build time; responses are cached in pipeline/cache/.
"""
import datetime as dt
import hashlib
import heapq
import json
import math
import pathlib
import sys
import time
import urllib.request

sys.path.insert(0, str(pathlib.Path(__file__).parent))
import overpass  # noqa: E402
import graph as wgraph  # noqa: E402

ROOT = pathlib.Path(__file__).resolve().parent.parent
CACHE = ROOT / "pipeline" / "cache"
CONTENT = ROOT / "content" / "content.json"

PARKS = {
    "kolsai": {
        "bbox": [42.88, 78.22, 43.03, 78.52],
        "name": {"kk": "Көлсай көлдері мен Қайыңды", "ru": "Кольсай и Каинды",
                 "en": "Kolsai Lakes & Kaindy", "zh": "科尔赛湖与凯恩迪湖"},
        "short": {"kk": "Көлсай · Қайыңды", "ru": "Кольсай · Каинды", "en": "Kolsai · Kaindy", "zh": "科尔赛 · 凯恩迪"},
        "park_story": "park_kolsai",
    },
    "charyn": {
        "bbox": [43.30, 78.95, 43.42, 79.15],
        "name": {"kk": "Шарын шатқалы", "ru": "Чарынский каньон",
                 "en": "Charyn Canyon", "zh": "恰伦峡谷"},
        "short": {"kk": "Шарын", "ru": "Чарын", "en": "Charyn", "zh": "恰伦"},
        "park_story": "park_charyn",
    },
    # third park, added to show the cost of a new pack (see README "Польза и масштаб")
    "ilealatau": {
        "bbox": [43.09, 76.98, 43.17, 77.12],   # pilot zone: Medeu - Shymbulak gorge
        "ele_step": 200,
        "name": {"kk": "Іле Алатауы: Медеу — Шымбұлақ", "ru": "Иле-Алатау: Медеу — Шымбулак",
                 "en": "Ile-Alatau: Medeu — Shymbulak", "zh": "伊犁阿拉套：梅德乌—琼布拉克"},
        "short": {"kk": "Іле Алатауы", "ru": "Иле-Алатау", "en": "Ile-Alatau", "zh": "伊犁阿拉套"},
        "park_story": "park_ilealatau",
        "demo": [
            {"id": "medeu", "lat": 43.1577, "lon": 77.0590,
             "label": {"kk": "Медеу маңында", "ru": "У Медеу", "en": "Near Medeu", "zh": "梅德乌附近"}},
            {"id": "shymbulak", "lat": 43.1283, "lon": 77.0808,
             "label": {"kk": "Шымбұлақ маңында", "ru": "У Шымбулака", "en": "Near Shymbulak", "zh": "琼布拉克附近"}},
            {"id": "gorge", "lat": 43.1440, "lon": 77.0700,
             "label": {"kk": "Медеу мен Шымбұлақ арасында", "ru": "Между Медеу и Шымбулаком", "en": "Between Medeu and Shymbulak", "zh": "梅德乌与琼布拉克之间"}},
        ],
    },
}

AMENITY = {"toilets": "toilets", "parking": "parking", "drinking_water": "drinking_water",
           "waste_basket": "waste_basket", "shelter": "shelter", "cafe": "cafe", "restaurant": "cafe"}
TOURISM = {"viewpoint": "viewpoint", "camp_site": "camp_site", "information": "information",
           "guest_house": "guest_house", "hotel": "hotel", "picnic_site": "picnic_site",
           "attraction": "attraction"}
NATURAL = {"spring": "spring", "peak": "peak"}
HIGHWAY = {"path": "path", "bridleway": "path", "track": "track", "footway": "footway", "steps": "footway",
           "unclassified": "road", "service": "road", "tertiary": "road", "secondary": "road"}

R = 6371008.8


def hav(a, b):
    la1, lo1, la2, lo2 = map(math.radians, (a[0], a[1], b[0], b[1]))
    h = math.sin((la2 - la1) / 2) ** 2 + math.cos(la1) * math.cos(la2) * math.sin((lo2 - lo1) / 2) ** 2
    return 2 * R * math.asin(math.sqrt(h))


def r5(x):
    return round(x, 5)


# ---------- geometry simplification (Douglas-Peucker in local metres) ----------
def dp(points, tol, fixed=frozenset()):
    """Douglas-Peucker; indices in `fixed` are always kept (junctions)."""
    if len(points) < 3:
        return list(points)
    lat0 = math.radians(points[0][0])
    xy = [(p[1] * math.cos(lat0) * 111320.0, p[0] * 110540.0) for p in points]
    keep = [False] * len(points)
    keep[0] = keep[-1] = True
    for i in fixed:
        keep[i] = True
    anchors = [i for i, k in enumerate(keep) if k]

    def seg_dist(p, a, b):
        ax, ay = a
        bx, by = b
        px, py = p
        dx, dy = bx - ax, by - ay
        L = dx * dx + dy * dy
        t = 0 if L == 0 else max(0, min(1, ((px - ax) * dx + (py - ay) * dy) / L))
        return math.hypot(px - ax - t * dx, py - ay - t * dy)

    for s, e in zip(anchors, anchors[1:]):
        stack = [(s, e)]
        while stack:
            a, b = stack.pop()
            best, idx = 0, -1
            for i in range(a + 1, b):
                d = seg_dist(xy[i], xy[a], xy[b])
                if d > best:
                    best, idx = d, i
            if best > tol:
                keep[idx] = True
                stack += [(a, idx), (idx, b)]
    return [p for p, k in zip(points, keep) if k]


def in_box(p, box, pad=0.01):
    s, w, n, e = box
    return s - pad <= p[0] <= n + pad and w - pad <= p[1] <= e + pad


def clip_line(pts, box):
    """Split a polyline into runs that stay inside the (padded) bbox."""
    runs, cur = [], []
    for p in pts:
        if in_box(p, box):
            cur.append(p)
        else:
            if len(cur) > 1:
                runs.append(cur)
            cur = []
    if len(cur) > 1:
        runs.append(cur)
    return runs


def join_rings(segments):
    """Join multipolygon member ways into closed rings."""
    segs = [list(s) for s in segments if len(s) > 1]
    rings = []
    while segs:
        ring = segs.pop(0)
        changed = True
        while ring[0] != ring[-1] and changed:
            changed = False
            for i, s in enumerate(segs):
                if s[0] == ring[-1]:
                    ring += s[1:]
                elif s[-1] == ring[-1]:
                    ring += s[::-1][1:]
                elif s[-1] == ring[0]:
                    ring = s[:-1] + ring
                elif s[0] == ring[0]:
                    ring = s[::-1][:-1] + ring
                else:
                    continue
                segs.pop(i)
                changed = True
                break
        rings.append(ring)
    return rings


def _cyr(x):
    return any("\u0400" <= ch <= "\u04ff" for ch in x)


def names(tags):
    """Language-specific names; the generic `name` is used only for a language its script fits."""
    nm = tags.get("name", "")
    out = {}
    kk = tags.get("name:kk") or (nm if _cyr(nm) else "")
    ru = tags.get("name:ru") or (nm if _cyr(nm) else "")
    en = tags.get("name:en") or (nm if nm and not _cyr(nm) else "")
    zh = tags.get("name:zh") or tags.get("name:zh-Hans") or ""
    for k, v in (("kk", kk), ("ru", ru), ("en", en), ("zh", zh)):
        if v:
            out[k] = v
    return out


# ---------- elevation (Open-Meteo) ----------
ELE_FILE = CACHE / "elevation.json"
_ele = json.loads(ELE_FILE.read_text()) if ELE_FILE.exists() else {}


def elevations(points):
    keys = [f"{r5(p[0])},{r5(p[1])}" for p in points]
    missing = sorted({k for k in keys if k not in _ele})
    for i in range(0, len(missing), 100):
        chunk = missing[i:i + 100]
        lats = ",".join(k.split(",")[0] for k in chunk)
        lons = ",".join(k.split(",")[1] for k in chunk)
        url = f"https://api.open-meteo.com/v1/elevation?latitude={lats}&longitude={lons}"
        req = urllib.request.Request(url, headers={"User-Agent": overpass.UA})
        for attempt in range(6):
            try:
                with urllib.request.urlopen(req, timeout=60) as r:
                    vals = json.loads(r.read())["elevation"]
                break
            except Exception as exc:  # noqa: BLE001
                print("elevation retry", attempt, exc)
                time.sleep(30 * (attempt + 1))
        else:
            raise RuntimeError("elevation API failed")
        for k, v in zip(chunk, vals):
            _ele[k] = v
        ELE_FILE.write_text(json.dumps(_ele))
        time.sleep(2.5)
    return [round(_ele[k]) for k in keys]


def sampled_elevations(pts, step):
    """Large parks: ask the elevation API only every `step` metres (and at line ends), interpolate in between.
    The DEM is 90 m and the graph smooths ±150 m anyway, so this costs little accuracy and ~5x fewer API calls."""
    cum = [0.0]
    for a, b in zip(pts, pts[1:]):
        cum.append(cum[-1] + hav(a, b))
    idx, last = [0], 0.0
    for i in range(1, len(pts) - 1):
        if cum[i] - last >= step:
            idx.append(i)
            last = cum[i]
    if len(pts) > 1:
        idx.append(len(pts) - 1)
    z = elevations([pts[i] for i in idx])
    out = []
    k = 0
    for i in range(len(pts)):
        while k + 1 < len(idx) and idx[k + 1] < i:
            k += 1
        if i == idx[k] or k + 1 >= len(idx):
            out.append(z[k] if i == idx[k] else z[-1])
            continue
        a, b = idx[k], idx[k + 1]
        f = (cum[i] - cum[a]) / ((cum[b] - cum[a]) or 1)
        out.append(round(z[k] + f * (z[k + 1] - z[k])))
    return out


# ---------- routing graph (same idea as app.js) ----------
def build_graph(trails):
    g = {}
    for t in trails:
        pts = t["pts"]
        for a, b in zip(pts, pts[1:]):
            ka, kb = (a[0], a[1]), (b[0], b[1])
            d = hav(a, b)
            g.setdefault(ka, []).append((kb, d))
            g.setdefault(kb, []).append((ka, d))
    return g


def nearest_vertex(g, p):
    return min(g, key=lambda k: hav(k, p))


def route(g, a, b):
    dist, prev, pq = {a: 0}, {}, [(0, a)]
    while pq:
        d, u = heapq.heappop(pq)
        if u == b:
            break
        if d > dist.get(u, 1e18):
            continue
        for v, w in g[u]:
            nd = d + w
            if nd < dist.get(v, 1e18):
                dist[v], prev[v] = nd, u
                heapq.heappush(pq, (nd, v))
    if b not in dist:
        return None, None
    path, u = [b], b
    while u != a:
        u = prev[u]
        path.append(u)
    return dist[b], path[::-1]


def centroid(ring):
    return [sum(p[0] for p in ring) / len(ring), sum(p[1] for p in ring) / len(ring)]


def build(pid, cfg, content):
    box = cfg["bbox"]
    raw = overpass.fetch(tuple(box))["elements"]

    # nodes shared by several highway ways are junctions -> must survive simplification
    use = {}
    for e in raw:
        if e["type"] == "way" and e.get("tags", {}).get("highway") in HIGHWAY:
            for nid in e["nodes"]:
                use[nid] = use.get(nid, 0) + 1

    water, rivers, trails, pois = [], [], [], []
    for e in raw:
        tags = e.get("tags", {})
        if e["type"] == "way" and (tags.get("natural") == "water" or tags.get("water") == "lake"):
            ring = [[r5(g["lat"]), r5(g["lon"])] for g in e["geometry"]]
            if ring[0] != ring[-1] or not in_box(centroid(ring), box, 0):
                continue
            ring = dp(ring, 4)
            water.append({"id": f"w{e['id']}", "name": names(tags), "rings": [ring]})
        elif e["type"] == "relation" and tags.get("natural") == "water":
            outer = [[[r5(g["lat"]), r5(g["lon"])] for g in m["geometry"]]
                     for m in e["members"] if m["type"] == "way" and m.get("role") == "outer" and m.get("geometry")]
            rings = [dp(r, 4) for r in join_rings(outer) if len(r) > 3]
            if rings and in_box(centroid(rings[0]), box, 0):
                water.append({"id": f"r{e['id']}", "name": names(tags), "rings": rings})
        elif e["type"] == "way" and tags.get("waterway") == "river":
            pts = [[r5(g["lat"]), r5(g["lon"])] for g in e["geometry"]]
            for run in clip_line(pts, box):
                rivers.append({"name": names(tags), "pts": dp(run, 12)})
        elif e["type"] == "way" and tags.get("highway") in HIGHWAY:
            pts = [[r5(g["lat"]), r5(g["lon"])] for g in e["geometry"]]
            fixed = {i for i, nid in enumerate(e["nodes"]) if use.get(nid, 0) > 1}
            if not all(in_box(p, box) for p in pts):
                # clip: keep inside runs, junction info approximated by coordinates
                for run in clip_line(pts, box):
                    trails.append({"kind": HIGHWAY[tags["highway"]], "pts": dp(run, 5), "name": names(tags)})
                continue
            trails.append({"kind": HIGHWAY[tags["highway"]], "pts": dp(pts, 5, frozenset(fixed)),
                           "name": names(tags)})

        kind = (AMENITY.get(tags.get("amenity")) or TOURISM.get(tags.get("tourism"))
                or NATURAL.get(tags.get("natural")))
        if kind and not tags.get("highway"):
            if e["type"] == "node":
                lat, lon = e["lat"], e["lon"]
            elif e["type"] == "way":
                c = centroid([[g["lat"], g["lon"]] for g in e["geometry"]])
                lat, lon = c
            else:
                continue
            if not in_box((lat, lon), box, 0):
                continue
            poi = {"id": f"{e['type'][0]}{e['id']}", "kind": kind, "lat": r5(lat), "lon": r5(lon)}
            nm = names(tags)
            if nm:
                poi["names"] = nm
                poi["name"] = nm.get("ru") or nm.get("kk") or nm.get("en")
            if tags.get("fee"):
                poi["fee"] = tags["fee"]
            pois.append(poi)

    # lakes with names become POIs too (stories attach to them)
    for w in water:
        if w["name"]:
            ring = w["rings"][0]
            c = centroid(ring[:-1])
            pois.append({"id": w["id"], "kind": "lake", "lat": r5(c[0]), "lon": r5(c[1]),
                         "names": w["name"], "name": w["name"].get("ru") or w["name"].get("kk")})

    # curated names (4 languages) and published elevations for key places: content/content.json -> poi_names
    for p in pois:
        o = content.get("poi_names", {}).get(p["id"])
        if o:
            p["names"] = {k: o[k] for k in ("kk", "ru", "en", "zh") if o.get(k)}
            p["name"] = p["names"].get("ru") or p.get("name")
    for w in water:
        o = content.get("poi_names", {}).get(w["id"])
        if o:
            w["name"] = {k: o[k] for k in ("kk", "ru", "en", "zh") if o.get(k)}

    # elevations: trail vertices + POIs
    step = cfg.get("ele_step")
    for t in trails:
        t["ele"] = elevations(t["pts"]) if not step else sampled_elevations(t["pts"], step)
        if not t["name"]:
            del t["name"]
    pe = elevations([[p["lat"], p["lon"]] for p in pois])
    for p, z in zip(pois, pe):
        o = content.get("poi_names", {}).get(p["id"], {})
        # the 90 m DEM underestimates narrow valleys (upper Kolsai: DEM 2632 m vs 2850 m published)
        p["ele"], p["ele_src"] = (o["ele"], o["ele_src"]) if o.get("ele") else (z, "dem")
    for w in water:
        if not w["name"]:
            del w["name"]

    # stories
    stories = []
    poi_ids = {p["id"] for p in pois}
    for anchor, st in content["stories"].items():
        if anchor in poi_ids:
            stories.append({"poi": anchor, "title": st["title"], "text": st["text"]})
    park = content["stories"][cfg["park_story"]]
    stories.insert(0, {"poi": None, "title": park["title"], "text": park["text"]})

    # demo positions (computed from data, not hand-typed)
    g = build_graph([t for t in trails])
    poi_by = {p["id"]: p for p in pois}
    demo = []

    def near_trail(lat, lon):
        k = nearest_vertex(g, (lat, lon))
        return [k[0], k[1]]

    if pid == "kolsai":
        l1 = next(w for w in water if w["id"] == "w117881869")["rings"][0]
        l2 = next(w for w in water if w["id"] == "w237179072")["rings"][0]
        kd = next(w for w in water if w["id"] == "w60961015")["rings"][0]
        north1 = max(l1, key=lambda p: p[0])
        p1 = near_trail(*north1)
        demo.append({"id": "lower", "label": {"kk": "Төменгі Көлсай жағасында", "ru": "У нижнего Кольсая",
                                              "en": "At lower Kolsai lake", "zh": "下科尔赛湖畔"},
                     "lat": p1[0], "lon": p1[1]})
        kn = near_trail(*max(kd, key=lambda p: p[0]))
        demo.append({"id": "kaindy", "label": {"kk": "Қайыңды көлінің жанында", "ru": "У озера Каинды",
                                               "en": "At Kaindy lake", "zh": "凯恩迪湖边"},
                     "lat": kn[0], "lon": kn[1]})
        a = nearest_vertex(g, tuple(p1))
        b = nearest_vertex(g, tuple(max(l2, key=lambda p: p[0])))
        d, path = route(g, a, b)
        if path:
            acc, mid = 0, path[0]
            for u, v in zip(path, path[1:]):
                acc += hav(u, v)
                if acc >= d / 2:
                    mid = v
                    break
            demo.append({"id": "trail2", "label": {"kk": "Ортаңғы көлге баратын соқпақта",
                                                   "ru": "На тропе к среднему озеру",
                                                   "en": "On the trail to the middle lake", "zh": "去中湖的步道上"},
                         "lat": mid[0], "lon": mid[1]})
            print(f"  lower->middle lake by trail: {d/1000:.2f} km")
        else:
            print("  WARNING: no trail route lower->middle")
    elif cfg.get("demo"):
        # generic park: demo positions from configured anchor coordinates, snapped to the trail graph
        for d_ in cfg["demo"]:
            q = near_trail(d_["lat"], d_["lon"])
            demo.append({"id": d_["id"], "label": d_["label"], "lat": q[0], "lon": q[1]})
    else:
        vc = poi_by.get("w1490070181")
        vp = poi_by.get("n4447750991")
        pk = min((p for p in pois if p["kind"] == "parking"), key=lambda p: hav((p["lat"], p["lon"]), (vc["lat"], vc["lon"])))
        demo.append({"id": "parking", "label": {"kk": "Қамалдар аңғарының тұрағында", "ru": "На парковке у Долины замков",
                                                "en": "At the Valley of Castles parking", "zh": "城堡谷停车场"},
                     "lat": pk["lat"], "lon": pk["lon"]})
        c = near_trail(vc["lat"], vc["lon"])
        demo.append({"id": "castles", "label": {"kk": "Қамалдар аңғарында", "ru": "В Долине замков",
                                                "en": "In the Valley of Castles", "zh": "城堡谷中"},
                     "lat": c[0], "lon": c[1]})
        v = near_trail(vp["lat"], vp["lon"])
        demo.append({"id": "view", "label": {"kk": "Шатқалдың үстіндегі шолу алаңы", "ru": "Смотровая над каньоном",
                                             "en": "Canyon rim viewpoint", "zh": "峡谷观景台"},
                     "lat": v[0], "lon": v[1]})

    # walking graph with snapped dangling ends and smoothed elevation; trails keep only geometry for drawing
    wg = wgraph.build(trails)
    comps, _ = wgraph.components(wg)
    print(f"  graph: {len(wg['nodes'])} nodes, {len(wg['edges'])} edges, {wg['connectors']} snapped ends, "
          f"{len(comps)} components, largest {comps[0]['km']} km of {sum(c['km'] for c in comps):.1f} km")
    for t in trails:
        t.pop("ele", None)

    # forecast points: lowest and highest of (demo positions, lakes, sights) by DEM elevation
    cands = [{"label": d["label"], "lat": d["lat"], "lon": d["lon"]} for d in demo]
    cands += [{"label": p["names"], "lat": p["lat"], "lon": p["lon"]} for p in pois
              if p["kind"] in ("lake", "attraction") and p.get("names")]
    for c, z in zip(cands, elevations([[c["lat"], c["lon"]] for c in cands])):
        c["ele"] = z
    # prefer published elevations of the same places (lakes) over the DEM
    for c in cands:
        for p in pois:
            if p.get("ele_src", "dem") != "dem" and abs(p["lat"] - c["lat"]) < 1e-6 and abs(p["lon"] - c["lon"]) < 1e-6:
                c["ele"] = p["ele"]
                c["label"] = p["names"]
    cands.sort(key=lambda c: c["ele"])
    forecast_points = [dict(cands[0], role="low"), dict(cands[-1], role="high")]

    lats = [p[0] for t in trails for p in t["pts"]] + [p["lat"] for p in pois]
    lons = [p[1] for t in trails for p in t["pts"]] + [p["lon"] for p in pois]
    s, w_, n, e_ = box
    pack = {
        "id": pid, "version": 1, "generated": dt.date.today().isoformat(),
        "source": "© OpenStreetMap contributors (ODbL)",
        "source_url": "https://www.openstreetmap.org/copyright",
        "elevation_source": "Open-Meteo Elevation API (Copernicus DEM GLO-90)",
        "name": cfg["name"], "short": cfg["short"], "bbox": box,
        "center": [r5((max(s, min(lats)) + min(n, max(lats))) / 2), r5((max(w_, min(lons)) + min(e_, max(lons))) / 2)],
        "water": water, "rivers": rivers, "trails": trails, "pois": pois, "stories": stories,
        "rules": content["rules"][pid], "trash": content["trash"], "demo_positions": demo,
        "phrases": content["phrases"][pid], "forecast_points": forecast_points,
        "graph": {"nodes": wg["nodes"], "edges": wg["edges"], "snap_m": wg["snap_m"]},
    }
    out = ROOT / "packs" / f"{pid}.json"
    body = json.dumps(pack, ensure_ascii=False, separators=(",", ":"))
    pack["build"] = hashlib.sha1(body.encode()).hexdigest()[:10]  # lets the app detect a stale offline copy
    out.write_text(json.dumps(pack, ensure_ascii=False, separators=(",", ":")))
    kinds = {}
    for p in pois:
        kinds[p["kind"]] = kinds.get(p["kind"], 0) + 1
    print(f"{pid}: {out.stat().st_size/1024:.0f} KB, water {len(water)}, rivers {len(rivers)}, "
          f"trails {len(trails)} ({sum(len(t['pts']) for t in trails)} pts), stories {len(stories)}, pois {kinds}")
    return pack


def write_preview(pid):
    """Tiny SVG thumbnail of the pack (water, rivers, trails) for the park picker."""
    pk = json.loads((ROOT / "packs" / f"{pid}.json").read_text())
    s_, w_, n_, e_ = pk["bbox"]
    pts = [p for t in pk["trails"] for p in t["pts"]]
    lat0, lon0 = pk["center"]
    k = math.cos(math.radians(lat0))
    xs = [(p[1] - lon0) * k for p in pts]
    ys = [-(p[0] - lat0) for p in pts]
    x0, x1, y0, y1 = min(xs), max(xs), min(ys), max(ys)
    W, H = 400, 128
    sc = min(W / (x1 - x0), H / (y1 - y0)) * 0.92
    cx, cy = (x0 + x1) / 2, (y0 + y1) / 2

    def xy(p):
        return f"{W / 2 + ((p[1] - lon0) * k - cx) * sc:.1f},{H / 2 + (-(p[0] - lat0) - cy) * sc:.1f}"

    def line(ps, step=1):
        ps = ps[::step] + ([ps[-1]] if (len(ps) - 1) % step else [])
        return "M" + " L".join(xy(p) for p in ps)
    out = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid slice">',
           f'<rect width="{W}" height="{H}" fill="#e9e3d1"/>']
    for r in pk.get("rivers", []):
        out.append(f'<path d="{line(r["pts"])}" fill="none" stroke="#74b6c4" stroke-width="2"/>')
    for t in pk["trails"]:
        col = "#fffaf0" if t["kind"] == "road" else "#a5432a"
        out.append(f'<path d="{line(t["pts"], 2)}" fill="none" stroke="{col}" stroke-width="{1.6 if t["kind"] == "road" else 1.1}"/>')
    for w in pk["water"]:
        for ring in w["rings"]:
            out.append(f'<path d="{line(ring)}Z" fill="#7cc6d3" stroke="#4f9fb0" stroke-width=".6"/>')
    for p in pk["pois"]:
        if p["kind"] == "toilets":
            out.append(f'<circle cx="{xy((p["lat"], p["lon"])).split(",")[0]}" cy="{xy((p["lat"], p["lon"])).split(",")[1]}" r="3" fill="#7b4fa3" stroke="#fff" stroke-width="1"/>')
    out.append("</svg>")
    (ROOT / "packs" / f"{pid}-preview.svg").write_text("".join(out))


def main():
    content = json.loads(CONTENT.read_text())
    only = sys.argv[1:]  # optional: rebuild only the listed parks, keep the others as they are
    for pid in only:
        if pid not in PARKS:
            sys.exit(f"unknown park {pid}; known: {', '.join(PARKS)}")
    old = {e["id"]: e for e in json.loads((ROOT / "packs" / "index.json").read_text())["packs"]} if only else {}
    index = []
    for pid, cfg in PARKS.items():
        if only and pid not in only:
            index.append(old[pid])
            continue
        pk = build(pid, cfg, content)
        counts = {}
        for p in pk["pois"]:
            counts[p["kind"]] = counts.get(p["kind"], 0) + 1
        index.append({"id": pid, "name": pk["name"], "file": f"packs/{pid}.json",
                      "bytes": (ROOT / "packs" / f"{pid}.json").stat().st_size, "generated": pk["generated"], "build": pk["build"],
                      "counts": counts, "stories": len(pk["stories"]), "center": pk["center"]})
    (ROOT / "packs" / "index.json").write_text(json.dumps({"packs": index}, ensure_ascii=False, indent=1))
    # start-screen numbers and small map previews come from the packs, not from hand-typed text
    import hero
    (ROOT / "packs" / "hero.json").write_text(json.dumps(hero.compute(), ensure_ascii=False, indent=1))
    for pid in PARKS:
        write_preview(pid)
    # index.json is part of the service-worker shell: refresh sw.js VERSION
    import subprocess
    subprocess.run([sys.executable, str(ROOT / "scripts" / "bump_sw.py")], check=True)


if __name__ == "__main__":
    main()

"""Project checks: pack contract, service-worker cache list, no external URLs, demo reports.
Run: python3 scripts/check.py   (exit code 1 on any failure)"""
import json
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
LANGS = ("kk", "ru", "en", "zh")
POI_KINDS = {"toilets", "parking", "drinking_water", "waste_basket", "viewpoint", "camp_site", "shelter", "information",
             "cafe", "guest_house", "hotel", "spring", "peak", "lake", "attraction", "picnic_site"}
TRAIL_KINDS = {"path", "track", "footway", "road"}
REPORT_TYPES = {"trash", "toilet_broken", "toilet_missing", "danger", "other", "missing"}
MAX_PACK = 1.5 * 1024 * 1024
errors, notes = [], []


def err(msg):
    errors.append(msg)


def ll_ok(p, bbox, pad=0.05):
    s, w, n, e = bbox
    return isinstance(p, (list, tuple)) and len(p) >= 2 and s - pad <= p[0] <= n + pad and w - pad <= p[1] <= e + pad


def i18n_ok(obj):
    return isinstance(obj, dict) and all(isinstance(obj.get(l), str) and obj[l].strip() for l in LANGS)


def check_pack(path):
    size = path.stat().st_size
    if size > MAX_PACK:
        err(f"{path.name}: {size} bytes > 1.5 MB")
    d = json.loads(path.read_text())
    for k in ("id", "version", "generated", "source", "name", "bbox", "center", "water", "trails", "pois", "stories", "rules", "demo_positions"):
        if k not in d:
            err(f"{path.name}: missing key {k}")
    if "OpenStreetMap" not in d.get("source", "") or "ODbL" not in d.get("source", ""):
        err(f"{path.name}: source must credit OpenStreetMap (ODbL)")
    if not re.fullmatch(r"\d{4}-\d{2}-\d{2}", d.get("generated", "")):
        err(f"{path.name}: generated date")
    if not i18n_ok(d.get("name")):
        err(f"{path.name}: name needs kk/ru/en/zh")
    bbox = d["bbox"]
    if not ll_ok(d["center"], bbox, 0):
        err(f"{path.name}: center outside bbox")
    for w in d["water"]:
        for ring in w["rings"]:
            if len(ring) < 4 or ring[0] != ring[-1]:
                err(f"{path.name}: water {w.get('id')} ring not closed")
    for t in d["trails"]:
        if t["kind"] not in TRAIL_KINDS:
            err(f"{path.name}: trail kind {t['kind']}")
        if len(t["pts"]) < 2 or not all(ll_ok(p, bbox) for p in t["pts"]):
            err(f"{path.name}: bad trail geometry")
        if "ele" in t and len(t["ele"]) != len(t["pts"]):
            err(f"{path.name}: ele length mismatch")
    ids = set()
    kinds = {}
    for p in d["pois"]:
        if p["kind"] not in POI_KINDS:
            err(f"{path.name}: poi kind {p['kind']}")
        if not ll_ok((p["lat"], p["lon"]), bbox, 0):
            err(f"{path.name}: poi {p['id']} outside bbox")
        if p["id"] in ids:
            err(f"{path.name}: duplicate poi id {p['id']}")
        ids.add(p["id"])
        kinds[p["kind"]] = kinds.get(p["kind"], 0) + 1
    with_poi = 0
    for s in d["stories"]:
        if s["poi"] is not None:
            with_poi += 1
            if s["poi"] not in ids:
                err(f"{path.name}: story for unknown poi {s['poi']}")
        if not i18n_ok(s["title"]) or not i18n_ok(s["text"]):
            err(f"{path.name}: story {s['poi']} needs 4 languages")
    for l in LANGS:
        if not d["rules"].get(l):
            err(f"{path.name}: rules[{l}] empty")
        if not d.get("trash", {}).get(l):
            err(f"{path.name}: trash[{l}] empty")
    if len(d["demo_positions"]) < 3:
        err(f"{path.name}: need >= 3 demo positions")
    for dp in d["demo_positions"]:
        if not i18n_ok(dp["label"]) or not ll_ok((dp["lat"], dp["lon"]), bbox, 0):
            err(f"{path.name}: bad demo position {dp.get('id')}")
    g = d.get("graph")
    if not g or not g.get("nodes") or not g.get("edges"):
        err(f"{path.name}: walking graph missing")
    else:
        n = len(g["nodes"])
        if not all(0 <= a < n and 0 <= b < n and L > 0 for a, b, L, _k in g["edges"]):
            err(f"{path.name}: graph edge refers to a missing node")
    ph = d.get("phrases", [])
    if len(ph) < 6 or not all(x.get("zh") and x.get("kk") and x.get("ru") for x in ph):
        err(f"{path.name}: need >= 6 phrase cards with zh/kk/ru")
    if len(d.get("forecast_points", [])) != 2:
        err(f"{path.name}: need low and high forecast points")
    if not d.get("build"):
        err(f"{path.name}: build hash missing")
    notes.append(f"{path.name}: {size / 1024:.0f} KB, pois {kinds}, stories with poi {with_poi}, trails {len(d['trails'])}")
    return d, with_poi, kinds


def main():
    packs = {}
    total_stories = 0
    for pid in [x["id"] for x in json.loads((ROOT / "packs" / "index.json").read_text())["packs"]]:
        p = ROOT / "packs" / f"{pid}.json"
        if not p.exists():
            err(f"missing {p}")
            continue
        d, n, kinds = check_pack(p)
        packs[pid] = d
        total_stories += n
    if packs.get("kolsai"):
        k = {}
        for p in packs["kolsai"]["pois"]:
            k[p["kind"]] = k.get(p["kind"], 0) + 1
        if k.get("toilets", 0) < 8:
            err("kolsai: expected >= 8 toilets from OSM")
        lakes = {p["id"]: p for p in packs["kolsai"]["pois"] if p["kind"] == "lake"}
        for lid in ("w117881869", "w237179072", "w391771355", "w60961015"):  # Kolsai 1-3, Kaindy
            if lid not in lakes or not all(lakes[lid].get("names", {}).get(l) for l in LANGS):
                err(f"kolsai: lake {lid} missing or without 4-language name")
    if total_stories < 8:
        err(f"guide stories with a POI: {total_stories} < 8")

    idx = json.loads((ROOT / "packs" / "index.json").read_text())
    for p in idx["packs"]:
        if not (ROOT / p["file"]).exists():
            err(f"index.json -> missing {p['file']}")

    # service worker cache list
    sw = (ROOT / "sw.js").read_text()
    m = re.search(r"const SHELL = \[(.*?)\];", sw, re.S)
    shell = re.findall(r'"([^"]+)"', m.group(1)) if m else []
    if not shell:
        err("sw.js: SHELL list not found")
    if not re.search(r'const VERSION = "[^"]+"', sw):
        err("sw.js: no VERSION")
    for f in shell:
        if f == "./":
            continue
        if not (ROOT / f).exists():
            err(f"sw.js caches missing file {f}")
    # VERSION must match the current shell files, otherwise phones keep serving the old app from cache
    import subprocess
    if subprocess.run([sys.executable, str(ROOT / "scripts" / "bump_sw.py"), "--check"], capture_output=True).returncode:
        err("sw.js VERSION is stale: run python3 scripts/bump_sw.py")
    # every local script/style referenced by html/js must be in the shell
    refs = set()
    for html in ROOT.glob("*.html"):
        refs |= set(re.findall(r'(?:src|href)="([^"#:]+)"', html.read_text()))
    for js in (ROOT / "js").glob("*.js"):
        refs |= {"js/" + x for x in re.findall(r'from "\./([^"]+)"', js.read_text())}
    for r in sorted(refs):
        if r.endswith((".js", ".css", ".webmanifest", ".png", ".svg")) and r not in shell:
            err(f"{r} is used but not in sw.js SHELL")

    # no external URLs in our html/js/css (vendor/ excluded: license comments); OSM attribution links allowed
    allowed = ("https://www.openstreetmap.org/copyright", "http://www.w3.org/2000/svg",
               "https://api.open-meteo.com/v1/forecast")  # forecast is fetched only while online, cached with a timestamp
    for f in [*ROOT.glob("*.html"), *ROOT.glob("js/*.js"), *ROOT.glob("css/*.css"), ROOT / "sw.js", ROOT / "manifest.webmanifest"]:
        for url in re.findall(r"https?://[^\s\"'`)<>]+", f.read_text()):
            if not url.startswith(allowed):
                err(f"external URL in {f.relative_to(ROOT)}: {url}")
        if re.search(r"@import\s+url|fonts\.googleapis|cdn\.", f.read_text()):
            err(f"CDN reference in {f.relative_to(ROOT)}")

    # demo reports
    dr = json.loads((ROOT / "data" / "demo_reports.json").read_text())
    if not dr.get("demo") or not all(r.get("demo") is True for r in dr["reports"]):
        err("demo_reports.json: every report must be marked demo")
    for r in dr["reports"]:
        if r["type"] not in REPORT_TYPES:
            err(f"demo report type {r['type']}")

    vj = json.loads((ROOT / "vercel.json").read_text())
    if not any(h.get("source") == "/sw.js" for h in vj.get("headers", [])):
        err("vercel.json: no-cache header for /sw.js missing")

    for n in notes:
        print("  " + n)
    if errors:
        print("FAIL")
        for e in errors:
            print("  - " + e)
        sys.exit(1)
    print(f"OK: {len(packs)} packs, {total_stories} guide stories, {len(shell)} cached files, {len(dr['reports'])} demo reports")


if __name__ == "__main__":
    main()

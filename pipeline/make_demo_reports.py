"""Generate data/demo_reports.json: SYNTHETIC reports (demo=true) placed near real OSM points of the packs.
They exist only so that the park panel has something to show; they are not real tourist complaints."""
import json
import math
import pathlib
import random
from datetime import datetime, timedelta, timezone

ROOT = pathlib.Path(__file__).resolve().parent.parent
rnd = random.Random(2026)
BASE = datetime(2026, 11, 25, 6, tzinfo=timezone.utc)


def pack(pid):
    return json.loads((ROOT / "packs" / f"{pid}.json").read_text())


def near(lat, lon, m):
    dy, dx = rnd.gauss(0, m), rnd.gauss(0, m)
    return round(lat + dy / 111000, 6), round(lon + dx / (111000 * math.cos(math.radians(lat))), 6)


out, k = [], 0


def add(park, typ, lat, lon, n, spread, days, notes):
    global k
    for i in range(n):
        la, lo = near(lat, lon, spread)
        ts = BASE - timedelta(hours=rnd.uniform(0, days * 24))
        out.append({"id": f"demo-{k:03d}", "park": park, "type": typ, "lat": la, "lon": lo,
                    "ts": ts.isoformat().replace("+00:00", "Z"), "note": notes[i % len(notes)] if notes else "",
                    "demo": True})
        k += 1


ko = pack("kolsai")
d = {p["id"]: p for p in ko["demo_positions"]}
lower, kaindy, trail = d["lower"], d["kaindy"], d["trail2"]
toilet = min((p for p in ko["pois"] if p["kind"] == "toilets"),
             key=lambda p: (p["lat"] - lower["lat"]) ** 2 + (p["lon"] - lower["lon"]) ** 2)
add("kolsai", "trash", lower["lat"], lower["lon"], 12, 40, 3, ["Урна переполнена", "Бутылки у берега", ""])
add("kolsai", "toilet_broken", toilet["lat"], toilet["lon"], 4, 20, 2, ["Дверь не закрывается", ""])
add("kolsai", "toilet_missing", trail["lat"], trail["lon"], 5, 60, 6, ["Нет туалета на тропе", ""])
add("kolsai", "danger", trail["lat"] + 0.004, trail["lon"] - 0.002, 2, 30, 1, ["Упало дерево поперёк тропы"])
add("kolsai", "trash", kaindy["lat"], kaindy["lon"], 6, 50, 4, ["Мусор у смотровой", ""])
add("kolsai", "other", lower["lat"] - 0.01, lower["lon"] + 0.01, 2, 200, 9, ["Нет указателя к среднему озеру"])

ch = pack("charyn")
d = {p["id"]: p for p in ch["demo_positions"]}
add("charyn", "trash", d["parking"]["lat"], d["parking"]["lon"], 7, 40, 3, ["Пакеты у парковки", ""])
add("charyn", "toilet_missing", d["castles"]["lat"], d["castles"]["lon"], 4, 80, 5, ["Внизу у реки нет туалета", ""])
add("charyn", "danger", d["view"]["lat"], d["view"]["lon"], 2, 20, 2, ["Осыпается край обрыва"])

doc = {"demo": True, "note": "СИНТЕТИЧЕСКИЕ демо-жалобы для показа панели парка. Не реальные данные.",
       "generated": datetime.now(timezone.utc).date().isoformat(), "base_time": BASE.isoformat(), "reports": out}
(ROOT / "data" / "demo_reports.json").write_text(json.dumps(doc, ensure_ascii=False, indent=1))
print(len(out), "demo reports")

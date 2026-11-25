"""Graph connectivity + coverage holes. Run: python3 tests/test_graph.py  (add --report to rewrite evals/graph_report.md)"""
import hashlib
import json
import pathlib
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "pipeline"))
import graph as G  # noqa: E402


def graph_hash(p):
    """Hash of everything coverage depends on: graph + facility positions (not text or names)."""
    fac = sorted((x["kind"], x["lat"], x["lon"]) for x in p["pois"] if x["kind"] in ("toilets", "waste_basket", "parking"))
    return hashlib.sha1(json.dumps({"g": p["graph"], "f": fac}, sort_keys=True).encode()).hexdigest()[:12]


def pack(pid):
    return json.loads((ROOT / "packs" / f"{pid}.json").read_text())


def nearest_node(g, lat, lon):
    return min(range(len(g["nodes"])), key=lambda i: G.hav((lat, lon), g["nodes"][i]))


def comp_report(pid):
    p = pack(pid)
    g = p["graph"]
    comps, find = G.components(g)
    total = sum(c["km"] for c in comps)
    rows = []
    for c in comps[:6]:
        members = [x for x in p["pois"] if x["kind"] in ("toilets", "parking", "lake", "attraction", "viewpoint", "waste_basket")
                   and find(nearest_node(g, x["lat"], x["lon"])) == c["root"]
                   and G.hav((x["lat"], x["lon"]), g["nodes"][nearest_node(g, x["lat"], x["lon"])]) <= G.FACILITY_SNAP_M]
        kinds = {}
        for m in members:
            kinds[m["kind"]] = kinds.get(m["kind"], 0) + 1
        rows.append((c["km"], c["nodes"], kinds))
    return p, g, comps, total, rows


def test_kolsai_trail_connected():
    p = pack("kolsai")
    g = p["graph"]
    _, find = G.components(g)
    lower = next(d for d in p["demo_positions"] if d["id"] == "lower")
    mid = next(x for x in p["pois"] if x["id"] == "w237179072")
    assert find(nearest_node(g, lower["lat"], lower["lon"])) == find(nearest_node(g, mid["lat"], mid["lon"]))


def test_js_parity():
    """pipeline/graph.py and js/graph.js give the same holes and the same greedy picks."""
    fx = json.loads((ROOT / "tests" / "fixtures" / "js_coverage.json").read_text())
    for pid in ("kolsai", "charyn"):
        p = pack(pid)
        assert graph_hash(p) == fx["graph_hash"][pid], (
            f"{pid}: graph changed since the JS fixture was captured. Recapture: python3 -m http.server, open "
            "http://localhost:8000/tests/capture_js.html, copy the JSON into tests/fixtures/js_coverage.json, "
            "then run python3 tests/test_graph.py --update-hash")
        g = p["graph"]
        adj = G.adjacency(g)
        park = G.snap_facilities(g, [x for x in p["pois"] if x["kind"] == "parking"])
        for key, exp in fx["expected"].items():
            k_pid, kind, zone, thr = key.split("|")
            if k_pid != pid:
                continue
            src = G.snap_facilities(g, [x for x in p["pois"] if x["kind"] == kind])
            cov = G.coverage(g, src, int(thr), 5, adj, G.zone_edges(g, adj, park, None if zone == "null" else int(zone)))
            holes = [s["hole_pct"] for s in cov["steps"]]
            assert all(abs(a - b) < 0.11 for a, b in zip(holes, exp["holes"])) and len(holes) == len(exp["holes"]), (key, holes, exp)
            assert cov["picks"] == exp["picks"], (key, cov["picks"], exp["picks"])


def test_coverage_monotonic():
    p = pack("kolsai")
    g = p["graph"]
    src = G.snap_facilities(g, [x for x in p["pois"] if x["kind"] == "toilets"])
    adj = G.adjacency(g)
    park = G.snap_facilities(g, [x for x in p["pois"] if x["kind"] == "parking"])
    cov = G.coverage(g, src, 15, 3, adj, G.zone_edges(g, adj, park, 1))
    holes = [s["hole_pct"] for s in cov["steps"]]
    assert holes == sorted(holes, reverse=True) and holes[-1] < holes[0]


if __name__ == "__main__":
    if "--update-hash" in sys.argv:  # after pasting fresh JS output from tests/capture_js.html
        fxp = ROOT / "tests" / "fixtures" / "js_coverage.json"
        fx = json.loads(fxp.read_text())
        fx["graph_hash"] = {pid: graph_hash(pack(pid)) for pid in ("kolsai", "charyn")}
        fxp.write_text(json.dumps(fx, indent=0))
        print("graph_hash updated", fx["graph_hash"])
    test_kolsai_trail_connected()
    test_coverage_monotonic()
    test_js_parity()
    report = "--report" in sys.argv
    md = ["# Граф троп и «дыры покрытия»", "",
          "Скрипт `tests/test_graph.py`; граф строит `pipeline/graph.py` при сборке пакета, браузер использует тот же граф (`js/graph.js`).",
          "",
          f"Граф: линии OSM (path, track, footway, steps, дороги) после упрощения Douglas–Peucker; общие узлы OSM сохраняются; висячие концы линий пристёгиваются к ближайшей вершине или отрезку другой линии в пределах {G.SNAP_M} м; высоты Copernicus DEM 90 м (Open-Meteo), сглажены вдоль линии ±{G.SMOOTH_M} м.",
          "Время: правило Нейсмита, 4 км/ч + 1 ч на 600 м подъёма, направленное (вверх дольше). Покрытие считается только по пешеходным рёбрам (path, track, footway), дороги для машин не входят. Туалет или урна привязываются к узлу графа не дальше 300 м.", ""]
    for pid in ("kolsai", "charyn"):
        p, g, comps, total, rows = comp_report(pid)
        md += [f"## {p['name']['ru']}", "",
               f"Узлов {len(g['nodes'])}, рёбер {len(g['edges'])}, компонент связности {len(comps)}, всего {total:.1f} км линий; крупнейшая компонента {comps[0]['km']} км ({100 * comps[0]['km'] / total:.0f}%).", "",
               "| Компонента | км | узлов | что в ней (туалеты, парковки, озёра, смотровые, урны) |", "|---|---|---|---|"]
        md += [f"| {i + 1} | {km} | {n} | {', '.join(f'{k} {v}' for k, v in kinds.items()) or '—'} |" for i, (km, n, kinds) in enumerate(rows)]
        md += [""]
        adj = G.adjacency(g)
        park = G.snap_facilities(g, [x for x in p["pois"] if x["kind"] == "parking"])
        md += ["| Объект | Порог | Зона | Троп в зоне, км | В OSM на графе | Дыры при N = 0 → 1 → 2 → 3 → 4 → 5 новых |", "|---|---|---|---|---|---|"]
        for kind, label in (("toilets", "туалет"), ("waste_basket", "урна")):
            src = G.snap_facilities(g, [x for x in p["pois"] if x["kind"] == kind])
            for zone_h, zl in ((1, "≤1 ч от парковки"), (2, "≤2 ч от парковки"), (None, "все пешие тропы")):
                zone = G.zone_edges(g, adj, park, zone_h)
                for thr in (15, 20):
                    cov = G.coverage(g, src, thr, 5, adj, zone)
                    steps = " → ".join(f"{s['hole_pct']}%" for s in cov["steps"])
                    md.append(f"| {label} | {thr} мин | {zl} | {cov['total_walk_km']} | {cov['sources']} | {steps} |")
                    print(pid, kind, zone_h, thr, steps)
        md.append("")
    md += ["## Как читать", "",
           "- Зона — пешие тропы, до которых от ближайшей парковки не больше 1 или 2 часов ходьбы (там ходит основная масса туристов), или все тропы пакета.",
           "- «Дыра» — участок тропы, от которого до ближайшего туалета (урны) идти дольше порога по графу. Если компонента троп вообще не связана с туалетом, весь её километраж — дыра.",
           "- Жадный алгоритм на каждом шаге ставит новый объект в узел графа, который закрывает больше всего непокрытых километров. Это не оптимум, но классическая (1 − 1/e)-аппроксимация задачи максимального покрытия.",
           "- Ограничения: в OSM отмечены не все туалеты и урны; часть троп в OSM не соединена (отдельные компоненты), это видно в таблице. Цифры — для планирования, а не точный аудит.",
           "- Если в браузере до цели нет пути по графу, приложение показывает «по прямой × 1,4» и пишет об этом."]
    if report:
        (ROOT / "evals" / "graph_report.md").write_text("\n".join(md) + "\n")
    print("test_graph: OK" + (" (report written)" if report else ""))

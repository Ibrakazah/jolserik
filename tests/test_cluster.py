"""Synthetic test for report clustering. Run: python3 tests/test_cluster.py  (writes evals/cluster_report.md)

Hotspots with known centre and type are placed near real Kolsai coordinates; reports are scattered
around them (gaussian, sigma 40 m) plus uniform noise over the park. A hotspot counts as found if a
cluster of the same type with >= 3 reports has its centroid within 100 m of the true centre.
Precision = found hotspots / clusters with >= 3 reports.
"""
import json
import math
import pathlib
import random
import sys
from datetime import datetime, timedelta, timezone

ROOT = pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "pipeline"))
from cluster import cluster, hav, recommend  # noqa: E402

TYPES = ["trash", "toilet_broken", "toilet_missing", "danger", "other"]
BOX = (42.94, 78.28, 43.0, 78.48)
NOW = datetime(2026, 11, 25, 12, tzinfo=timezone.utc)


def jitter(lat, lon, sigma_m, rnd):
    dy, dx = rnd.gauss(0, sigma_m), rnd.gauss(0, sigma_m)
    return lat + dy / 111_000, lon + dx / (111_000 * math.cos(math.radians(lat)))


def scenario(seed, n_hot=6, per_hot=(4, 12), noise=30, sigma=40, near=False):
    rnd = random.Random(seed)
    hot, reports = [], []
    while len(hot) < n_hot:
        lat, lon = rnd.uniform(BOX[0], BOX[2]), rnd.uniform(BOX[1], BOX[3])
        if all(hav(lat, lon, h["lat"], h["lon"]) > 600 for h in hot):
            hot.append({"lat": lat, "lon": lon, "type": rnd.choice(TYPES)})
    k = 0
    for h in hot:
        for _ in range(rnd.randint(*per_hot)):
            lat, lon = jitter(h["lat"], h["lon"], sigma, rnd)
            t = NOW - timedelta(hours=rnd.uniform(0, 48))
            reports.append({"id": f"r{k}", "type": h["type"], "lat": lat, "lon": lon, "ts": t.isoformat()})
            k += 1
    for _ in range(noise):
        t = NOW - timedelta(hours=rnd.uniform(0, 24 * 14))
        if near:  # noise where tourists actually are: around the same hotspots, up to ~250 m away
            h = rnd.choice(hot)
            lat, lon = jitter(h["lat"], h["lon"], 150, rnd)
        else:
            lat, lon = rnd.uniform(BOX[0], BOX[2]), rnd.uniform(BOX[1], BOX[3])
        reports.append({"id": f"r{k}", "type": rnd.choice(TYPES), "lat": lat, "lon": lon, "ts": t.isoformat()})
        k += 1
    return hot, reports


def evaluate(hot, reports):
    cl = [c for c in cluster(reports, now=NOW.timestamp()) if c["count"] >= 3]
    found = sum(1 for h in hot if any(c["type"] == h["type"] and hav(c["lat"], c["lon"], h["lat"], h["lon"]) <= 100
                                      for c in cl))
    true_cl = sum(1 for c in cl if any(c["type"] == h["type"] and hav(c["lat"], c["lon"], h["lat"], h["lon"]) <= 100
                                       for h in hot))
    top = cluster(reports, now=NOW.timestamp())[:len(hot)]
    top_hit = sum(1 for c in top if any(c["type"] == h["type"] and hav(c["lat"], c["lon"], h["lat"], h["lon"]) <= 100
                                        for h in hot))
    return found / len(hot), (true_cl / len(cl) if cl else 1.0), top_hit / len(hot)


def run(seeds=range(50), **kw):
    rs = [evaluate(*scenario(s, **kw)) for s in seeds]
    return [sum(x[i] for x in rs) / len(rs) for i in range(3)]


def test_basic_split_by_type_and_time():
    base = datetime(2026, 11, 20, tzinfo=timezone.utc)
    rep = [
        {"id": "a", "type": "trash", "lat": 42.99, "lon": 78.32, "ts": base.isoformat()},
        {"id": "b", "type": "trash", "lat": 42.9905, "lon": 78.3205, "ts": (base + timedelta(hours=1)).isoformat()},
        {"id": "c", "type": "danger", "lat": 42.9905, "lon": 78.3205, "ts": base.isoformat()},
        {"id": "d", "type": "trash", "lat": 42.9901, "lon": 78.3201, "ts": (base + timedelta(days=5)).isoformat()},
        {"id": "e", "type": "trash", "lat": 42.995, "lon": 78.33, "ts": base.isoformat()},
    ]
    cl = cluster(rep, now=(base + timedelta(days=5)).timestamp())
    sets = sorted(sorted(c["ids"]) for c in cl)
    assert sets == [["a", "b"], ["c"], ["d"], ["e"]], sets
    assert cl[0]["type"] == "danger" or cl[0]["ids"] == ["d"]


def test_quality():
    recall, precision, top = run()
    assert recall >= 0.9 and precision >= 0.8, (recall, precision)
    recall, precision, top = run(noise=60, near=True)
    assert recall >= 0.8 and precision >= 0.6, (recall, precision)


def test_js_parity():
    """Python mirror gives the same clusters as js/cluster.js (fixture captured in the browser)."""
    fx = json.loads((ROOT / "tests" / "fixtures" / "js_cluster_demo.json").read_text())["expected"]
    demo = json.loads((ROOT / "data" / "demo_reports.json").read_text())["reports"]
    now = datetime(2026, 11, 25, 12, tzinfo=timezone.utc).timestamp()
    got = [[c["type"], c["count"], c["score"], recommend(c)] for c in cluster(demo, now=now)]
    assert len(got) == len(fx)
    for g, e in zip(got, fx):
        assert g[0] == e[0] and g[1] == e[1] and g[3] == e[3] and abs(g[2] - e[2]) < 0.002, (g, e)


def test_recommend():
    assert recommend({"type": "trash", "count": 6}) == "add_bin"
    assert recommend({"type": "toilet_missing", "count": 3}) == "consider_toilet"
    assert recommend({"type": "danger", "count": 1}) == "inspect_today"


if __name__ == "__main__":
    test_basic_split_by_type_and_time()
    test_recommend()
    test_js_parity()
    rows = []
    for label, kw in [("база: 6 точек × 4–12 жалоб, шум 30, σ 40 м", {}),
                      ("сильный шум: шум 100", {"noise": 100}),
                      ("слабые точки: 3–5 жалоб", {"per_hot": (3, 5)}),
                      ("размытые точки: σ 70 м", {"sigma": 70}),
                      ("плотно: 12 точек, шум 60", {"n_hot": 12, "noise": 60}),
                      ("шум рядом с точками (≈150 м, случайный тип), 60", {"noise": 60, "near": True}),
                      ("жёстко: 3–5 жалоб, шум рядом 60, σ 60 м", {"noise": 60, "near": True, "per_hot": (3, 5), "sigma": 60})]:
        r, p, t = run(**kw)
        rows.append((label, r, p, t))
        print(f"{label}: recall {r:.2f}, precision {p:.2f}, top-k {t:.2f}")
    test_quality()
    md = ["# Кластеризация жалоб: синтетический тест", "",
          "Скрипт: `tests/test_cluster.py` (тот же алгоритм, что в `js/cluster.js`: тип → связность в радиусе 150 м → разрыв по времени > 72 ч; приоритет = вес типа × сумма exp(−возраст/72 ч)).",
          "", "Метод: 50 случайных сценариев на каждую строку. Горячие точки с известным центром и типом в границах Кольсая, жалобы вокруг них (нормальное распределение), плюс случайный шум по всему парку за 14 дней. Точка найдена, если есть кластер того же типа из ≥3 жалоб с центром ближе 100 м.",
          "", "| Сценарий | Recall (найдено точек) | Precision (кластеры ≥3 — настоящие) | Top-k (в топе приоритетов) |", "|---|---|---|---|"]
    md += [f"| {l} | {r:.0%} | {p:.0%} | {t:.0%} |" for l, r, p, t in rows]
    md += ["", "Ограничения: данные синтетические; реальные жалобы туристов неравномерны (тропы, парковки), GPS в ущельях ошибается на десятки метров. Радиус 150 м выбран под масштаб «одна площадка / один участок тропы». Цепочка жалоб вдоль тропы может склеиться в длинный кластер (single linkage) — это видно в строке с σ 70 м.",
           "", "Также проверяется: разделение по типу и по времени (`test_basic_split_by_type_and_time`), правила рекомендаций (`test_recommend`)."]
    (ROOT / "evals" / "cluster_report.md").write_text("\n".join(md) + "\n")
    print("test_cluster: OK")

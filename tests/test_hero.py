"""Start-screen numbers: packs/hero.json == fresh Python computation == browser (js/graph.js + js/sun.js).
Run: python3 tests/test_hero.py. Browser fixture: tests/fixtures/js_hero.json (from tests/capture_js.html)."""
import json
import pathlib
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "pipeline"))
import hero  # noqa: E402


def test_hero_matches():
    fresh = hero.compute()
    stored = json.loads((ROOT / "packs" / "hero.json").read_text())
    assert fresh == stored, ("packs/hero.json is stale: run python3 pipeline/build_pack.py", fresh, stored)
    js = json.loads((ROOT / "tests" / "fixtures" / "js_hero.json").read_text())["hero"]
    for k in ("toilet_m", "toilet_min", "turn", "arrive", "holes_pct", "holes_after3_pct"):
        assert js[k] == fresh[k], (k, js[k], fresh[k], "recapture tests/fixtures/js_hero.json via tests/capture_js.html")


if __name__ == "__main__":
    test_hero_matches()
    print("test_hero: OK", hero.compute())

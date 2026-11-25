"""Sun calculator check. Run: python3 tests/test_sun.py (or pytest).

Reference values (independent implementation, rounded to the minute), fetched 2026-11-25:
  Open-Meteo Archive API  https://archive-api.open-meteo.com/v1/archive?latitude=43.238&longitude=76.946
                          &daily=sunrise,sunset&timezone=Asia/Almaty&start_date=2026-06-21&end_date=2026-09-23
  Open-Meteo Forecast API https://api.open-meteo.com/v1/forecast?...&daily=sunrise,sunset&timezone=Asia/Almaty
                          &start_date=2026-11-25&end_date=2026-11-25
  Almaty 21.06.2026: 04:12 / 19:35;  23.09.2026: 05:40 / 17:48;  25.11.2026: 06:57 / 16:20
  Kolsai (42.99, 78.32) 25.11.2026: 06:51 / 16:15
timeanddate.com forbids automated downloads and the USNO API did not answer, so they are not used.
Note: since 1 March 2024 all Kazakhstan uses UTC+5, so the old "about 17:15" (UTC+6) is now about 16:20.
"""
import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent.parent / "pipeline"))
from sun import fmt, naismith_hours, sun_times  # noqa: E402

CASES = [
    ("Almaty 21.06", (2026, 6, 21), 43.238, 76.946, "04:12", "19:35"),
    ("Almaty 23.09", (2026, 9, 23), 43.238, 76.946, "05:40", "17:48"),
    ("Almaty 25.11", (2026, 11, 25), 43.238, 76.946, "06:57", "16:20"),
    ("Kolsai 25.11", (2026, 11, 25), 42.99, 78.32, "06:51", "16:15"),
]


def mins(s):
    h, m = s.split(":")
    return int(h) * 60 + int(m)


def test_reference_values():
    for name, day, lat, lon, rise, sset in CASES:
        r, noon, s = sun_times(*day, lat, lon, 5)
        assert abs(r - mins(rise)) <= 2, (name, fmt(r), rise)
        assert abs(s - mins(sset)) <= 2, (name, fmt(s), sset)


def test_summer_longer_than_winter():
    r1, _, s1 = sun_times(2026, 6, 21, 43.238, 76.946)
    r2, _, s2 = sun_times(2026, 12, 21, 43.238, 76.946)
    assert (s1 - r1) - (s2 - r2) > 5 * 60


def test_naismith():
    assert abs(naismith_hours(8000, 0) - 2.0) < 1e-9
    assert abs(naismith_hours(4000, 600) - 2.0) < 1e-9


if __name__ == "__main__":
    for name, day, lat, lon, rise, sset in CASES:
        r, noon, s = sun_times(*day, lat, lon, 5)
        print(f"{name}: sunrise {fmt(r)} (ref {rise}), noon {fmt(noon)}, sunset {fmt(s)} (ref {sset})")
    test_reference_values()
    test_summer_longer_than_winter()
    test_naismith()
    print("test_sun: OK")

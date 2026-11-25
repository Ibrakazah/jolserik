"""Fetch raw OSM data from Overpass with on-disk caching."""
import hashlib
import json
import pathlib
import time
import urllib.parse
import urllib.request

CACHE = pathlib.Path(__file__).parent / "cache"
UA = "JolserikHackathonPrototype/0.1 (offline park guide; school hackathon)"
ENDPOINT = "https://overpass-api.de/api/interpreter"


def query(bbox):
    s, w, n, e = bbox
    b = f"{s},{w},{n},{e}"
    return f"""[out:json][timeout:90];
(
  way["natural"="water"]({b});
  relation["natural"="water"]({b});
  way["water"="lake"]({b});
  way["waterway"="river"]({b});
  way["highway"~"^(path|track|footway|bridleway|steps|unclassified|service|tertiary|secondary)$"]({b});
  node["amenity"~"^(toilets|parking|drinking_water|waste_basket|shelter|cafe|restaurant)$"]({b});
  way["amenity"~"^(toilets|parking|shelter|cafe|restaurant)$"]({b});
  node["tourism"~"^(viewpoint|camp_site|information|guest_house|hotel|picnic_site|attraction)$"]({b});
  way["tourism"~"^(camp_site|guest_house|hotel|attraction|viewpoint)$"]({b});
  node["natural"~"^(spring|peak)$"]({b});
  node["leisure"="picnic_table"]({b});
);
out geom;"""


def fetch(bbox):
    q = query(bbox)
    key = hashlib.sha1(q.encode()).hexdigest()[:16]
    path = CACHE / f"overpass_{key}.json"
    if path.exists():
        return json.loads(path.read_text())
    CACHE.mkdir(exist_ok=True)
    data = urllib.parse.urlencode({"data": q}).encode()
    req = urllib.request.Request(ENDPOINT, data=data, headers={"User-Agent": UA})
    for attempt in range(3):
        try:
            with urllib.request.urlopen(req, timeout=120) as r:
                raw = r.read()
            path.write_bytes(raw)
            return json.loads(raw)
        except Exception as exc:  # noqa: BLE001
            print("overpass retry", attempt, exc)
            time.sleep(10 * (attempt + 1))
    raise RuntimeError("Overpass failed")

// NOAA solar calculator (same algorithm as pipeline/sun.py, checked in tests/test_sun.py).
// Returns minutes after local midnight for the given time zone offset (Kazakhstan: UTC+5 since 2024-03-01).
const rad = (d) => (d * Math.PI) / 180, deg = (r) => (r * 180) / Math.PI;
const ZENITH = 90.833;

function jd(y, m, d) {
  if (m <= 2) { y -= 1; m += 12; }
  const a = Math.floor(y / 100), b = 2 - a + Math.floor(a / 4);
  return Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + d + b - 1524.5;
}

function sun(t) {
  const l0 = (280.46646 + t * (36000.76983 + t * 0.0003032)) % 360;
  const m = 357.52911 + t * (35999.05029 - 0.0001537 * t);
  const e = 0.016708634 - t * (0.000042037 + 0.0000001267 * t);
  const c = Math.sin(rad(m)) * (1.914602 - t * (0.004817 + 0.000014 * t)) +
    Math.sin(rad(2 * m)) * (0.019993 - 0.000101 * t) + Math.sin(rad(3 * m)) * 0.000289;
  const omega = 125.04 - 1934.136 * t;
  const app = l0 + c - 0.00569 - 0.00478 * Math.sin(rad(omega));
  const eps0 = 23 + (26 + (21.448 - t * (46.815 + t * (0.00059 - t * 0.001813))) / 60) / 60;
  const eps = eps0 + 0.00256 * Math.cos(rad(omega));
  const decl = deg(Math.asin(Math.sin(rad(eps)) * Math.sin(rad(app))));
  const y = Math.tan(rad(eps / 2)) ** 2;
  const eot = 4 * deg(y * Math.sin(2 * rad(l0)) - 2 * e * Math.sin(rad(m)) +
    4 * e * y * Math.sin(rad(m)) * Math.cos(2 * rad(l0)) - 0.5 * y * y * Math.sin(4 * rad(l0)) -
    1.25 * e * e * Math.sin(2 * rad(m)));
  return { decl, eot };
}

export function sunTimes(y, m, d, lat, lon, tzHours = 5) {
  const j = jd(y, m, d);
  const res = [];
  for (const sign of [-1, 0, 1]) {
    let tNoon = 720 - 4 * lon;
    for (let i = 0; i < 3; i++) {
      const t = (j + tNoon / 1440 - 2451545.0) / 36525;
      const { decl, eot } = sun(t);
      const noon = 720 - 4 * lon - eot;
      if (sign === 0) { tNoon = noon; continue; }
      const cosHa = Math.cos(rad(ZENITH)) / (Math.cos(rad(lat)) * Math.cos(rad(decl))) - Math.tan(rad(lat)) * Math.tan(rad(decl));
      if (Math.abs(cosHa) > 1) return null;
      tNoon = noon + sign * 4 * deg(Math.acos(cosHa));
    }
    res.push(tNoon + tzHours * 60);
  }
  return { sunrise: res[0], noon: res[1], sunset: res[2] };
}

export const naismithHours = (distM, ascentM, speedKmh = 4) => distM / 1000 / speedKmh + ascentM / 600;

export function fmtClock(min) {
  const m = Math.round(min);
  return `${String(Math.floor(m / 60) % 24).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
}

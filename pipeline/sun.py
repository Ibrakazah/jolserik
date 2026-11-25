"""NOAA solar calculator (same algorithm as js/sun.js). Times in minutes after local midnight."""
import math

ZENITH = 90.833  # refraction + solar disc


def _jd(y, m, d):
    if m <= 2:
        y, m = y - 1, m + 12
    a = y // 100
    b = 2 - a + a // 4
    return math.floor(365.25 * (y + 4716)) + math.floor(30.6001 * (m + 1)) + d + b - 1524.5


def _sun(t):
    rad = math.radians
    l0 = (280.46646 + t * (36000.76983 + t * 0.0003032)) % 360
    m = 357.52911 + t * (35999.05029 - 0.0001537 * t)
    e = 0.016708634 - t * (0.000042037 + 0.0000001267 * t)
    c = (math.sin(rad(m)) * (1.914602 - t * (0.004817 + 0.000014 * t))
         + math.sin(rad(2 * m)) * (0.019993 - 0.000101 * t) + math.sin(rad(3 * m)) * 0.000289)
    omega = 125.04 - 1934.136 * t
    app = l0 + c - 0.00569 - 0.00478 * math.sin(rad(omega))
    eps0 = 23 + (26 + (21.448 - t * (46.815 + t * (0.00059 - t * 0.001813))) / 60) / 60
    eps = eps0 + 0.00256 * math.cos(rad(omega))
    decl = math.degrees(math.asin(math.sin(rad(eps)) * math.sin(rad(app))))
    y = math.tan(rad(eps / 2)) ** 2
    eot = 4 * math.degrees(y * math.sin(2 * rad(l0)) - 2 * e * math.sin(rad(m))
                           + 4 * e * y * math.sin(rad(m)) * math.cos(2 * rad(l0))
                           - 0.5 * y * y * math.sin(4 * rad(l0)) - 1.25 * e * e * math.sin(2 * rad(m)))
    return decl, eot


def sun_times(y, m, d, lat, lon, tz_hours=5.0):
    """Return (sunrise, solar_noon, sunset) in local minutes; None for polar day/night."""
    jd = _jd(y, m, d)
    res = []
    for sign in (-1, 0, 1):
        t_noon = 720 - 4 * lon  # first guess, UTC minutes
        for _ in range(3):
            t = (jd + t_noon / 1440 - 2451545.0) / 36525
            decl, eot = _sun(t)
            noon = 720 - 4 * lon - eot
            if sign == 0:
                t_noon = noon
                continue
            cos_ha = (math.cos(math.radians(ZENITH)) / (math.cos(math.radians(lat)) * math.cos(math.radians(decl)))
                      - math.tan(math.radians(lat)) * math.tan(math.radians(decl)))
            if abs(cos_ha) > 1:
                return None
            ha = math.degrees(math.acos(cos_ha))
            t_noon = noon + sign * 4 * ha
        res.append(t_noon + tz_hours * 60)
    return tuple(res)


def fmt(minutes):
    minutes = round(minutes)
    return f"{minutes // 60:02d}:{minutes % 60:02d}"


def naismith_hours(dist_m, ascent_m, speed_kmh=4.0):
    """Walking time estimate: 4 km/h + 1 h per 600 m of ascent."""
    return dist_m / 1000 / speed_kmh + ascent_m / 600

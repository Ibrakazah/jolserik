// Geometry helpers: haversine, bearing, local equirectangular projection (metres).
const R = 6371008.8;
const rad = (d) => (d * Math.PI) / 180;

export function hav(aLat, aLon, bLat, bLon) {
  const dLat = rad(bLat - aLat), dLon = rad(bLon - aLon);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(aLat)) * Math.cos(rad(bLat)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

export function bearing(aLat, aLon, bLat, bLon) {
  const y = Math.sin(rad(bLon - aLon)) * Math.cos(rad(bLat));
  const x = Math.cos(rad(aLat)) * Math.sin(rad(bLat)) - Math.sin(rad(aLat)) * Math.cos(rad(bLat)) * Math.cos(rad(bLon - aLon));
  return ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360;
}

// Equirectangular projection around the pack centre: x east, y south (SVG), units = metres.
export function projector(center) {
  const [lat0, lon0] = center;
  const kx = 111320 * Math.cos(rad(lat0)), ky = 110540;
  return {
    xy: (lat, lon) => [(lon - lon0) * kx, -(lat - lat0) * ky],
    ll: (x, y) => [lat0 - y / ky, lon0 + x / kx],
  };
}

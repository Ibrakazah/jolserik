// Offline complaint queue (localStorage) + transfer between devices (JSON file / compact QR string).
// No server on purpose: a serverless function without storage would silently lose reports.
export const TYPES = ["trash", "toilet_broken", "toilet_missing", "danger", "other", "missing"]; // missing = "object not there / closed" (map data check)
const KEY = "jolserik.reports.v1";       // tourist's own reports
const IMPORTED = "jolserik.imported.v1"; // reports imported on the ranger device

const read = (k, d) => {
  try { const v = JSON.parse(localStorage.getItem(k)); return Array.isArray(d) ? (Array.isArray(v) ? v : d) : (v ?? d); } catch { return d; }
};
const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } };

export const uuid = () => (crypto.randomUUID ? crypto.randomUUID()
  : "r-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 10));

export function listOwn() { return read(KEY, []); }
export function addOwn(r) { const all = listOwn(); all.push(r); write(KEY, all); return all; }
export function markExported(ids) {
  const set = new Set(ids), all = listOwn().map((r) => (set.has(r.id) ? { ...r, exported: true } : r));
  write(KEY, all); return all;
}
export function removeOwn(id) { write(KEY, listOwn().filter((r) => r.id !== id)); }

export function listImported() { return read(IMPORTED, []); }
// The same report may arrive via JSON (full id) and via QR (id "q-" + first 12 id chars, coordinates on a 1e-5 grid).
// Dedupe against already ACCEPTED reports only (the ranger's own tourist queue on the same laptop is not "received").
const idKey = (id) => (id.startsWith("q-") ? id.slice(2) : id.replace(/[^a-zA-Z0-9-]/g, "").slice(0, 12));
const sig = (r) => [r.type, Math.round(r.lat * 1e5), Math.round(r.lon * 1e5), Math.floor(Date.parse(r.ts) / 60000)].join(":");
export function isAccepted(r) {
  const acc = listImported();
  return acc.some((a) => idKey(a.id) === idKey(r.id) || sig(a) === sig(r));
}
export function importReports(reports) {
  const all = listImported();
  const seen = new Set(all.flatMap((r) => [idKey(r.id), sig(r)]));
  let added = 0;
  for (const r of reports) {
    if (!valid(r) || seen.has(idKey(r.id)) || seen.has(sig(r))) continue;
    all.push({ ...r, demo: false }); seen.add(idKey(r.id)); seen.add(sig(r)); added++;
  }
  write(IMPORTED, all);
  return added;
}
export function clearImported() { write(IMPORTED, []); }


export function valid(r) {
  return r && typeof r.id === "string" && TYPES.includes(r.type) && Number.isFinite(r.lat) && Number.isFinite(r.lon) &&
    Math.abs(r.lat) <= 90 && Math.abs(r.lon) <= 180 && !Number.isNaN(Date.parse(r.ts));
}

// ---- JSON file ----
export function toJSONFile(reports) {
  return JSON.stringify({ format: "jolserik-reports", version: 1, exported: new Date().toISOString(), reports }, null, 1);
}
export function parseAny(text) {
  text = text.trim();
  if (text.startsWith("JS1|")) return decodeCompact(text);
  const d = JSON.parse(text);
  return Array.isArray(d) ? d : d.reports || [];
}

// ---- compact string for QR: JS1|park|lat0|lon0|t0|rec;rec;...  rec = type,dlat,dlon,dt,id,note[,poi] ----
// dlat/dlon in 1e-5 degrees (≈1 m) from the first report, dt in minutes from t0, numbers base36.
const TC = { trash: "t", toilet_broken: "b", toilet_missing: "m", danger: "d", other: "o", missing: "x" };
const CT = Object.fromEntries(Object.entries(TC).map(([k, v]) => [v, k]));
const b36 = (n) => (n < 0 ? "-" : "") + Math.abs(n).toString(36);
const p36 = (s) => (s.startsWith("-") ? -parseInt(s.slice(1), 36) : parseInt(s, 36));

// notes stay UTF-8 (QR byte mode); only separators and % are escaped
const escNote = (s) => s.replace(/[%,;|\n\r]/g, (c) => "%" + c.charCodeAt(0).toString(16).toUpperCase().padStart(2, "0"));
const unescNote = (s) => s.replace(/%([0-9A-F]{2})/g, (_, h) => String.fromCharCode(parseInt(h, 16)));

export function encodeCompact(reports, park) {
  if (!reports.length) return "";
  const lat0 = Math.round(reports[0].lat * 1e5), lon0 = Math.round(reports[0].lon * 1e5);
  const t0 = Math.floor(Date.parse(reports[0].ts) / 60000);
  const recs = reports.map((r) => [TC[r.type], b36(Math.round(r.lat * 1e5) - lat0), b36(Math.round(r.lon * 1e5) - lon0),
    b36(Math.floor(Date.parse(r.ts) / 60000) - t0), r.id.replace(/[^a-zA-Z0-9-]/g, "").slice(0, 12),
    escNote((r.note || "").slice(0, 60)), r.poi ? r.poi.replace(/[^a-z0-9]/gi, "") : ""].join(",").replace(/,$/, ""));
  return ["JS1", park, b36(lat0), b36(lon0), b36(t0), recs.join(";")].join("|");
}

export function decodeCompact(s) {
  const [tag, park, la, lo, t, body] = s.trim().split("|");
  if (tag !== "JS1") throw new Error("bad tag");
  const lat0 = p36(la), lon0 = p36(lo), t0 = p36(t);
  return (body ? body.split(";") : []).map((rec) => {
    const [c, dla, dlo, dt, id, note, poi] = rec.split(",");
    return { ...(poi ? { poi } : {}), id: "q-" + id, park, type: CT[c] || "other", lat: (lat0 + p36(dla)) / 1e5, lon: (lon0 + p36(dlo)) / 1e5,
      ts: new Date((t0 + p36(dt)) * 60000).toISOString(), note: unescNote(note || ""), demo: false };
  });
}

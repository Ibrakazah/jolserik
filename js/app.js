// Jolserik tourist app: park picker + offline download, SVG map, position, nearest, sunset/return, guide, reports.
import { LANGS, LANG_LABEL, t, pick, pickName, setLang, getLang, fmtDist, fmtDur, applyStatic, renderNetBadge } from "./i18n.js";
import "./theme.js";
import { hav, bearing } from "./geo.js";
import { createMap, iconSVG } from "./map.js";
import { sunTimes, naismithHours, fmtClock } from "./sun.js";
import { loadGraph, estimate, eleAt } from "./graph.js";
import * as Q from "./reports.js";

const PACK_CACHE = "jolserik-packs-v1";
const TZ = 5; // Kazakhstan: single time zone UTC+5 since 1 March 2024
const GORGE_MIN = 35; // mountains hide the horizon: treat "dark" as sunset minus 35 min
// winter factor for walking time: Nov–Mar snow and ice (estimate, shown in UI)
const seasonFactor = (month) => ([11, 12, 1, 2, 3].includes(month) ? 1.25 : 1);
const FORECAST_KEY = (id) => "jolserik.forecast." + id;
const $ = (s) => document.querySelector(s);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

const st = {
  index: null, pack: null, graph: null, map: null,
  pos: null, src: null, watch: null, demoId: null, demoTime: "08:30", demoDate: "2026-11-25",
  tab: "near", nearKind: "toilets", nearSel: null, target: null, rtype: null,
};

const NEAR = [
  { key: "toilets", kinds: ["toilets"], icon: "toilets" },
  { key: "water", kinds: ["drinking_water", "spring"], icon: "drinking_water" },
  { key: "parking", kinds: ["parking"], icon: "parking" },
  { key: "viewpoint", kinds: ["viewpoint"], icon: "viewpoint" },
  { key: "shelter", kinds: ["shelter"], icon: "shelter" },
];
const R_ICON = { trash: "🗑️", toilet_broken: "🚻", toilet_missing: "📍", danger: "⚠️", other: "💬", missing: "❓" };
const R_BUTTONS = ["trash", "toilet_broken", "toilet_missing", "danger", "other"];

// ---------------- service worker ----------------
if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});

// ---------------- language + network ----------------
function renderLangs() {
  $("#langs").innerHTML = LANGS.map((l) => `<button type="button" data-l="${l}" aria-pressed="${l === getLang()}">${LANG_LABEL[l]}</button>`).join("");
}
$("#langs").addEventListener("click", (e) => {
  const b = e.target.closest("button[data-l]");
  if (!b) return;
  setLang(b.dataset.l);
  renderAll();
});
function renderNet() {
  renderNetBadge($("#net"));
}
addEventListener("online", () => {
  renderNet();
  if (st.pack) fetchForecast(st.pack.id, st.pack.forecast_points).then(() => { if (st.tab === "sun") renderSun(); }).catch(() => {});
});
addEventListener("offline", renderNet);

function toast(msg) {
  const d = document.createElement("div");
  d.className = "toast"; d.textContent = msg; d.setAttribute("role", "status");
  document.body.appendChild(d);
  setTimeout(() => d.remove(), 2600);
}

// ---------------- park picker + offline download ----------------
async function cachedPack(file) {
  if (!("caches" in window)) return null;
  try { const c = await caches.open(PACK_CACHE); return await c.match(file); } catch { return null; }
}


// start-screen numbers are computed from the packs by pipeline/hero.py (packs/hero.json), not typed by hand
async function renderHero() {
  if (!st.hero) { try { st.hero = await (await fetch("packs/hero.json")).json(); } catch { return; } }
  const h = st.hero, fill = (str) => str.replace(/\{(\w+)\}/g, (_, k) => ({ min: h.toilet_min, date: h.date, start: h.start, km: String(h.zone_km).replace(".", getLang() === "en" || getLang() === "zh" ? "." : ","), after: h.holes_after3_pct }[k] ?? ""));
  const set = (k, v) => { const el = document.querySelector(`[data-hero="${k}"]`); if (el) el.textContent = v; };
  set("n1", fmtDist(h.toilet_m)); set("p1", fill(t("hero_p1")));
  set("n2", h.turn); set("p2", fill(t("hero_p2")));
  set("n3", h.holes_pct + "%"); set("p3", fill(t("hero_p3")));
}

async function renderParks() {
  renderHero();
  if (!st.index) {
    try { st.index = await (await fetch("packs/index.json")).json(); } catch { $("#parkList").innerHTML = `<p class="note">${t("load_err")}</p>`; return; }
  }
  const html = [];
  for (const p of st.index.packs) {
    const have = await cachedPack(p.file);
    let stale = false;
    if (have) { try { const c = await have.clone().json(); stale = c.build !== p.build || !c.graph; } catch { /* ignore */ } }
    const n = Object.entries(p.counts).filter(([k]) => k !== "peak" && k !== "lake").reduce((s, [, v]) => s + v, 0);
    html.push(`<article class="park-card" data-id="${p.id}"><img class="park-art" src="packs/${p.id}-preview.svg" alt="" loading="lazy">
      <div class="park-body"><h2>${esc(pick(p.name))}</h2>
      <div class="park-meta"><span>${iconSVG("toilets", 16)} ${p.counts.toilets || 0}</span><span>${iconSVG("parking", 16)} ${p.counts.parking || 0}</span><span>${iconSVG("viewpoint", 16)} ${p.counts.viewpoint || 0}</span>
      <span>${n} ${t("pois")} · ${p.stories} ${t("stories_n")}</span><span>${(p.bytes / 1024).toFixed(0)} ${t("kb")} · OSM ${p.generated}</span></div>
      <div class="park-actions">${have
        ? `<button class="btn" data-act="open">${t("open")}</button><span class="badge-ok">✓ ${t("saved_offline")}</span>${stale ? `<button class="btn sun small" data-act="dl">⬇ ${t("download")}</button>` : `<button class="btn ghost small" data-act="rm">${t("remove")}</button>`}`
        : `<button class="btn sun" data-act="dl">⬇ ${t("download")}</button><button class="btn ghost small" data-act="open">${t("open")}</button>`}</div>
      <div class="progress" hidden><span></span></div></div></article>`);
  }
  $("#parkList").innerHTML = html.join("");
}

$("#parkList").addEventListener("click", async (e) => {
  const b = e.target.closest("button[data-act]");
  if (!b) return;
  const card = b.closest(".park-card"), id = card.dataset.id;
  const meta = st.index.packs.find((p) => p.id === id);
  if (b.dataset.act === "open") return openPark(id);
  if (b.dataset.act === "rm") { const c = await caches.open(PACK_CACHE); await c.delete(meta.file); return renderParks(); }
  if (b.dataset.act === "dl") {
    b.disabled = true; b.textContent = t("downloading");
    const bar = card.querySelector(".progress"); bar.hidden = false;
    try {
      await download(meta, (f) => { bar.firstElementChild.style.width = (f * 100).toFixed(0) + "%"; });
      await renderParks();
      toast("✓ " + t("saved_offline"));
    } catch (err) {
      b.disabled = false; b.textContent = t("download");
      toast("⚠ " + err.message);
    }
  }
});

// stream the pack with progress, then store it in Cache Storage (survives app updates)
async function download(meta, onProgress) {
  const res = await fetch(meta.file, { cache: "no-store" });
  if (!res.ok) throw new Error(t("load_err") + " (" + res.status + ")");
  const total = Number(res.headers.get("Content-Length")) || meta.bytes;
  const chunks = [];
  let got = 0;
  if (res.body && res.body.getReader) {
    const reader = res.body.getReader();
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      chunks.push(value); got += value.length;
      onProgress(Math.min(1, got / total));
    }
  } else { chunks.push(new Uint8Array(await res.arrayBuffer())); }
  const blob = new Blob(chunks, { type: "application/json" });
  JSON.parse(await blob.text()); // validate before caching
  if ("caches" in window) {
    const c = await caches.open(PACK_CACHE);
    await c.put(meta.file, new Response(blob, { headers: { "Content-Type": "application/json" } }));
  }
  onProgress(1);
  await fetchForecast(meta.id, JSON.parse(await blob.text()).forecast_points).catch(() => {});
}

// 3-day forecast for the low and high point of the park, cached with a timestamp (shown offline)
async function fetchForecast(id, points) {
  if (!points?.length || !navigator.onLine) return null;
  const q = new URLSearchParams({
    latitude: points.map((p) => p.lat).join(","), longitude: points.map((p) => p.lon).join(","),
    elevation: points.map((p) => p.ele).join(","),
    daily: "temperature_2m_min,temperature_2m_max,snowfall_sum,wind_gusts_10m_max",
    timezone: "Asia/Almaty", forecast_days: "3",
  });
  const r = await fetch("https://api.open-meteo.com/v1/forecast?" + q, { cache: "no-store" });
  if (!r.ok) return null;
  let data = await r.json();
  if (!Array.isArray(data)) data = [data];
  const rec = { fetched: new Date().toISOString(), points: points.map((p, i) => ({ role: p.role, label: p.label, ele: p.ele, daily: data[i]?.daily })) };
  try { localStorage.setItem(FORECAST_KEY(id), JSON.stringify(rec)); } catch { /* ignore */ }
  return rec;
}
function cachedForecast(id) { try { return JSON.parse(localStorage.getItem(FORECAST_KEY(id))); } catch { return null; } }

// offline copy first; if the index says a newer build exists and we are online, refresh the copy
async function loadPack(meta) {
  const hit = await cachedPack(meta.file);
  if (hit) {
    const p = await hit.json();
    if ((p.build === meta.build && p.graph) || !navigator.onLine) return p;
    try { await download(meta, () => {}); const again = await cachedPack(meta.file); if (again) return again.json(); } catch { if (p.graph) return p; }
  }
  const r = await fetch(meta.file);
  if (!r.ok) throw new Error(t("load_err") + " (" + r.status + ")");
  return r.json();
}

// ---------------- open park ----------------
async function openPark(id) {
  const meta = st.index.packs.find((p) => p.id === id);
  try { st.pack = await loadPack(meta); } catch (e) { toast("⚠ " + e.message); return; }
  st.graph = loadGraph(st.pack);
  // refresh the forecast opportunistically when online and older than 3 h
  const fc = cachedForecast(id);
  if (navigator.onLine && (!fc || Date.now() - Date.parse(fc.fetched) > 3 * 3600e3)) fetchForecast(id, st.pack.forecast_points).then(() => { if (st.tab === "sun") renderSun(); }).catch(() => {});
  st.nearSel = null; st.target = null; st.pos = null;
  try { localStorage.setItem("jolserik.park", id); } catch { /* ignore */ }
  $("#screenParks").hidden = true;
  $("#screenMap").hidden = false;
  st.map = createMap($("#map"), st.pack, { onPoi: openPoi });
  fillDemoSelect();
  if (location.hash !== "#" + id) history.replaceState(null, "", "#" + id);
  renderAll();
}
function goHome() {
  stopGps();
  $("#screenMap").hidden = true; $("#screenParks").hidden = false;
  st.pack = null;
  history.replaceState(null, "", location.pathname);
  renderAll();
}
$("#btnHome").addEventListener("click", goHome);

// ---------------- position: GPS + demo ----------------
function setPos(p, src) {
  st.pos = p; st.src = src;
  st.map?.setMe(p);
  renderPosUI();
  renderPanel();
}
function stopGps() {
  if (st.watch != null) navigator.geolocation.clearWatch(st.watch);
  st.watch = null;
}
$("#btnGps").addEventListener("click", () => {
  $("#demoBox").hidden = true;
  stopGps();
  if (!navigator.geolocation) { msg(t("gps_err")); return; }
  st.src = "gps"; st.pos = null; st.map.setMe(null);
  msg(t("gps_wait"));
  renderPosUI();
  let first = true;
  st.watch = navigator.geolocation.watchPosition((g) => {
    const p = { lat: g.coords.latitude, lon: g.coords.longitude, acc: g.coords.accuracy };
    setPos(p, "gps");
    const [s, w, n, e] = st.pack.bbox;
    const far = hav(p.lat, p.lon, (s + n) / 2, (w + e) / 2) > 30000;
    msg(far ? t("gps_far") : `${t("accuracy")} ±${Math.round(p.acc)} ${t("scale_m")}`);
    if (first && !far) st.map.centerOn(p.lat, p.lon, 4);
    first = false;
  }, () => { msg(t("gps_err")); }, { enableHighAccuracy: true, maximumAge: 10000, timeout: 30000 });
});
$("#btnDemo").addEventListener("click", () => {
  stopGps();
  $("#demoBox").hidden = false;
  applyDemo();
});
$("#demoSel").addEventListener("change", applyDemo);
$("#demoTime").addEventListener("change", () => { st.demoTime = $("#demoTime").value; renderPanel(); });
$("#demoDate").addEventListener("change", () => { st.demoDate = $("#demoDate").value; renderPanel(); });
function fillDemoSelect() {
  $("#demoSel").innerHTML = st.pack.demo_positions.map((d) => `<option value="${d.id}">${esc(pick(d.label))}</option>`).join("");
  if (st.demoId && st.pack.demo_positions.some((d) => d.id === st.demoId)) $("#demoSel").value = st.demoId;
}
function applyDemo() {
  const d = st.pack.demo_positions.find((x) => x.id === $("#demoSel").value) || st.pack.demo_positions[0];
  st.demoId = d.id;
  // demo mode is reproducible: fixed date and morning start unless the presenter changed them
  if (!st.demoTime) st.demoTime = "08:30";
  if (!st.demoDate) st.demoDate = "2026-11-25";
  $("#demoTime").value = st.demoTime; $("#demoDate").value = st.demoDate;
  msg("");
  setPos({ lat: d.lat, lon: d.lon, acc: 0 }, "demo");
  st.map.centerOn(d.lat, d.lon, 3.5);
}
function msg(s) { $("#posMsg").textContent = s; $("#posMsg").hidden = !s; }
function renderPosUI() {
  $("#btnGps").setAttribute("aria-pressed", st.src === "gps");
  $("#btnDemo").setAttribute("aria-pressed", st.src === "demo");
}
$("#zin").addEventListener("click", () => st.map.zoomIn());
$("#zout").addEventListener("click", () => st.map.zoomOut());
$("#zall").addEventListener("click", () => st.map.fitAll());
$("#zme").addEventListener("click", () => { if (st.pos) st.map.centerOn(st.pos.lat, st.pos.lon, 3); else toast(t("pos_none")); });

// ---------------- tabs ----------------
document.querySelector(".tabs").addEventListener("click", (e) => {
  const b = e.target.closest("button[data-tab]");
  if (!b) return;
  st.tab = b.dataset.tab;
  renderPanel();
});
function renderPanel() {
  if (!st.pack) return;
  document.querySelectorAll(".tabs button").forEach((b) => b.setAttribute("aria-selected", b.dataset.tab === st.tab));
  for (const k of ["near", "sun", "guide", "report"]) $("#p-" + k).hidden = k !== st.tab;
  ({ near: renderNear, sun: renderSun, guide: renderGuide, report: renderReport })[st.tab]();
}

const poiName = (p) => pickName(p.names) || p.name || t("unnamed");
const arrow = (deg) => `<svg class="arrow" viewBox="0 0 24 24" style="transform:rotate(${deg.toFixed(0)}deg)"><path d="M12 2l6 18-6-4-6 4z" fill="currentColor"/></svg>`;

// ---------------- nearest ----------------
const hrs = (e) => naismithHours(e.dist, e.ascent) * seasonFactor(nowAlmaty().m);
function renderNear() {
  const el = $("#p-near");
  const chips = NEAR.map((n) => `<button class="chip" data-k="${n.key}" aria-pressed="${st.nearKind === n.key}">${iconSVG(n.icon, 28)}<span>${t("k_" + n.key)}</span></button>`).join("");
  let body = "";
  if (!st.pos) body = `<p class="note">${t("pos_none")}</p>`;
  else {
    const def = NEAR.find((n) => n.key === st.nearKind);
    // take the 6 nearest in a straight line, then rank them by walking time along the trail graph
    const list = st.pack.pois.filter((p) => def.kinds.includes(p.kind))
      .map((p) => ({ p, d: hav(st.pos.lat, st.pos.lon, p.lat, p.lon), b: bearing(st.pos.lat, st.pos.lon, p.lat, p.lon) }))
      .sort((a, b) => a.d - b.d).slice(0, 6)
      .map((x) => { const e = estimate(st.graph, st.pos, x.p); return { ...x, e, h: hrs(e) }; })
      .sort((a, b) => a.h - b.h).slice(0, 4);
    if (!list.length) body = `<p class="note">${t("none_type")}</p>`;
    else {
      if (!st.nearSel || !list.some((x) => x.p.id === st.nearSel)) st.nearSel = list[0].p.id;
      // always recompute the selected route (new GPS fix, coming back from the Sunset tab)
      const sel = list.find((x) => x.p.id === st.nearSel);
      st.nearEst = sel.e;
      st.map.setRoute(sel.e);
      st.map.highlight(sel.p.id);
      body = `<div class="list">${list.map(({ p, d, b, e, h }) => {
        const main = e.method === "trail" ? `${fmtDist(e.dist)} ${t("by_trail_time")}` : t("no_path");
        const sub = `${t("straight")} ${fmtDist(d)}${p.kind === "spring" ? " · " + t("spring_note") : ""}`;
        return `<button class="item ${p.id === st.nearSel ? "active" : ""}" data-id="${p.id}">${iconSVG(p.kind, 34)}<span><span class="t1">${esc(pickName(p.names) || t("k_" + p.kind))}</span><br><span class="t2">${esc(main)} · ${arrow(b)} ${esc(sub)}</span></span><span class="dist">≈ ${fmtDur(h)}<small>${e.ascent >= 5 ? `↑${Math.round(e.ascent)} ${t("scale_m")} ${t("ascent")}` : t("walk")}</small></span></button>`;
      }).join("")}</div><p class="note">${t("estimate_note")}${seasonFactor(nowAlmaty().m) > 1 ? " ❄ " + t("winter") + "." : ""}</p>`;
    }
  }
  el.innerHTML = `<h3>${t("nearest")}</h3><div class="chips">${chips}</div>${body}`;
}
function selectNear(p, rerender = true) {
  st.nearSel = p.id;
  st.nearEst = estimate(st.graph, st.pos, p);
  st.map.setRoute(st.nearEst);
  st.map.highlight(p.id);
  if (rerender) { st.map.fitPoints([[st.pos.lat, st.pos.lon], [p.lat, p.lon]]); renderNear(); }
}
$("#p-near").addEventListener("click", (e) => {
  const c = e.target.closest(".chip");
  if (c) { st.nearKind = c.dataset.k; st.nearSel = null; renderNear(); const s = st.pack.pois.find((p) => p.id === st.nearSel); if (s && st.pos) st.map.fitPoints([[st.pos.lat, st.pos.lon], [s.lat, s.lon]]); return; }
  const it = e.target.closest(".item");
  if (it) selectNear(st.pack.pois.find((p) => p.id === it.dataset.id));
});

// ---------------- sunset + return ----------------
function nowAlmaty() {
  const d = new Date(Date.now() + TZ * 3600 * 1000); // shift so UTC fields read Almaty wall clock
  let min = d.getUTCHours() * 60 + d.getUTCMinutes() + d.getUTCSeconds() / 60;
  if (st.src === "demo" && st.demoTime) { const [h, m] = st.demoTime.split(":").map(Number); min = h * 60 + m; }
  if (st.src === "demo" && /^\d{4}-\d{2}-\d{2}$/.test(st.demoDate || "")) {
    const [y, mo, dd] = st.demoDate.split("-").map(Number);
    return { y, m: mo, d: dd, min };
  }
  return { y: d.getUTCFullYear(), m: d.getUTCMonth() + 1, d: d.getUTCDate(), min };
}
function bestParking(from) {
  let best = null;
  for (const p of st.pack.pois.filter((x) => x.kind === "parking")) {
    const e = estimate(st.graph, from, p);
    const h = hrs(e);
    if (!best || h < best.h) best = { p, e, h };
  }
  return best;
}
function verdictHTML(startMin, hours, darkMin) {
  const finish = startMin + hours * 60, margin = darkMin - finish;
  const cls = margin >= 30 ? "ok" : margin >= 0 ? "tight" : "bad";
  const word = margin >= 30 ? t("you_make_it") : margin >= 0 ? t("tight") : t("no_time");
  const tail = margin >= 0 ? `${t("margin")} ${fmtDur(margin / 60)}` : `${t("late_by")} ${fmtDur(-margin / 60)}`;
  return `<div class="verdict ${cls}"><b>${word}</b>${t("walk")} ≈ ${fmtDur(hours)} → ${fmtClock(finish)} · ${tail}</div>`;
}
function routeKV(e) {
  return `<div class="kv"><span>${fmtDist(e.dist)}</span><span>${t("ascent")} ↑${Math.round(e.ascent)} ${t("scale_m")}</span><span>${e.method === "trail" ? t("method_trail") : t("no_path")}</span></div>`;
}
function weatherHTML() {
  const fc = cachedForecast(st.pack.id);
  if (!fc) return `<div class="card"><h3>${t("weather")}</h3><p class="note">${t("weather_none")}</p></div>`;
  const loc = getLang() === "zh" ? "zh-CN" : getLang() === "en" ? "en-GB" : "ru-RU";
  const rows = fc.points.filter((p) => p.daily).map((p) => {
    const d = p.daily;
    const days = d.time.map((day, i) => `<div><b>${day.slice(8, 10)}.${day.slice(5, 7)}</b><br>${Math.round(d.temperature_2m_min[i])}…${Math.round(d.temperature_2m_max[i])}°<br><span class="note">${t("w_snow")} ${(Math.round(d.snowfall_sum[i] * 10) / 10).toLocaleString(loc)} ${t("cm")}<br>${t("w_gust")} ${Math.round(d.wind_gusts_10m_max[i] / 3.6)} ${t("ms")}</span></div>`).join("");
    return `<div class="note" style="margin-top:6px">${t(p.role === "low" ? "w_low" : "w_high")}: ${esc(pickName(p.label) || pick(p.label))}, ${p.ele} ${t("scale_m")}</div><div class="sunrow" style="text-align:left">${days}</div>`;
  }).join("");
  return `<div class="card"><h3>${t("weather")}</h3>${rows}<p class="note">${t("weather_src")} ${new Date(fc.fetched).toLocaleString(loc, { timeZone: "Asia/Almaty", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })}</p></div>`;
}
function renderSun() {
  const el = $("#p-sun");
  const now = nowAlmaty();
  const c = st.pack.center;
  const sun = sunTimes(now.y, now.m, now.d, st.pos?.lat ?? c[0], st.pos?.lon ?? c[1], TZ);
  const dark = sun.sunset - GORGE_MIN;
  const left = dark - now.min;
  const night = now.min < sun.sunrise;   // before sunrise it is dark too: never say "you will make it"
  const nightCard = `<div class="verdict bad"><b>${t("night_now")}</b>${t("until_sunrise")}: ${fmtDur((sun.sunrise - now.min) / 60)} (${fmtClock(sun.sunrise)})</div>`;
  const pct = (m) => Math.max(0, Math.min(100, (m / 1440) * 100));
  let html = `<div class="card"><div class="sunrow">
      <div><div class="v">${fmtClock(sun.sunrise)}</div><div class="k">${t("sunrise")}</div></div>
      <div><div class="v" style="color:var(--sun)">${fmtClock(sun.sunset)}</div><div class="k">${t("sunset")}</div></div>
      <div><div class="v">${fmtClock(dark)}</div><div class="k">${t("dark_at")}</div></div></div>
      <div class="daybar" id="daybar" style="background:linear-gradient(90deg,var(--day-night) 0%,var(--day-night) ${pct(sun.sunrise - 40)}%,var(--day-dawn) ${pct(sun.sunrise + 30)}%,var(--day-noon) ${pct(sun.noon)}%,var(--day-dusk) ${pct(dark - 20)}%,var(--day-night) ${pct(dark + 20)}%,var(--day-night) 100%)"><span class="now" style="left:${pct(now.min)}%"></span></div>
      <div class="note">${now.d}.${String(now.m).padStart(2, "0")}.${now.y} · ${fmtClock(now.min)} · ${t("tz_note")}${st.src === "demo" && st.demoTime ? " · " + t("demo_time") : ""} · ${night ? `${t("until_sunrise")}: ${fmtDur((sun.sunrise - now.min) / 60)}` : left > 0 ? `${t("until_sunset")}: ${fmtDur(left / 60)}` : t("after_sunset")}</div>
      <p class="note" style="margin:6px 0 0">⛰ ${t("gorge")}.</p></div>`;
  if (!st.pos) { el.innerHTML = html + `<p class="note">${t("need_pos")}</p>` + weatherHTML(); return; }
  const pos = { ...st.pos, ele: eleAt(st.graph, st.pos.lat, st.pos.lon) };
  // round trip planner + turnaround point
  const targets = [];
  for (const p of st.pack.pois) {
    // goals: lakes, sights and named places only (unnamed viewpoints are not meaningful goals)
    if (!(["lake", "attraction"].includes(p.kind) || (["viewpoint", "camp_site", "shelter"].includes(p.kind) && pickName(p.names)))) continue;
    if (targets.some((x) => x.p.kind === p.kind && hav(x.p.lat, x.p.lon, p.lat, p.lon) < 120)) continue;
    targets.push({ p, d: hav(pos.lat, pos.lon, p.lat, p.lon) });
  }
  const major = (x) => (x.p.kind === "lake" || x.p.kind === "attraction" ? 0 : 1);
  targets.sort((a, b) => major(a) - major(b) || a.d - b.d);
  if (!st.target || !targets.some((x) => x.p.id === st.target)) {
    const far = targets.filter((x) => !major(x)).find((x) => x.d > 1500);
    st.target = (far || targets[0])?.p.id;
  }
  html += `<div class="card"><h3>${t("turn_title")}</h3><label class="field"><span class="sr">${t("pick_target")}</span><select id="tripSel">${targets.map(({ p, d }) =>
    `<option value="${p.id}" ${p.id === st.target ? "selected" : ""}>${esc(t("k_" + p.kind))}: ${esc(poiName(p))} · ${fmtDist(d)}</option>`).join("")}</select></label>`;
  const tp = st.pack.pois.find((p) => p.id === st.target);
  let walkBar = "";
  if (tp) {
    const there = estimate(st.graph, pos, tp);
    const from = bestParking({ ...tp });
    const hThere = hrs(there);
    const hBack = from ? from.h : hThere;
    const turn = dark - hBack * 60;           // latest time to leave the goal
    const arrive = now.min + hThere * 60;
    const cls = turn < now.min ? "bad" : arrive > turn ? "bad" : turn - arrive < 30 ? "tight" : "ok";
    if (night) html += nightCard;
    else html += `<div class="verdict ${cls}" style="margin-top:4px">${turn < now.min ? `<b>${t("turn_now")}</b>` : `${t("turn_by")}<b style="font-size:30px">${fmtClock(turn)}</b>`}
      ${turn >= now.min ? (arrive <= turn ? `${t("turn_reach")} ${fmtClock(arrive)}` : t("turn_fail")) : ""}</div>`;
    html += `<div class="kv"><b>${t("there")}:</b> ${fmtDist(there.dist)} · ↑${Math.round(there.ascent)} ${t("scale_m")} · ≈ ${fmtDur(hThere)} · ${there.method === "trail" ? t("method_trail") : t("no_path")}</div>`;
    if (from) html += `<div class="kv"><b>${t("back")}:</b> ${fmtDist(from.e.dist)} · ↑${Math.round(from.e.ascent)} ${t("scale_m")} · ≈ ${fmtDur(hBack)} (${esc(t("k_parking"))})</div>`;
    walkBar = `<span class="walk" style="left:${pct(now.min)}%;width:${Math.max(0.5, pct(now.min + (hThere + hBack) * 60) - pct(now.min))}%"></span>`;
    st.map.setRoute(there); st.map.highlight(tp.id);
  }
  html += `<p class="note">${t("estimate_note")}${seasonFactor(now.m) > 1 ? " ❄ " + t("winter") + "." : ""}</p></div>`;
  const back = bestParking(pos);
  if (back) html += `<div class="card"><h3>${iconSVG("parking", 22)} ${t("return_to")}</h3>${routeKV(back.e)}${night ? nightCard : verdictHTML(now.min, back.h, dark)}</div>`;
  html += weatherHTML();
  el.innerHTML = html;
  if (walkBar) $("#daybar").insertAdjacentHTML("afterbegin", walkBar);
}
$("#p-sun").addEventListener("change", (e) => {
  if (e.target.id === "tripSel") { st.target = e.target.value; renderSun(); const p = st.pack.pois.find((x) => x.id === st.target); if (p && st.pos) st.map.fitPoints([[st.pos.lat, st.pos.lon], [p.lat, p.lon]]); }
});

// ---------------- guide ----------------
function mtNote() { const n = t("mt_note"); return n ? `<p class="mt">${n}</p>` : ""; }
function renderGuide() {
  const el = $("#p-guide");
  const park = st.pack.stories.find((s) => !s.poi);
  const items = st.pack.stories.filter((s) => s.poi).map((s) => ({ s, p: st.pack.pois.find((p) => p.id === s.poi) })).filter((x) => x.p);
  if (st.pos) items.sort((a, b) => hav(st.pos.lat, st.pos.lon, a.p.lat, a.p.lon) - hav(st.pos.lat, st.pos.lon, b.p.lat, b.p.lon));
  el.innerHTML = `${park ? `<div class="card"><h3>${esc(pick(park.title))}</h3><p>${esc(pick(park.text))}</p>${mtNote()}</div>` : ""}
    <div class="list">${items.map(({ s, p }) => `<button class="item" data-id="${p.id}">${iconSVG(p.kind === "lake" ? "drinking_water" : p.kind, 34)}<span><span class="t1">${esc(pick(s.title))}</span><br><span class="t2">${esc(t("k_" + p.kind))}${p.ele ? ` · ${p.ele} ${t("scale_m")}` : ""}</span></span><span class="dist">${st.pos ? fmtDist(hav(st.pos.lat, st.pos.lon, p.lat, p.lon)) : ""}<small>${st.pos ? t("straight") : ""}</small></span></button>`).join("")}</div>
    ${phrasesHTML()}
    <details class="card" style="margin-top:12px"><summary>${t("rules")}</summary><ul>${(st.pack.rules[getLang()] || st.pack.rules.ru).map((r) => `<li>${esc(r)}</li>`).join("")}</ul></details>
    <details class="card"><summary>${t("trash")}</summary><ul>${(st.pack.trash[getLang()] || st.pack.trash.ru).map((r) => `<li>${esc(r)}</li>`).join("")}</ul></details>
    <p class="note">${t("data_src")}: ${esc(st.pack.source)}, ${esc(st.pack.generated)} · ${esc(st.pack.elevation_source)}</p>`;
}
function phrasesHTML() {
  const ph = st.pack.phrases || [];
  if (!ph.length) return "";
  return `<details class="card" style="margin-top:12px" ${getLang() === "zh" ? "open" : ""}><summary>🀄 ${t("phrases")}</summary>
    <div class="list" style="margin-top:8px">${ph.map((x) => `<button class="item phrase" data-ph="${x.id}" style="grid-template-columns:1fr"><span><span class="t1" style="font-size:18px">${esc(x.zh)}</span><br><span class="t2">${esc(x.kk)}<br>${esc(x.ru)}</span></span></button>`).join("")}</div>
    <p class="mt">${t("phrases_note")}</p></details>`;
}
$("#p-guide").addEventListener("click", (e) => {
  const ph = e.target.closest(".phrase");
  if (ph) {
    const x = st.pack.phrases.find((y) => y.id === ph.dataset.ph);
    $("#dlgIcon").innerHTML = ""; $("#dlgTitle").textContent = "🀄";
    $("#dlgBody").innerHTML = `<p style="font-size:30px;line-height:1.3;margin:0 0 14px">${esc(x.zh)}</p><p style="font-size:26px;line-height:1.3;margin:0 0 10px"><b>${esc(x.kk)}</b></p><p style="font-size:22px;line-height:1.3">${esc(x.ru)}</p><p class="note">${esc(x.en)}</p><p class="mt">${t("phrases_note")}</p>`;
    $("#dlgBody").onclick = null;
    $("#dlg").showModal();
    return;
  }
  const it = e.target.closest(".item");
  if (it) openPoi(st.pack.pois.find((p) => p.id === it.dataset.id));
});

// ---------------- POI dialog ----------------
function openPoi(p) {
  if (!p) return;
  const story = st.pack.stories.find((s) => s.poi === p.id);
  $("#dlgIcon").innerHTML = iconSVG(p.kind === "lake" ? "drinking_water" : p.kind, 34);
  $("#dlgTitle").textContent = story ? pick(story.title) : (pickName(p.names) || t("k_" + p.kind));
  const dist = st.pos ? `${fmtDist(hav(st.pos.lat, st.pos.lon, p.lat, p.lon))} ${t("straight")} ${t("from_you")}` : "";
  $("#dlgBody").innerHTML = `<div class="kv" style="margin:0 0 10px"><span>${esc(t("k_" + p.kind))}</span>${p.ele ? `<span>${t("elevation")} ${p.ele} ${t("scale_m")}${p.ele_src && p.ele_src !== "dem" ? ` (${esc(p.ele_src)})` : ""}</span>` : ""}${dist ? `<span>${dist}</span>` : ""}</div>
    ${p.kind === "spring" ? `<p>${t("spring_note")}</p>` : ""}
    ${story ? `<p>${esc(pick(story.text))}</p>${mtNote()}` : ""}
    <div class="row"><button class="btn small" data-a="map">${t("show_map")}</button>${st.pos ? `<button class="btn sun small" data-a="trip">${t("go_here")}</button>` : ""}</div>
    ${p.kind !== "lake" && p.kind !== "peak" ? `<div class="row"><button class="btn ghost small" data-a="missing">❓ ${t("missing_btn")}</button></div>` : ""}
    <p class="note" style="margin-top:10px">OSM ${esc(p.id)} · ${t("osm_date")} ${esc(st.pack.generated)}</p>`;
  $("#dlgBody").onclick = (e) => {
    const a = e.target.closest("button[data-a]")?.dataset.a;
    if (!a) return;
    $("#dlg").close();
    st.map.highlight(p.id);
    if (a === "map") st.map.centerOn(p.lat, p.lon, 3);
    if (a === "missing") {
      Q.addOwn({ id: Q.uuid(), park: st.pack.id, type: "missing", poi: p.id, lat: p.lat, lon: p.lon, ts: new Date().toISOString(),
        note: `${t("k_" + p.kind)}${pickName(p.names) ? " " + pickName(p.names) : ""}`.slice(0, 60), demo: false, src: "poi" });
      toast(t("missing_saved"));
      if (st.tab === "report") renderReport();
      return;
    }
    if (a === "trip") { st.target = p.id; st.tab = "sun"; renderPanel(); st.map.fitPoints([[st.pos.lat, st.pos.lon], [p.lat, p.lon]]); }
  };
  $("#dlg").showModal();
}
$("#dlgX").addEventListener("click", () => $("#dlg").close());
$("#dlg").addEventListener("click", (e) => { if (e.target === $("#dlg")) $("#dlg").close(); });

// ---------------- reports ----------------
function renderReport() {
  const el = $("#p-report");
  const mine = Q.listOwn().filter((r) => r.park === st.pack.id);
  const pending = mine.filter((r) => !r.exported);
  el.innerHTML = `<h3>${t("tab_report")}</h3>
    <div class="rtypes">${R_BUTTONS.map((k) => `<button class="rtype" data-t="${k}" aria-pressed="${st.rtype === k}"><span class="em">${R_ICON[k]}</span>${t("r_" + k)}</button>`).join("")}</div>
    <textarea id="rnote" maxlength="60" placeholder="${esc(t("note_ph"))}"></textarea><div class="note" id="rcount" style="text-align:right">0 / 60</div>
    <div class="note">📍 ${st.pos ? t("report_where") : t("report_center")}</div>
    <div class="row"><button class="btn sun" id="rsave" ${st.rtype ? "" : "disabled"}>${t("save_report")}</button></div>
    <div class="card queue" style="margin-top:14px">
      <div><span class="count">${pending.length}</span> ${pending.length ? t("queue_saved") : t("queue_empty")}</div>
      ${mine.slice(-6).reverse().map((r) => `<div class="qitem"><span>${R_ICON[r.type]} ${esc(t("r_" + r.type))}${r.note ? " — " + esc(r.note) : ""}</span><span class="note">${new Date(r.ts).toLocaleString(getLang() === "zh" ? "zh-CN" : getLang() === "en" ? "en-GB" : "ru-RU", { timeZone: "Asia/Almaty", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })} · ${r.exported ? "✓ " + t("handed") : "⏳"}</span></div>`).join("")}
      ${pending.length ? `<div class="row"><button class="btn small" id="rqr">▦ ${t("show_qr")}</button><button class="btn sec small" id="rfile">⬇ ${t("save_file")}</button></div>` : ""}
    </div>
    <p class="note">${t("why_no_server")} <a href="admin.html">${t("admin_link")} →</a></p>`;
}
$("#p-report").addEventListener("input", (e) => { if (e.target.id === "rnote") $("#rcount").textContent = `${e.target.value.length} / 60`; });
$("#p-report").addEventListener("click", (e) => {
  const tb = e.target.closest(".rtype");
  if (tb) { st.rtype = tb.dataset.t; const note = $("#rnote").value; renderReport(); $("#rnote").value = note; return; }
  if (e.target.closest("#rsave")) {
    const [clat, clon] = st.map.center();
    const p = st.pos || { lat: clat, lon: clon };
    Q.addOwn({ id: Q.uuid(), park: st.pack.id, type: st.rtype, lat: +p.lat.toFixed(6), lon: +p.lon.toFixed(6), ts: new Date().toISOString(), note: $("#rnote").value.trim().slice(0, 60), demo: false, src: st.src || "map" });
    st.rtype = null;
    toast(t("saved_ok"));
    renderReport();
    return;
  }
  if (e.target.closest("#rqr")) return showQR();
  if (e.target.closest("#rfile")) return saveFile();
});
function pendingReports() { return Q.listOwn().filter((r) => r.park === st.pack.id && !r.exported); }
function showQR() {
  const reps = pendingReports();
  const s = Q.encodeCompact(reps, st.pack.id);
  $("#dlgIcon").innerHTML = "";
  $("#dlgTitle").textContent = t("show_qr");
  let svg = "", ok = true;
  try {
    window.qrcode.stringToBytes = window.qrcode.stringToBytesFuncs["UTF-8"];
    const qr = window.qrcode(0, "M");
    qr.addData(s, "Byte");
    qr.make();
    svg = qr.createSvgTag({ cellSize: 4, margin: 2, scalable: true });
  } catch { ok = false; }
  $("#dlgBody").innerHTML = ok
    ? `<div class="qrbox">${svg}</div><p class="note" style="margin-top:10px">${t("qr_hint")} (${reps.length})</p><code class="blob">${esc(s)}</code>
    <div class="row"><button class="btn small" data-a="done">✓ ${t("mark_handed")}</button></div>`
    : `<p>${t("qr_too_big")}</p><div class="row"><button class="btn small" data-a="file">⬇ ${t("save_file")}</button></div>`;
  $("#dlgBody").onclick = (e) => {
    if (e.target.closest("button[data-a=done]")) { Q.markExported(reps.map((r) => r.id)); $("#dlg").close(); renderReport(); }
    if (e.target.closest("button[data-a=file]")) { $("#dlg").close(); saveFile(); }
  };
  $("#dlg").showModal();
}
function saveFile() {
  const reps = pendingReports();
  const blob = new Blob([Q.toJSONFile(reps)], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `jolserik-reports-${st.pack.id}-${new Date().toISOString().slice(0, 16).replace(/[:T]/g, "-")}.json`;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  Q.markExported(reps.map((r) => r.id));
  renderReport();
}

// ---------------- render all ----------------
function renderAll() {
  applyStatic();
  renderLangs();
  renderNet();
  $("#parkTitle").textContent = st.pack ? pick(st.pack.short || st.pack.name) : t("tagline");
  $("#parkTitle").title = st.pack ? pick(st.pack.name) : t("tagline");
  document.title = st.pack ? `${pick(st.pack.name)} · Jolserik` : "Jolserik";
  if (st.pack) {
    fillDemoSelect();
    st.map?.relabel();
    renderPanel();
  } else renderParks();
}

// boot
setLang(getLang());
renderAll();
(async () => {
  const want = location.hash.slice(1);
  if (want) {
    if (!st.index) { try { st.index = await (await fetch("packs/index.json")).json(); } catch { return; } }
    if (st.index.packs.some((p) => p.id === want)) openPark(want);
  }
})();
// re-evaluate sunset countdown every minute
setInterval(() => { if (st.pack && st.tab === "sun") renderSun(); }, 60000);

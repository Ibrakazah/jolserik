// Park panel. Main layer: coverage holes on the OSM trail graph + greedy placement of new toilets/bins.
// Second layer: tourist reports (local + imported via QR/file + demo) clustered by plain rules.
import { LANGS, LANG_LABEL, t, pick, pickName, setLang, getLang, fmtDist, applyStatic } from "./i18n.js";
import { hav } from "./geo.js";
import { createMap } from "./map.js";
import { cluster, recommend } from "./cluster.js";
import { loadGraph, snapFacilities, zoneEdges, coverage } from "./graph.js";
import * as Q from "./reports.js";

const PACK_CACHE = "jolserik-packs-v1";
const $ = (s) => document.querySelector(s);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const COLORS = { trash: "#c8642b", toilet_broken: "#7b4fa3", toilet_missing: "#2f5f9e", danger: "#b5432f", other: "#5f6f66" };
const R_ICON = { trash: "🗑️", toilet_broken: "🚻", toilet_missing: "📍", danger: "⚠️", other: "💬", missing: "❓" };
COLORS.missing = "#6b5a3e";

const st = { index: null, park: "kolsai", pack: null, map: null, demo: [], clusters: [], sel: -1,
  graph: null, covKind: "toilets", thr: 15, zone: 1, n: 0, cov: null };

if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});

async function loadPack(meta) {
  const file = meta.file;
  let cached = null;
  try { if ("caches" in window) { const hit = await (await caches.open(PACK_CACHE)).match(file); if (hit) cached = await hit.json(); } } catch { /* ignore */ }
  if (cached && cached.graph && (cached.build === meta.build || !navigator.onLine)) return cached;
  try {
    const r = await fetch(file);
    if (!r.ok) throw new Error(String(r.status));
    return await r.json();
  } catch (e) {
    if (cached && cached.graph) return cached;
    throw e;
  }
}

// download a pack into the offline cache from the panel itself
async function downloadPack(meta) {
  const r = await fetch(meta.file, { cache: "no-store" });
  if (!r.ok) throw new Error(String(r.status));
  const blob = await r.blob();
  if ("caches" in window) await (await caches.open(PACK_CACHE)).put(meta.file, new Response(blob, { headers: { "Content-Type": "application/json" } }));
}

function toast(msg) {
  const d = document.createElement("div");
  d.className = "toast"; d.textContent = msg; d.setAttribute("role", "status");
  document.body.appendChild(d);
  setTimeout(() => d.remove(), 2800);
}

function allReports() {
  const imp = Q.listImported().map((r) => ({ ...r, origin: "imported" }));
  // own reports already received via QR/file are counted once, as "imported"
  const own = $("#showOwn").checked ? Q.listOwn().filter((r) => !r.exported && !Q.isAccepted(r)).map((r) => ({ ...r, origin: "own" })) : [];
  const demo = $("#showDemo").checked ? st.demo.map((r) => ({ ...r, origin: "demo" })) : [];
  return [...own, ...imp, ...demo].filter((r) => (r.park || "kolsai") === st.park);
}


function nearestNamed(lat, lon) {
  let best = null;
  for (const p of st.pack.pois) {
    if (!p.names && !p.name) continue;
    const d = hav(lat, lon, p.lat, p.lon);
    if (!best || d < best.d) best = { p, d };
  }
  return best;
}
function nearestToilet(lat, lon) {
  let best = null;
  for (const p of st.pack.pois.filter((x) => x.kind === "toilets")) {
    const d = hav(lat, lon, p.lat, p.lon);
    if (!best || d < best) best = d;
  }
  return best;
}

function actionText(c) {
  const code = recommend(c);
  let txt = t("a_" + code);
  if (code === "consider_toilet" || code === "signpost_toilet") {
    const d = nearestToilet(c.lat, c.lon);
    txt += " " + (d == null ? t("no_toilet_in_pack") : fmtDist(d));
  }
  return txt;
}

const fmtTime = (iso) => new Date(iso).toLocaleString(getLang() === "zh" ? "zh-CN" : getLang() === "en" ? "en-GB" : "ru-RU",
  { timeZone: "Asia/Almaty", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });

// ---------- coverage holes (main layer) ----------
function computeCoverage() {
  if (!st.graph) return;
  const g = st.graph;
  const parking = snapFacilities(g, st.pack.pois.filter((p) => p.kind === "parking"));
  const zone = zoneEdges(g, parking, st.zone);
  const src = snapFacilities(g, st.pack.pois.filter((p) => p.kind === st.covKind));
  st.cov = { ...coverage(g, src, st.thr, 5, zone), zone, nSrc: src.length };
}

const num = (x, d = 1) => x.toFixed(d).replace(".", getLang() === "en" || getLang() === "zh" ? "." : ",");
function renderCoverage() {
  if (!st.cov) return;
  const c = st.cov, step = c.steps[Math.min(st.n, c.steps.length - 1)], base = c.steps[0];
  $("#covN").textContent = st.n;
  const kindName = t(st.covKind === "toilets" ? "cov_toilets" : "cov_bins").toLowerCase();
  $("#covResult").innerHTML = `<div class="cov-big"><span class="note">${t("cov_was")}</span><b style="color:var(--bad)">${num(base.holePct)}%</b>
    ${st.n ? `<span>→</span><span class="note">${t("cov_now")} (+${st.n})</span><b style="color:var(--ok)">${num(step.holePct)}%</b>` : ""}</div>
    <div class="note">${t("cov_holes")} · ${num(c.totalKm)} ${t("scale_km")} · ${kindName} ${t("cov_in_osm")}: ${c.nSrc}</div>
    ${c.nSrc === 0 ? `<p class="note" style="color:var(--bad)">${t("cov_none")}</p>` : ""}`;
  const g = st.graph;
  $("#covPicks").innerHTML = c.picks.slice(0, st.n).map((nid, k) => {
    const near = nearestNamed(g.lat[nid], g.lon[nid]);
    const gain = c.steps[k + 1].coveredKm - c.steps[k].coveredKm;
    return `<div class="qitem"><span><b>+${k + 1}</b> ${t("cov_pick")}: ${near && near.d <= 1500 ? `${t("adm_near")} ${esc(pickName(near.p.names) || near.p.name)} · ${fmtDist(near.d)}` : `${g.lat[nid].toFixed(5)}, ${g.lon[nid].toFixed(5)}`}</span><span class="note">${t("cov_gain")} ${num(gain)} ${t("scale_km")}</span></div>`;
  }).join("");
}

function drawOverlay() {
  if (!st.cov || !st.map) return;
  const ov = st.map.overlay();
  ov.clear();
  const g = st.graph, c = st.cov, covered = c.steps[Math.min(st.n, c.steps.length - 1)].covered;
  const seg = (i) => { const [a, b] = g.edges[i]; const [x1, y1] = ov.proj.xy(g.lat[a], g.lon[a]); const [x2, y2] = ov.proj.xy(g.lat[b], g.lon[b]); return `M${x1.toFixed(1)} ${y1.toFixed(1)}L${x2.toFixed(1)} ${y2.toFixed(1)}`; };
  let ok = "", bad = "";
  for (const i of c.zone) { if (covered.has(i)) ok += seg(i); else bad += seg(i); }
  ov.el("path", { d: bad, class: "cov-edge", stroke: "#c0392b", "stroke-opacity": 0.85 }, ov.g);
  ov.el("path", { d: ok, class: "cov-edge", stroke: "#2e7d4f", "stroke-opacity": 0.85 }, ov.g);
  c.picks.slice(0, st.n).forEach((nid, k) => {
    const [x, y] = ov.proj.xy(g.lat[nid], g.lon[nid]);
    ov.addScaled(ov.g, x, y, 1, (gr) => {
      ov.el("circle", { r: 13, class: "pick-dot" }, gr);
      const tx = ov.el("text", { class: "pick-txt", "text-anchor": "middle", y: 4 }, gr);
      tx.textContent = "+" + (k + 1);
    });
  });
  if ($("#showReports").checked) {
    st.clusters.forEach((cl, i) => {
      const [x, y] = ov.proj.xy(cl.lat, cl.lon);
      ov.addScaled(ov.g, x, y, 1, (gr) => {
        gr.dataset.tap = String(i);
        const r = 9 + 4 * Math.sqrt(cl.count);
        if (i === st.sel) ov.el("circle", { r: r + 5, class: "cl-sel" }, gr);
        ov.el("circle", { r, fill: COLORS[cl.type], class: "cl-circle" }, gr);
        const tx = ov.el("text", { class: "cl-text", "text-anchor": "middle", y: 4 }, gr);
        tx.textContent = cl.count;
      });
    });
  }
  ov.render();
}

// ---------- reports (second layer) ----------
function render() {
  if (!st.pack) return;
  const reps = allReports();
  st.clusters = cluster(reps);
  const hot = st.clusters.filter((c) => c.count >= 2 || c.type === "danger");
  $("#stats").innerHTML = `<div><b>${reps.length}</b><span>${t("adm_reports")}</span></div><div><b>${hot.length}</b><span>${t("adm_hot")}</span></div><div><b>${reps.filter((r) => r.origin === "imported").length}</b><span>${t("adm_imported")}</span></div>`;
  $("#hot").innerHTML = (st.clusters.length ? "" : `<p class="note">${t("adm_empty")}</p>`) + st.clusters.map((c, i) => {
    const near = nearestNamed(c.lat, c.lon);
    const where = near && near.d <= 1000 ? `${t("adm_near")} ${esc((pickName(near.p.names) || near.p.name))} · ${fmtDist(near.d)}` : `${c.lat.toFixed(5)}, ${c.lon.toFixed(5)}`;
    const demoN = c.items.filter((r) => r.origin === "demo").length;
    return `<div class="hot" data-i="${i}" ${i === st.sel ? 'style="outline:3px solid var(--sun)"' : ""}>
      <div class="n" style="background:${COLORS[c.type]}">${c.count}</div>
      <div><b>${R_ICON[c.type]} ${esc(t("r_" + c.type))}</b> ${demoN ? `<span class="demo-flag">${t("adm_demo")}${demoN < c.count ? " " + demoN + "/" + c.count : ""}</span>` : ""}
        <div class="note">${where}</div>
        <div class="note">${t("adm_period")}: ${fmtTime(c.first)} — ${fmtTime(c.last)} · ${t("priority")} ${num(c.score)}</div>
        ${c.items.some((r) => r.note) ? `<div class="note">«${esc([...new Set(c.items.map((r) => r.note).filter(Boolean))].slice(0, 3).join("», «"))}»</div>` : ""}
        <div class="act">→ ${esc(actionText(c))}</div>
      </div></div>`;
  }).join("");
  renderCoverage();
  drawOverlay();
}

$("#hot").addEventListener("click", (e) => {
  const card = e.target.closest(".hot");
  if (!card) return;
  const c = st.clusters[+card.dataset.i];
  st.sel = +card.dataset.i;
  $("#showReports").checked = true;
  st.map.centerOn(c.lat, c.lon, 3);
  render();
});

// ---------- import / export ----------
function doImport(text) {
  try {
    const reps = Q.parseAny(text).map((r) => ({ park: st.park, ...r }));
    const n = Q.importReports(reps);
    toast(`${t("adm_imported")}: ${n} ${t("adm_new")} (${reps.length})`);
    const parks = new Set(reps.map((r) => r.park));
    $("#showReports").checked = true;
    if (reps.length && !parks.has(st.park) && parks.size === 1) switchPark([...parks][0]);
    else render();
    return true;
  } catch { toast(t("adm_bad")); return false; }
}
$("#bPaste").addEventListener("click", () => {
  $("#dlgIcon").innerHTML = ""; $("#dlgTitle").textContent = t("adm_paste");
  $("#dlgBody").innerHTML = `<textarea id="pasteTxt" placeholder="JS1|kolsai|… / {&quot;reports&quot;:[…]}"></textarea><div class="row"><button class="btn" id="pasteGo">${t("adm_import")}</button></div>`;
  $("#dlgBody").onclick = (e) => { if (e.target.id === "pasteGo" && doImport($("#pasteTxt").value)) $("#dlg").close(); };
  $("#dlg").showModal();
});
$("#bFile").addEventListener("change", async (e) => {
  const f = e.target.files[0];
  if (f) doImport(await f.text());
  e.target.value = "";
});
let stream = null, scanTimer = 0;
function stopScan() { clearInterval(scanTimer); stream?.getTracks().forEach((tr) => tr.stop()); stream = null; }
$("#bScan").addEventListener("click", async () => {
  $("#dlgIcon").innerHTML = ""; $("#dlgTitle").textContent = t("adm_scan");
  $("#dlgBody").innerHTML = `<video class="scan" playsinline muted></video><canvas hidden></canvas>`;
  $("#dlgBody").onclick = null;
  $("#dlg").showModal();
  try {
    stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
  } catch { $("#dlgBody").innerHTML = `<p>${t("adm_cam_err")}</p>`; return; }
  const video = $("#dlgBody video"), canvas = $("#dlgBody canvas"), ctx = canvas.getContext("2d", { willReadFrequently: true });
  video.srcObject = stream; await video.play();
  scanTimer = setInterval(() => {
    if (!video.videoWidth) return;
    canvas.width = video.videoWidth; canvas.height = video.videoHeight;
    ctx.drawImage(video, 0, 0);
    const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const code = window.jsQR(img.data, img.width, img.height, { inversionAttempts: "dontInvert" });
    if (code?.data) { stopScan(); $("#dlg").close(); doImport(code.data); }
  }, 250);
});
$("#dlg").addEventListener("close", stopScan);
$("#dlgX").addEventListener("click", () => $("#dlg").close());

// ---------- park switch, language ----------
async function switchPark(id) {
  st.park = id; st.sel = -1;
  const meta = st.index.packs.find((p) => p.id === id);
  try { st.pack = await loadPack(meta); } catch {
    // reset everything that belonged to the previous park
    st.pack = null; st.cov = null; st.graph = null; st.map = null; st.clusters = [];
    $("#map").innerHTML = "";
    $("#stats").innerHTML = ""; $("#covResult").innerHTML = ""; $("#covPicks").innerHTML = "";
    toast(t("pack_missing"));
    $("#hot").innerHTML = `<p class="note">${t("pack_missing")}</p><button class="btn" id="dlPack">⬇ ${t("dl_pack")}</button>`;
    $("#dlPack").onclick = async () => { try { await downloadPack(meta); switchPark(id); } catch { toast(t("pack_missing")); } };
    renderChrome();
    return;
  }
  st.graph = loadGraph(st.pack);
  computeCoverage();
  st.map = createMap($("#map"), st.pack, { onTapEl: (i) => { st.sel = +i; render(); document.querySelector(`.hot[data-i="${i}"]`)?.scrollIntoView({ behavior: "smooth", block: "center" }); } });
  renderChrome();
  render();
  // fit to the analysed zone
  const z = st.cov.zone.flatMap((i) => st.graph.edges[i].slice(0, 2)).map((n) => [st.graph.lat[n], st.graph.lon[n]]);
  if (z.length) requestAnimationFrame(() => requestAnimationFrame(() => st.map.fitPoints(z, 20)));
}
function renderChrome() {
  applyStatic();
  $("#langs").innerHTML = LANGS.map((l) => `<button type="button" data-l="${l}" aria-pressed="${l === getLang()}">${LANG_LABEL[l]}</button>`).join("");
  $("#parkSeg").innerHTML = st.index.packs.map((p) => `<button type="button" data-p="${p.id}" aria-pressed="${p.id === st.park}">${esc(pick(p.name))}</button>`).join("");
  $("#covKind").innerHTML = ["toilets", "waste_basket"].map((k) => `<button type="button" data-k="${k}" aria-pressed="${k === st.covKind}">${t(k === "toilets" ? "cov_toilets" : "cov_bins")}</button>`).join("");
  $("#covZone").innerHTML = [["1", "cov_z1"], ["2", "cov_z2"], ["all", "cov_zall"]].map(([v, k]) => `<option value="${v}" ${String(st.zone ?? "all") === v ? "selected" : ""}>${t(k)}</option>`).join("");
  $("#covThr").innerHTML = [15, 20].map((v) => `<option value="${v}" ${st.thr === v ? "selected" : ""}>${v} ${t("min")}</option>`).join("");
  $("#covSlider").value = st.n;
  $("#net").textContent = navigator.onLine ? t("online") : t("offline");
  $("#net").classList.toggle("off", !navigator.onLine);
}
$("#langs").addEventListener("click", (e) => { const b = e.target.closest("button[data-l]"); if (b) { setLang(b.dataset.l); renderChrome(); st.map?.relabel(); render(); } });
$("#parkSeg").addEventListener("click", (e) => { const b = e.target.closest("button[data-p]"); if (b) switchPark(b.dataset.p); });
$("#showDemo").addEventListener("change", render);
$("#showReports").addEventListener("change", render);
$("#showOwn").addEventListener("change", render);
$("#covKind").addEventListener("click", (e) => { const b = e.target.closest("button[data-k]"); if (!b) return; st.covKind = b.dataset.k; computeCoverage(); renderChrome(); render(); });
$("#covThr").addEventListener("change", (e) => { st.thr = +e.target.value; computeCoverage(); render(); });
$("#covZone").addEventListener("change", (e) => { st.zone = e.target.value === "all" ? null : +e.target.value; computeCoverage(); render(); });
$("#covSlider").addEventListener("input", (e) => { st.n = +e.target.value; renderCoverage(); drawOverlay(); });
$("#zin").addEventListener("click", () => st.map.zoomIn());
$("#zout").addEventListener("click", () => st.map.zoomOut());
$("#zall").addEventListener("click", () => st.map.fitAll());
addEventListener("online", renderChrome); addEventListener("offline", renderChrome);
addEventListener("storage", render); // tourist tab on the same device saved a report

(async () => {
  setLang(getLang());
  try {
    const r = await fetch("packs/index.json");
    if (!r.ok) throw new Error(String(r.status));
    st.index = await r.json();
  } catch { toast(t("load_err")); $("#hot").innerHTML = `<p class="note">${t("pack_missing")}</p>`; return; }
  try { st.demo = (await (await fetch("data/demo_reports.json")).json()).reports.map((r) => ({ ...r, demo: true })); } catch { st.demo = []; }
  let start = "kolsai";
  try { start = localStorage.getItem("jolserik.park") || start; } catch { /* ignore */ }
  await switchPark(st.index.packs.some((p) => p.id === start) ? start : st.index.packs[0].id);
})();

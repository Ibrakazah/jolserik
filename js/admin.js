// Park panel: local + imported + demo reports → clusters on the map → hotspots with rule-based actions and statuses.
import { LANGS, LANG_LABEL, t, pick, setLang, getLang, fmtDist, applyStatic } from "./i18n.js";
import { hav } from "./geo.js";
import { createMap } from "./map.js";
import { cluster, recommend } from "./cluster.js";
import * as Q from "./reports.js";

const PACK_CACHE = "jolserik-packs-v1";
const $ = (s) => document.querySelector(s);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const COLORS = { trash: "#c8642b", toilet_broken: "#7b4fa3", toilet_missing: "#2f5f9e", danger: "#b5432f", other: "#5f6f66" };
const R_ICON = { trash: "🗑️", toilet_broken: "🚻", toilet_missing: "📍", danger: "⚠️", other: "💬" };

const st = { index: null, park: "kolsai", pack: null, map: null, demo: [], clusters: [], sel: -1 };

if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});

async function loadPack(file) {
  try { if ("caches" in window) { const hit = await (await caches.open(PACK_CACHE)).match(file); if (hit) return hit.json(); } } catch { /* ignore */ }
  const r = await fetch(file);
  return r.json();
}

function toast(msg) {
  const d = document.createElement("div");
  d.className = "toast"; d.textContent = msg; d.setAttribute("role", "status");
  document.body.appendChild(d);
  setTimeout(() => d.remove(), 2800);
}

function allReports() {
  const own = Q.listOwn().map((r) => ({ ...r, origin: "own" }));
  const imp = Q.listImported().map((r) => ({ ...r, origin: "imported" }));
  const demo = $("#showDemo").checked ? st.demo.map((r) => ({ ...r, origin: "demo" })) : [];
  return [...own, ...imp, ...demo].filter((r) => (r.park || "kolsai") === st.park);
}

function clusterStatus(c, s) {
  const v = c.ids.map((id) => s[id]);
  if (v.every((x) => x === "done")) return "done";
  if (v.some((x) => x === "work" || x === "done")) return "work";
  return "new";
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

function render() {
  if (!st.pack) return;
  const reps = allReports();
  const s = Q.statuses();
  st.clusters = cluster(reps).map((c) => ({ ...c, status: clusterStatus(c, s) }));
  const order = { new: 0, work: 1, done: 2 };
  st.clusters.sort((a, b) => order[a.status] - order[b.status] || b.score - a.score);
  const hot = st.clusters.filter((c) => c.status !== "done" && (c.count >= 2 || c.type === "danger"));
  $("#stats").innerHTML = `<div><b>${reps.length}</b><span>${t("adm_reports")}</span></div><div><b>${hot.length}</b><span>${t("adm_hot")}</span></div><div><b>${st.clusters.filter((c) => c.status === "done").length}</b><span>${t("adm_resolved")}</span></div>`;

  const own = reps.filter((r) => r.origin !== "demo").length;
  $("#hot").innerHTML = (st.clusters.length ? "" : `<p class="note">${t("adm_empty")}</p>`) + st.clusters.map((c, i) => {
    const near = nearestNamed(c.lat, c.lon);
    const where = near && near.d <= 1000 ? `${t("adm_near")} ${esc((near.p.names ? pick(near.p.names) : near.p.name))} · ${fmtDist(near.d)}` : `${c.lat.toFixed(5)}, ${c.lon.toFixed(5)}`;
    const demoN = c.items.filter((r) => r.origin === "demo").length;
    return `<div class="hot ${c.status === "done" ? "done" : ""}" data-i="${i}" ${i === st.sel ? 'style="outline:3px solid var(--sun)"' : ""}>
      <div class="n" style="background:${COLORS[c.type]}">${c.count}</div>
      <div><b>${R_ICON[c.type]} ${esc(t("r_" + c.type))}</b> ${demoN ? `<span class="demo-flag">${t("adm_demo")}${demoN < c.count ? " " + demoN + "/" + c.count : ""}</span>` : ""}
        <div class="note">${where}</div>
        <div class="note">${t("adm_period")}: ${fmtTime(c.first)} — ${fmtTime(c.last)} · ${c.status === "new" ? t("adm_st_new") : c.status === "work" ? t("adm_work") : t("adm_done")} · score ${c.score.toFixed(1)}</div>
        ${c.items.some((r) => r.note) ? `<div class="note">«${esc([...new Set(c.items.map((r) => r.note).filter(Boolean))].slice(0, 3).join("», «"))}»</div>` : ""}
        <div class="act">→ ${esc(actionText(c))}</div>
        <div class="row"><button class="btn small" data-st="work">${t("adm_work")}</button><button class="btn sec small" data-st="done">✓ ${t("adm_done")}</button>${c.status !== "new" ? `<button class="btn ghost small" data-st="">${t("adm_reset")}</button>` : ""}</div>
      </div></div>`;
  }).join("") + (own ? "" : "");

  // map overlay
  const ov = st.map.overlay();
  ov.clear();
  st.clusters.forEach((c, i) => {
    const [x, y] = ov.proj.xy(c.lat, c.lon);
    ov.addScaled(ov.g, x, y, 1, (g) => {
      g.dataset.tap = String(i);
      g.style.opacity = c.status === "done" ? 0.35 : 1;
      const r = 9 + 4 * Math.sqrt(c.count);
      if (i === st.sel) ov.el("circle", { r: r + 5, class: "cl-sel" }, g);
      ov.el("circle", { r, fill: COLORS[c.type], class: "cl-circle" }, g);
      const tx = ov.el("text", { class: "cl-text", "text-anchor": "middle", y: 4 }, g);
      tx.textContent = c.count;
    });
  });
  ov.render();
}

$("#hot").addEventListener("click", (e) => {
  const card = e.target.closest(".hot");
  if (!card) return;
  const c = st.clusters[+card.dataset.i];
  const b = e.target.closest("button[data-st]");
  if (b) { Q.setStatus(c.ids, b.dataset.st || null); st.sel = -1; render(); return; }
  st.sel = +card.dataset.i;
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
$("#bCsv").addEventListener("click", () => {
  const rows = [["id", "park", "type", "lat", "lon", "ts", "note", "origin", "status"]];
  const s = Q.statuses();
  for (const r of allReports()) rows.push([r.id, r.park, r.type, r.lat, r.lon, r.ts, r.note || "", r.origin, s[r.id] || "new"]);
  const csv = rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(",")).join("\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob(["﻿" + csv], { type: "text/csv" }));
  a.download = `jolserik-${st.park}-reports.csv`;
  document.body.appendChild(a); a.click(); a.remove();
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
  st.pack = await loadPack(meta.file);
  st.map = createMap($("#map"), st.pack, { onTapEl: (i) => { st.sel = +i; render(); document.querySelector(`.hot[data-i="${i}"]`)?.scrollIntoView({ behavior: "smooth", block: "center" }); } });
  renderChrome();
  render();
  const pts = st.clusters.filter((c) => c.status !== "done").map((c) => [c.lat, c.lon]);
  if (pts.length) requestAnimationFrame(() => requestAnimationFrame(() => st.map.fitPoints(pts)));
}
function renderChrome() {
  applyStatic();
  $("#langs").innerHTML = LANGS.map((l) => `<button type="button" data-l="${l}" aria-pressed="${l === getLang()}">${LANG_LABEL[l]}</button>`).join("");
  $("#parkSeg").innerHTML = st.index.packs.map((p) => `<button type="button" data-p="${p.id}" aria-pressed="${p.id === st.park}">${esc(pick(p.name))}</button>`).join("");
  $("#net").textContent = navigator.onLine ? t("online") : t("offline");
  $("#net").classList.toggle("off", !navigator.onLine);
}
$("#langs").addEventListener("click", (e) => { const b = e.target.closest("button[data-l]"); if (b) { setLang(b.dataset.l); renderChrome(); st.map?.relabel(); render(); } });
$("#parkSeg").addEventListener("click", (e) => { const b = e.target.closest("button[data-p]"); if (b) switchPark(b.dataset.p); });
$("#showDemo").addEventListener("change", render);
$("#zin").addEventListener("click", () => st.map.zoomIn());
$("#zout").addEventListener("click", () => st.map.zoomOut());
$("#zall").addEventListener("click", () => st.map.fitAll());
addEventListener("online", renderChrome); addEventListener("offline", renderChrome);
addEventListener("storage", render); // tourist tab on the same device saved a report

(async () => {
  setLang(getLang());
  st.index = await (await fetch("packs/index.json")).json();
  try { st.demo = (await (await fetch("data/demo_reports.json")).json()).reports.map((r) => ({ ...r, demo: true })); } catch { st.demo = []; }
  let start = "kolsai";
  try { start = localStorage.getItem("jolserik.park") || start; } catch { /* ignore */ }
  await switchPark(st.index.packs.some((p) => p.id === start) ? start : st.index.packs[0].id);
})();

// Vector SVG map of a park pack: lakes, rivers, trails, POI icons, pan/zoom (mouse, wheel, touch pinch).
import { projector } from "./geo.js";
import { pick, pickName, t } from "./i18n.js";

const NS = "http://www.w3.org/2000/svg";
const el = (tag, attrs = {}, parent) => {
  const n = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
  if (parent) parent.appendChild(n);
  return n;
};

// 24×24 pictograms drawn on a coloured disc. Colours by category.
export const KIND_STYLE = {
  toilets: { c: "var(--poi-toilets)", g: '<text x="12" y="16" text-anchor="middle" font-size="9.5" font-weight="700" class="gf" font-family="system-ui,sans-serif">WC</text>' },
  parking: { c: "var(--poi-parking)", g: '<text x="12" y="17" text-anchor="middle" font-size="13" font-weight="800" class="gf" font-family="system-ui,sans-serif">P</text>' },
  drinking_water: { c: "var(--poi-water)", g: '<path d="M12 5c3 4 5 6.6 5 9a5 5 0 0 1-10 0c0-2.4 2-5 5-9z" class="gf"/>' },
  spring: { c: "var(--poi-water)", g: '<path d="M12 5c3 4 5 6.6 5 9a5 5 0 0 1-10 0c0-2.4 2-5 5-9z" fill="none" class="gs" stroke-width="2"/>' },
  viewpoint: { c: "var(--poi-viewpoint)", g: '<path d="M4 12s3-5 8-5 8 5 8 5-3 5-8 5-8-5-8-5z" class="gf"/><circle cx="12" cy="12" r="2.6" style="fill:var(--poi-viewpoint)"/>' },
  shelter: { c: "var(--poi-shelter)", g: '<path d="M4 13l8-7 8 7" fill="none" class="gs" stroke-width="2.4" stroke-linejoin="round"/><path d="M7 12v6h10v-6" fill="none" class="gs" stroke-width="2"/>' },
  camp_site: { c: "var(--poi-camp)", g: '<path d="M12 5l7 13H5z" class="gf"/><path d="M12 11l3 7H9z" style="fill:var(--poi-camp)"/>' },
  information: { c: "var(--poi-info)", g: '<circle cx="12" cy="7.5" r="1.7" class="gf"/><rect x="10.6" y="10.5" width="2.8" height="7.5" rx="1" class="gf"/>' },
  cafe: { c: "var(--poi-lodging)", g: '<path d="M6 9h10v4a4 4 0 0 1-4 4h-2a4 4 0 0 1-4-4z" class="gf"/><path d="M16 10h1.5a2 2 0 0 1 0 4H16" fill="none" class="gs" stroke-width="1.6"/>' },
  guest_house: { c: "var(--poi-lodging)", g: '<path d="M5 12l7-6 7 6v7H5z" class="gf"/><rect x="10" y="14" width="4" height="5" style="fill:var(--poi-lodging)"/>' },
  hotel: { c: "var(--poi-lodging)", g: '<rect x="5" y="11" width="14" height="5" rx="1" class="gf"/><rect x="5" y="8" width="5" height="3" rx="1" class="gf"/><path d="M5 16v3M19 16v3" class="gs" stroke-width="2"/>' },
  waste_basket: { c: "var(--poi-bin)", g: '<path d="M7 8h10l-1 11H8z" class="gf"/><rect x="6" y="6" width="12" height="2" class="gf"/>' },
  attraction: { c: "var(--poi-attraction)", g: '<path d="M12 4.5l2.2 4.6 5 .6-3.7 3.4 1 5-4.5-2.5-4.5 2.5 1-5L4.8 9.7l5-.6z" class="gf"/>' },
  picnic_site: { c: "var(--poi-camp)", g: '<path d="M5 10h14M8 10l-2 8M16 10l2 8M7 14h10" class="gs" stroke-width="2" fill="none"/>' },
};

export function iconSVG(kind, size = 28) {
  const s = KIND_STYLE[kind] || KIND_STYLE.information;
  return `<svg viewBox="0 0 24 24" width="${size}" height="${size}" aria-hidden="true"><circle cx="12" cy="12" r="11.5" style="fill:${s.c}"/>${s.g}</svg>`;
}

export function createMap(container, pack, opts = {}) {
  const proj = projector(pack.center);
  container.innerHTML = "";
  const svg = el("svg", { class: "map-svg", role: "img", "aria-label": pick(pack.name) }, container);
  const defs = el("defs", {}, svg);
  for (const [k, s] of Object.entries(KIND_STYLE)) {
    const sym = el("symbol", { id: "i-" + k, viewBox: "0 0 24 24" }, defs);
    sym.innerHTML = `<circle cx="12" cy="12" r="11" style="fill:${s.c};stroke:var(--poi-ring)" stroke-width="1.6"/>${s.g}`;
  }
  const gBase = el("g", {}, svg);
  const gWater = el("g", { class: "l-water" }, gBase);
  const gRiver = el("g", { class: "l-river" }, gBase);
  const gTrail = el("g", { class: "l-trail" }, gBase);
  const gRoute = el("g", { class: "l-route" }, gBase);
  const gLabel = el("g", { class: "l-label" }, gBase);
  const gPoi = el("g", { class: "l-poi" }, gBase);
  const gOver = el("g", { class: "l-over" }, gBase);   // overlays (report clusters) above POIs
  const gMe = el("g", { class: "l-me" }, gBase);

  const path = (pts) => pts.map((p, i) => { const [x, y] = proj.xy(p[0], p[1]); return (i ? "L" : "M") + x.toFixed(1) + " " + y.toFixed(1); }).join("");

  for (const w of pack.water) {
    el("path", { d: w.rings.map((r) => path(r) + "Z").join(""), class: "water", "fill-rule": "evenodd" }, gWater);
  }
  for (const r of pack.rivers || []) el("path", { d: path(r.pts), class: "river" }, gRiver);
  const order = { road: 0, track: 1, path: 2, footway: 3 };
  for (const tr of [...pack.trails].sort((a, b) => order[a.kind] - order[b.kind])) {
    const d = path(tr.pts);
    if (tr.kind === "road") el("path", { d, class: "road-casing" }, gTrail);
    el("path", { d, class: "trail t-" + tr.kind }, gTrail);
  }

  // scaled items keep constant screen size: {node, x, y, base}
  const scaled = [];
  const addScaled = (parent, x, y, base, build) => {
    const g = el("g", {}, parent);
    build(g);
    scaled.push({ g, x, y, base });
    return g;
  };

  const labels = [];
  function drawLabels() {
    gLabel.innerHTML = ""; labels.length = 0;
    for (const p of pack.pois) {
      if (p.kind === "lake" && p.names) {
        const [x, y] = proj.xy(p.lat, p.lon);
        const g = addScaled(gLabel, x, y, 1, (g) => {
          const tx = el("text", { class: "lbl-lake", "text-anchor": "middle", y: 4 }, g);
          tx.textContent = pickName(p.names);
        });
        labels.push(g);
      } else if (p.kind === "peak" && p.ele) {
        const [x, y] = proj.xy(p.lat, p.lon);
        labels.push(addScaled(gLabel, x, y, 1, (g) => {
          el("path", { d: "M0 -6 L5 3 L-5 3Z", class: "peak" }, g);
          const tx = el("text", { class: "lbl-peak", "text-anchor": "middle", y: 14 }, g);
          tx.textContent = p.ele + (p.names ? " " + pickName(p.names) : "");
        }));
      }
    }
  }
  drawLabels();

  const poiNodes = new Map(), titles = [];
  for (const p of pack.pois) {
    if (!KIND_STYLE[p.kind]) continue;
    const [x, y] = proj.xy(p.lat, p.lon);
    const g = addScaled(gPoi, x, y, 1, (g) => {
      g.setAttribute("class", "poi k-" + p.kind);
      g.setAttribute("tabindex", "0");
      g.setAttribute("role", "button");
      el("circle", { r: 16, class: "hit" }, g);
      el("use", { href: "#i-" + p.kind, x: -11, y: -11, width: 22, height: 22 }, g);
      const title = el("title", {}, g);
      title.textContent = t("k_" + p.kind) + (pickName(p.names) ? ": " + pickName(p.names) : "");
      titles.push([title, p]);
    });
    g.dataset.poi = p.id;
    g.addEventListener("keydown", (e) => { if (e.key === "Enter") opts.onPoi?.(p); });
    poiNodes.set(p.id, g);
  }

  // ---------- view state ----------
  let xs = [], ys = [];
  for (const tr of pack.trails) for (const p of tr.pts) { const [x, y] = proj.xy(p[0], p[1]); xs.push(x); ys.push(y); }
  for (const p of pack.pois) { const [x, y] = proj.xy(p.lat, p.lon); xs.push(x); ys.push(y); }
  const ext = { x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) };
  xs = ys = null;
  const view = { cx: (ext.x0 + ext.x1) / 2, cy: (ext.y0 + ext.y1) / 2, mpp: 10 }; // metres per pixel
  const MIN_MPP = 0.6, MAX_MPP = 80;

  const size = () => ({ w: container.clientWidth || 360, h: container.clientHeight || 500 });
  function fit(x0, x1, y0, y1, pad = 40) {
    const { w, h } = size();
    view.cx = (x0 + x1) / 2; view.cy = (y0 + y1) / 2;
    view.mpp = Math.min(MAX_MPP, Math.max(MIN_MPP, Math.max((x1 - x0) / Math.max(50, w - 2 * pad), (y1 - y0) / Math.max(50, h - 2 * pad))));
    render();
  }

  let raf = 0;
  function render() {
    if (raf) return;
    raf = requestAnimationFrame(() => {
      raf = 0;
      const { w, h } = size();
      const vw = w * view.mpp, vh = h * view.mpp;
      svg.setAttribute("viewBox", `${view.cx - vw / 2} ${view.cy - vh / 2} ${vw} ${vh}`);
      const s = view.mpp;
      for (const it of scaled) it.g.setAttribute("transform", `translate(${it.x.toFixed(1)} ${it.y.toFixed(1)}) scale(${(s * it.base).toFixed(3)})`);
      gLabel.style.display = "";
      gLabel.classList.toggle("far", view.mpp > 18);
      container.style.setProperty("--mpp", s);
      updateScale();
      opts.onView?.(view);
      clearTimeout(declutterT);
      declutterT = setTimeout(declutter, 120);
    });
  }

  // Collisions. Overview zoom: greedy placement by priority (lake names → toilets → parking → water → viewpoints →
  // other icons → peak labels); whatever overlaps something more important is hidden. Close zoom: all icons stay,
  // a label that overlaps an icon is nudged below it or hidden.
  let declutterT = 0;
  const PRIO = { toilets: 1, parking: 2, drinking_water: 3, spring: 3, viewpoint: 4 };
  function declutter() {
    const overlap = (a, b) => a.left < b.right - 3 && a.right > b.left + 3 && a.top < b.bottom - 3 && a.bottom > b.top + 3;
    const icons = [...gPoi.children];
    icons.forEach((g) => { g.style.display = ""; });
    for (const g of labels) { g.style.display = ""; [...g.children].forEach((c) => c.removeAttribute("transform")); }
    const isLake = (g) => !!g.querySelector(".lbl-lake");
    const placed = [];
    if (view.mpp > 5) {
      const items = [
        ...labels.filter(isLake).map((g) => [0, g]),
        ...icons.map((g) => [g.classList.contains("hl") ? -1 : (PRIO[(g.getAttribute("class").match(/k-(\w+)/) || [])[1]] ?? 5), g]),
        ...labels.filter((g) => !isLake(g)).map((g) => [6, g]),
      ].sort((a, b) => a[0] - b[0]);
      for (const [, g] of items) {
        const r = g.getBoundingClientRect();
        if (!r.width) continue;
        if (placed.some((q) => overlap(r, q))) { g.style.display = "none"; continue; }
        placed.push(r);
      }
      return;
    }
    const iconRects = icons.map((g) => g.getBoundingClientRect()).filter((r) => r.width);
    for (const g of labels) {
      let r = g.getBoundingClientRect();
      if (!r.width) continue;
      const clash = (q) => iconRects.some((b) => overlap(q, b)) || placed.some((b) => overlap(q, b));
      if (clash(r)) {
        [...g.children].forEach((c) => c.setAttribute("transform", "translate(0 22)"));
        r = g.getBoundingClientRect();
        if (clash(r)) { g.style.display = "none"; continue; }
      }
      placed.push(r);
    }
  }


  // scale bar
  const scaleEl = document.createElement("div");
  scaleEl.className = "scalebar";
  container.appendChild(scaleEl);
  function updateScale() {
    const nice = [10, 20, 50, 100, 200, 500, 1000, 2000, 5000, 10000];
    let m = nice[0];
    for (const n of nice) if (n / view.mpp <= 110) m = n;
    const px = m / view.mpp;
    scaleEl.innerHTML = `<span style="width:${px.toFixed(0)}px"></span><b>${m >= 1000 ? m / 1000 + " " + t("scale_km") : m + " " + t("scale_m")}</b>`;
  }
  const attr = document.createElement("a");
  attr.className = "attrib";
  attr.href = "https://www.openstreetmap.org/copyright";
  attr.target = "_blank";
  attr.rel = "noopener";
  attr.textContent = (pack.source || "© OpenStreetMap contributors") + (pack.generated ? " · " + pack.generated : "");
  container.appendChild(attr);

  // ---------- interaction: pointer events (mouse + touch), wheel ----------
  const ptrs = new Map();
  let last = null, moved = 0, downEl = null;
  const poiById = new Map(pack.pois.map((p) => [p.id, p]));
  const local = (e) => { const r = container.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  const toWorld = ([px, py]) => { const { w, h } = size(); return [view.cx + (px - w / 2) * view.mpp, view.cy + (py - h / 2) * view.mpp]; };
  function zoomAt(px, py, factor) {
    const [wx, wy] = toWorld([px, py]);
    const nm = Math.min(MAX_MPP, Math.max(MIN_MPP, view.mpp * factor));
    const { w, h } = size();
    view.mpp = nm;
    view.cx = wx - (px - w / 2) * nm; view.cy = wy - (py - h / 2) * nm;
    render();
  }
  svg.addEventListener("pointerdown", (e) => {
    ptrs.set(e.pointerId, local(e));
    last = null; moved = 0;
    downEl = e.target.closest ? e.target.closest("[data-poi],[data-tap]") : null;
    svg.setPointerCapture?.(e.pointerId);
  });
  svg.addEventListener("pointermove", (e) => {
    if (!ptrs.has(e.pointerId)) return;
    ptrs.set(e.pointerId, local(e));
    const pts = [...ptrs.values()];
    const cur = pts.length >= 2
      ? { x: (pts[0][0] + pts[1][0]) / 2, y: (pts[0][1] + pts[1][1]) / 2, d: Math.hypot(pts[0][0] - pts[1][0], pts[0][1] - pts[1][1]), n: 2 }
      : { x: pts[0][0], y: pts[0][1], d: 0, n: 1 };
    if (last && last.n === cur.n) {
      view.cx -= (cur.x - last.x) * view.mpp; view.cy -= (cur.y - last.y) * view.mpp;
      moved += Math.abs(cur.x - last.x) + Math.abs(cur.y - last.y);
      if (cur.n === 2 && last.d > 0 && cur.d > 0) { zoomAt(cur.x, cur.y, last.d / cur.d); moved += 10; }
      render();
    }
    last = cur;
  });
  const up = (e) => {
    const wasTap = ptrs.size === 1 && moved < 6;
    ptrs.delete(e.pointerId);
    last = null;
    if (!wasTap || e.type !== "pointerup") return;
    if (downEl?.dataset.poi) opts.onPoi?.(poiById.get(downEl.dataset.poi));
    else if (downEl?.dataset.tap) opts.onTapEl?.(downEl.dataset.tap);
    else if (opts.onTap) { const [x, y] = toWorld(local(e)); opts.onTap(proj.ll(x, y)); }
  };
  svg.addEventListener("pointerup", up);
  svg.addEventListener("pointercancel", up);
  svg.addEventListener("wheel", (e) => {
    e.preventDefault();
    const [px, py] = local(e);
    zoomAt(px, py, Math.exp(e.deltaY * (e.deltaMode ? 0.05 : 0.0015)));
  }, { passive: false });
  window.addEventListener("resize", render);

  // ---------- dynamic layers ----------
  let meG = null;
  function setMe(pos) {
    gMe.innerHTML = "";
    scaled.splice(0, scaled.length, ...scaled.filter((s) => s.g.parentNode && !gMe.contains(s.g)));
    if (!pos) { meG = null; return; }
    const [x, y] = proj.xy(pos.lat, pos.lon);
    if (pos.acc && pos.acc > 15) el("circle", { cx: x, cy: y, r: pos.acc, class: "acc" }, gMe);
    meG = addScaled(gMe, x, y, 1, (g) => {
      el("circle", { r: 14, class: "me-halo" }, g);
      el("circle", { r: 7.5, class: "me-dot" }, g);
    });
    render();
  }
  function setRoute(r) {
    gRoute.innerHTML = "";
    if (!r) return;
    if (r.method === "trail") el("path", { d: path(r.pts), class: "route-trail" }, gRoute);
    el("path", { d: path([r.pts[0], r.pts[r.pts.length - 1]]), class: "route-line" }, gRoute);
    render();
  }
  function highlight(id) {
    for (const [pid, g] of poiNodes) g.classList.toggle("hl", pid === id);
    clearTimeout(declutterT);
    declutterT = setTimeout(declutter, 60);
  }
  function centerOn(lat, lon, mpp) {
    const [x, y] = proj.xy(lat, lon);
    view.cx = x; view.cy = y;
    if (mpp) view.mpp = mpp;
    render();
  }
  function fitPoints(points, pad = 60) {
    const xy = points.map((p) => proj.xy(p[0], p[1]));
    const xs2 = xy.map((p) => p[0]), ys2 = xy.map((p) => p[1]);
    const x0 = Math.min(...xs2), x1 = Math.max(...xs2), y0 = Math.min(...ys2), y1 = Math.max(...ys2);
    const padM = 150;
    fit(x0 - padM, x1 + padM, y0 - padM, y1 + padM, pad);
  }
  function overlay() { return { g: gOver, el, proj, addScaled, clear: () => { scaled.splice(0, scaled.length, ...scaled.filter((s) => !gOver.contains(s.g))); gOver.innerHTML = ""; }, render }; }
  function relabel() {
    scaled.splice(0, scaled.length, ...scaled.filter((s) => !gLabel.contains(s.g)));
    drawLabels();
    for (const [title, p] of titles) title.textContent = t("k_" + p.kind) + (pickName(p.names) ? ": " + pickName(p.names) : "");
    attr.textContent = (pack.source || "© OpenStreetMap contributors") + (pack.generated ? " · " + pack.generated : "");
    render();
  }

  requestAnimationFrame(() => fit(ext.x0, ext.x1, ext.y0, ext.y1, 20));
  return {
    setMe, setRoute, highlight, centerOn, fitPoints, overlay, relabel, render,
    zoomIn: () => { const { w, h } = size(); zoomAt(w / 2, h / 2, 1 / 1.6); },
    zoomOut: () => { const { w, h } = size(); zoomAt(w / 2, h / 2, 1.6); },
    fitAll: () => fit(ext.x0, ext.x1, ext.y0, ext.y1, 20),
    center: () => proj.ll(view.cx, view.cy),
  };
}

"""slides.html -> slides.pdf (1920x1080 pages) and build/slides/NN.png (for the video). Run from submission/."""
import json, os
from playwright.sync_api import sync_playwright
os.makedirs("build/slides", exist_ok=True)
with sync_playwright() as p:
    b = p.chromium.launch()
    pg = b.new_page(viewport={"width": 1920, "height": 1080})
    pg.goto("file://" + os.path.abspath("slides.html")); pg.wait_for_timeout(800)
    # team data: filled fields are shown, empty ones stay hidden (no placeholders on slides)
    team = json.load(open("team.json")) if os.path.exists("team.json") else {}
    pg.evaluate("""(team) => {
      const fmt = (k, v) => {
        if (k === "members") return (v || []).filter(Boolean).join(", ");
        if (k === "quotes") return (v || []).filter((q) => q && q.text).map((q) => `«${q.text}»${q.who ? ` — <span style="font-family:system-ui;font-size:22px;color:#5f6f66">${q.who}</span>` : ""}`).join("<br><br>");
        return v || "";
      };
      for (const el of document.querySelectorAll("[data-team]")) { const k = el.dataset.team; const v = fmt(k, team[k]); if (k === "quotes") el.innerHTML = v; else el.textContent = v; }
      for (const el of document.querySelectorAll("[data-team-block]")) { if (fmt(el.dataset.teamBlock, team[el.dataset.teamBlock])) el.style.display = el.tagName === "SPAN" ? "inline" : "block"; }
    }""", team)
    n = pg.locator("section.slide").count()
    for i in range(n):
        pg.locator("section.slide").nth(i).screenshot(path=f"build/slides/{i+1:02d}.png")
    # overflow check: content must fit in 1080
    over = pg.evaluate("""[...document.querySelectorAll('section.slide')].map((s,i)=>[i+1,s.scrollHeight,s.scrollWidth]).filter(x=>x[1]>1080||x[2]>1920)""")
    print("slides:", n, "overflow:", over)
    pg.emulate_media(media="print")
    pg.pdf(path="slides.pdf", width="1920px", height="1080px", print_background=True, margin={"top": "0", "bottom": "0", "left": "0", "right": "0"})
    b.close()

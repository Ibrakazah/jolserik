"""Screenshots for slides from the production app (phone 390x844 and desktop panel).
Usage: python3 tools/capture_shots.py img   (from submission/)"""
import os, sys, subprocess, tempfile
from playwright.sync_api import sync_playwright

URL = os.environ.get("JOLSERIK_URL", "https://jolserik.vercel.app/")  # local server for fresh code
OUT = sys.argv[1] if len(sys.argv) > 1 else "img"
FFMPEG = os.path.expanduser("~/.local/bin/ffmpeg")
os.makedirs(OUT, exist_ok=True)
o = lambda n: os.path.join(OUT, n)

def scroll_to(pg, css, offset=0):
    pg.evaluate("([c,o])=>{const e=document.querySelector(c); window.scrollTo(0, e.getBoundingClientRect().top+window.scrollY-o)}", [css, offset])
    pg.wait_for_timeout(400)

def no_toast(pg):
    pg.wait_for_function("!document.querySelector('.toast')", timeout=6000)

with sync_playwright() as p:
    b = p.chromium.launch(args=["--lang=ru-RU"])
    ctx = b.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2, locale="ru-RU", timezone_id="Asia/Almaty")
    pg = ctx.new_page()
    pg.goto(URL, wait_until="networkidle")
    pg.screenshot(path=o("p1-home.png"))
    pg.click('.park-card[data-id=kolsai] [data-act=dl]')
    pg.wait_for_selector('.park-card[data-id=kolsai] :text("Сохранено офлайн")', timeout=30000)
    no_toast(pg)
    scroll_to(pg, '.park-card[data-id=kolsai]', 80)
    pg.screenshot(path=o("p2-download.png"))
    ctx.set_offline(True)  # airplane mode from here on
    pg.click('.park-card[data-id=kolsai] [data-act=open]')
    pg.wait_for_timeout(1500)
    pg.click('#btnDemo'); pg.wait_for_timeout(500)
    pg.click('#p-near .item >> nth=0'); pg.wait_for_timeout(800)
    pg.evaluate("window.scrollTo(0,0)"); pg.wait_for_timeout(300)
    pg.screenshot(path=o("p3-map.png"))
    scroll_to(pg, '#p-near .item', 420)
    pg.screenshot(path=o("p3-toilet.png"))
    pg.click('.tabs button[data-tab=sun]'); pg.wait_for_timeout(600)
    pg.evaluate("window.scrollTo(0,0)"); pg.wait_for_timeout(300)
    pg.screenshot(path=o("p4-sun-map.png"))
    scroll_to(pg, '#p-sun .verdict', 330)
    pg.screenshot(path=o("p4-sun.png"))
    pg.click('.tabs button[data-tab=guide]'); pg.wait_for_timeout(300)
    pg.click('#langs button[data-l=zh]'); pg.wait_for_timeout(500)
    pg.click('#p-guide .phrase >> nth=0'); pg.wait_for_timeout(500)
    pg.screenshot(path=o("p5-phrase.png"))
    pg.click('#dlgX'); pg.click('#langs button[data-l=ru]'); pg.wait_for_timeout(400)
    pg.click('.tabs button[data-tab=report]'); pg.wait_for_timeout(300)
    pg.click('#p-report .rtype[data-t=trash]'); pg.fill('#rnote', 'Пакеты у тропы')
    pg.click('#rsave'); no_toast(pg)
    scroll_to(pg, '#p-report', 120)
    pg.screenshot(path=o("p6-report.png"))
    pg.click('#rqr'); pg.wait_for_timeout(600)
    pg.screenshot(path=o("p6-qr.png"))
    qr_png = os.path.join(tempfile.gettempdir(), "jolserik-qr.png")
    pg.locator('#dlgBody .qrbox svg').screenshot(path=qr_png)
    b.close()

    # the ranger's laptop: a fake camera that "sees" the tourist's QR
    from PIL import Image
    q = Image.open(qr_png).convert("RGB").resize((400, 400), Image.NEAREST)
    cam = Image.new("RGB", (640, 480), "white"); cam.paste(q, (120, 40))
    cam_png = os.path.join(tempfile.gettempdir(), "jolserik-cam.png"); cam.save(cam_png)
    y4m = os.path.join(tempfile.gettempdir(), "jolserik-cam.y4m")
    subprocess.run([FFMPEG, "-loglevel", "error", "-y", "-loop", "1", "-i", cam_png, "-t", "2", "-pix_fmt", "yuv420p", y4m], check=True)
    b = p.chromium.launch(args=["--lang=ru-RU", "--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream", "--use-file-for-fake-video-capture=" + y4m])
    ctx = b.new_context(viewport={"width": 1440, "height": 900}, device_scale_factor=1.5, locale="ru-RU", permissions=["camera"])
    pg = ctx.new_page()
    pg.goto(URL + "admin.html", wait_until="networkidle"); pg.wait_for_timeout(2500)
    pg.screenshot(path=o("a1-panel.png"))
    pg.click('#bScan'); pg.wait_for_timeout(2500)
    pg.screenshot(path=o("a2-scanned.png"))
    pg.fill('#covSlider', '3'); pg.dispatch_event('#covSlider', 'input'); pg.wait_for_timeout(800)
    pg.screenshot(path=o("a3-plus3.png"))
    b.close()
print("ok")

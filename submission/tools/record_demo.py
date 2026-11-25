"""Record the demo from production in headless Chromium, paced by narration durations.
Frames are grabbed with page.screenshot at device resolution (phone 390x844 @2x, panel 1280x720 @1.5x).
Writes build/rec/phone.mp4, build/rec/admin.mp4, build/rec/marks.json. Run from submission/ after tools/make_audio.py."""
import base64, json, os, shutil, subprocess, tempfile, time
from playwright.sync_api import sync_playwright

URL = os.environ.get("JOLSERIK_URL", "https://jolserik.vercel.app/")  # local server for fresh code
FF = os.path.expanduser("~/.local/bin/ffmpeg")
D = json.load(open("build/durations.json"))
PAD = 0.8
REC = "build/rec"; shutil.rmtree(REC, ignore_errors=True); os.makedirs(REC)
marks = {}

class Rec:
    def __init__(self, page, folder):
        self.pg = page; self.dir = folder; os.makedirs(folder); self.frames = []
    def grab(self):
        f = f"{self.dir}/{len(self.frames):05d}.jpg"
        self.pg.screenshot(path=f, type="jpeg", quality=88, animations="allow", caret="initial")
        self.frames.append((time.time(), f))
    def wait(self, ms, until=None, timeout=30):
        """keep grabbing ~30 fps for ms milliseconds (or until a JS condition is true)"""
        end = time.time() + (timeout if until else ms / 1000)
        while time.time() < end:
            t = time.time(); self.grab()
            if until and self.pg.evaluate(until): return
            dt = 1 / 30 - (time.time() - t)
            if dt > 0: time.sleep(dt)
        if until: raise TimeoutError(until)
    def step(self, sid, fn):
        start = time.time(); marks[sid] = start; self.grab()
        fn()
        left = D[sid] + PAD - (time.time() - start)
        if left > 0: self.wait(left * 1000)
    def finish(self, out, ids):
        fr = self.frames; t0 = fr[0][0]
        for k in ids: marks[k] = round(marks[k] - t0, 3)
        with open(self.dir + "/list.txt", "w") as L:
            for i, (ts, f) in enumerate(fr):
                nxt = fr[i + 1][0] if i + 1 < len(fr) else ts + 1.0
                L.write(f"file '{os.path.abspath(f)}'\nduration {max(nxt - ts, 0.001):.4f}\n")
            L.write(f"file '{os.path.abspath(fr[-1][1])}'\n")
        subprocess.run([FF, "-loglevel", "error", "-y", "-f", "concat", "-safe", "0", "-i", self.dir + "/list.txt",
                        "-vf", "fps=30,scale=trunc(iw/2)*2:trunc(ih/2)*2,format=yuv420p", "-c:v", "libx264", "-crf", "16", out], check=True)

def smooth(pg, css, block="center"):
    pg.evaluate("([c,b])=>document.querySelector(c).scrollIntoView({behavior:'smooth',block:b})", [css, block])

with sync_playwright() as p:
    # ---------- tourist phone ----------
    b = p.chromium.launch(args=["--lang=ru-RU"])
    ctx = b.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2, locale="ru-RU", timezone_id="Asia/Almaty")
    pg = ctx.new_page()
    pg.goto(URL, wait_until="networkidle"); pg.wait_for_timeout(800)
    R = Rec(pg, REC + "/pf"); R.wait(800)

    def d1():
        smooth(pg, '.park-card[data-id=kolsai]', "start"); R.wait(1200)
        pg.click('.park-card[data-id=kolsai] [data-act=dl]')
        R.wait(0, until="!!document.querySelector('.park-card[data-id=kolsai] .park-actions').textContent.includes('офлайн')")
        R.wait(1300)
        ctx.set_offline(True); pg.evaluate("dispatchEvent(new Event('offline'))")
    R.step("d1", d1)

    def d2():
        pg.click('.park-card[data-id=kolsai] [data-act=open]'); R.wait(1300)
        pg.click('#btnDemo')
    R.step("d2", d2)

    def d3():
        R.wait(600)
        smooth(pg, '#p-near .chip[data-k=toilets]', "start"); R.wait(1500)
        pg.click('#p-near .item >> nth=0'); R.wait(3800)
        pg.evaluate("window.scrollTo({top:0,behavior:'smooth'})")
    R.step("d3", d3)

    def d4():
        pg.click('.tabs button[data-tab=sun]'); R.wait(300)
        pg.evaluate("window.scrollTo({top:0,behavior:'smooth'})"); R.wait(3800)
        smooth(pg, '#p-sun .verdict', "center")
    R.step("d4", d4)

    def d5():
        pg.click('.tabs button[data-tab=guide]'); R.wait(500)
        pg.click('#langs button[data-l=zh]'); R.wait(1200)
        smooth(pg, '#p-guide .phrase', "center"); R.wait(1300)
        pg.click('#p-guide .phrase >> nth=0')
    R.step("d5", d5)

    def d6():
        pg.click('#dlgX'); pg.click('#langs button[data-l=ru]'); R.wait(300)
        pg.click('.tabs button[data-tab=report]'); R.wait(300)
        smooth(pg, '#p-report', "start"); R.wait(700)
        pg.click('#p-report .rtype[data-t=trash]'); R.wait(300)
        for ch in "Пакеты у тропы":
            pg.keyboard.type(ch) if pg.evaluate("document.activeElement.id")=="rnote" else (pg.click('#rnote'), pg.keyboard.type(ch))
            R.wait(50)
        pg.click('#rsave'); R.wait(900)
        pg.click('#rqr')
    R.step("d6", d6)
    CODE = pg.inner_text('#dlgBody code.blob')
    qr_png = os.path.join(tempfile.gettempdir(), "jolserik-rec-qr.png")
    pg.locator('#dlgBody .qrbox svg').screenshot(path=qr_png)
    R.finish(REC + "/phone.mp4", ["d1", "d2", "d3", "d4", "d5", "d6"])
    ctx.close(); b.close()

    # ---------- ranger laptop with a fake camera that sees the tourist's QR ----------
    from PIL import Image
    q = Image.open(qr_png).convert("RGB").resize((400, 400), Image.NEAREST)
    cam = Image.new("RGB", (640, 480), "white"); cam.paste(q, (120, 40))
    cam_png = os.path.join(tempfile.gettempdir(), "jolserik-rec-cam.png"); cam.save(cam_png)
    y4m = os.path.join(tempfile.gettempdir(), "jolserik-rec-cam.y4m")
    subprocess.run([FF, "-loglevel", "error", "-y", "-loop", "1", "-i", cam_png, "-t", "2", "-pix_fmt", "yuv420p", y4m], check=True)
    b = p.chromium.launch(args=["--lang=ru-RU", "--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream", "--use-file-for-fake-video-capture=" + y4m])
    ctx = b.new_context(viewport={"width": 1280, "height": 720}, device_scale_factor=1.5, locale="ru-RU", permissions=["camera"])
    pg = ctx.new_page()
    pg.goto(URL + "admin.html", wait_until="networkidle"); pg.wait_for_timeout(2500)
    R = Rec(pg, REC + "/af"); R.wait(500)

    def d7():
        smooth(pg, '#bScan', "center"); R.wait(1000)
        pg.click('#bScan')
        try:
            R.wait(0, until="!document.querySelector('#dlg').open", timeout=6)
        except TimeoutError:
            print("WARN: camera scan failed, pasting the same code")
            pg.click('#dlgX'); pg.click('#bPaste'); pg.fill('#pasteTxt', CODE); pg.click('#pasteGo')
        R.wait(1500)
        smooth(pg, '#hot > *', "center")
    R.step("d7", d7)

    def d8():
        smooth(pg, 'aside.side h3', "start"); R.wait(2500)
        for n in (1, 2, 3):
            pg.fill('#covSlider', str(n)); pg.dispatch_event('#covSlider', 'input'); R.wait(1300)
    R.step("d8", d8)
    R.finish(REC + "/admin.mp4", ["d7", "d8"])
    ctx.close(); b.close()

json.dump(marks, open(REC + "/marks.json", "w"), indent=1)
print(marks)

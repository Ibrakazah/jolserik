"""Assemble build/rec/*.webm + build/slides/*.png + build/audio/*.wav into pitch.mp4 (<= 2:55). Run from submission/."""
import json, os, subprocess
SRC = "запись с прода" if "vercel.app" in os.environ.get("JOLSERIK_URL", "vercel.app") else "запись локальной сборки, тот же код"
from playwright.sync_api import sync_playwright
FF = os.path.expanduser("~/.local/bin/ffmpeg")
NARR = json.load(open("tools/narration.json")); D = json.load(open("build/durations.json"))
M = json.load(open("build/rec/marks.json"))
PAD, LEAD = 0.8, 0.25
os.makedirs("build/seg", exist_ok=True); os.makedirs("build/cap", exist_ok=True)
CAP = {
 "d1": ("1", "Скачать парк заранее", "162 КБ, пока есть связь. Дальше — режим полёта"),
 "d2": ("2", "Демо-позиция", "у нижнего Кольсая · 25.11.2026 · 08:30"),
 "d3": ("3", "Туалет по тропе", "320 м · ≈ 10 мин · ↑33 м подъёма<br>по прямой было бы 120 м"),
 "d4": ("4", "Точка разворота", "к среднему озеру: развернитесь<br>не позже <b>12:54</b>"),
 "d5": ("5", "Гид на 中文", "карточки «покажи водителю»<br>中文 → қазақша → русский"),
 "d6": ("6", "Жалоба без сети", "сохранена в телефоне с координатой<br>→ QR рейнджеру"),
}
TPL = """<html><body style="margin:0;width:1920px;height:1080px;background:#f4f0e6;font-family:system-ui,-apple-system,sans-serif;color:#1b2822;position:relative;overflow:hidden">
<div style="position:absolute;left:0;top:0;width:820px;height:1080px;background:#1f4a3a"></div>
<div style="position:absolute;left:980px;top:300px;width:820px">
<div style="font-size:30px;letter-spacing:3px;color:#d9692f;font-weight:700">ШАГ {n} · ТУРИСТ, БЕЗ СВЯЗИ</div>
<div style="font-family:'Iowan Old Style',Palatino,Georgia,serif;font-weight:700;font-size:92px;line-height:1.05;color:#1f4a3a;margin:22px 0 30px">{t}</div>
<div style="font-size:44px;line-height:1.3">{s}</div></div>
<div style="position:absolute;left:980px;bottom:60px;font-size:28px;color:#5f6f66">jolserik.vercel.app · {SRC}</div>
</body></html>"""
with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(viewport={"width": 1920, "height": 1080})
    for k, (n, t, s) in CAP.items():
        pg.set_content(TPL.format(n=n, t=t, s=s, SRC=SRC)); pg.screenshot(path=f"build/cap/{k}.png")
    b.close()

def run(args): subprocess.run([FF, "-loglevel", "error", "-y"] + args, check=True)
VF_OUT = "fps=30,format=yuv420p"
segs = []
for i, blk in enumerate(NARR):
    sid, vis = blk["id"], blk["visual"]; dur = D[sid] + PAD
    out = f"build/seg/{i:02d}-{sid}.mp4"
    audio = ["-itsoffset", str(LEAD), "-i", f"build/audio/{sid}.wav"]
    afilt = f"[1:a]apad,atrim=0:{dur:.2f}[a]"
    if vis.startswith("slide:"):
        img = f"build/slides/{int(vis.split(':')[1]):02d}.png"
        run(["-loop", "1", "-t", f"{dur:.2f}", "-i", img] + audio + ["-filter_complex", f"[0:v]scale=1920:1080,{VF_OUT}[v];{afilt}",
             "-map", "[v]", "-map", "[a]", "-t", f"{dur:.2f}", "-c:v", "libx264", "-preset", "medium", "-crf", "20", "-c:a", "aac", "-b:a", "160k", out])
    elif vis == "phone":
        src = "build/rec/phone.mp4"
        # phone 780x1688 -> height 1000, framed on the dark left panel
        fc = (f"[0:v]trim=start={M[sid]:.3f}:duration={dur:.2f},setpts=PTS-STARTPTS,tpad=stop_mode=clone:stop_duration={dur:.2f},"
              f"scale=-2:1000,pad=iw+24:ih+24:12:12:color=0x17231d[ph];[2:v]scale=1920:1080[bg];[bg][ph]overlay=x=(820-w)/2+0:y=(1080-h)/2,{VF_OUT},trim=duration={dur:.2f}[v];{afilt}")
        run(["-i", src] + audio + ["-loop", "1", "-t", f"{dur:.2f}", "-i", f"build/cap/{sid}.png", "-filter_complex", fc,
             "-map", "[v]", "-map", "[a]", "-t", f"{dur:.2f}", "-c:v", "libx264", "-preset", "medium", "-crf", "20", "-c:a", "aac", "-b:a", "160k", out])
    else:
        src = "build/rec/admin.mp4"
        fc = (f"[0:v]trim=start={M[sid]:.3f}:duration={dur:.2f},setpts=PTS-STARTPTS,tpad=stop_mode=clone:stop_duration={dur:.2f},"
              f"scale=1920:1080,{VF_OUT},trim=duration={dur:.2f}[v];{afilt}")
        run(["-i", src] + audio + ["-filter_complex", fc, "-map", "[v]", "-map", "[a]", "-t", f"{dur:.2f}",
             "-c:v", "libx264", "-preset", "medium", "-crf", "20", "-c:a", "aac", "-b:a", "160k", out])
    segs.append(out)
with open("build/seg/list.txt", "w") as f:
    for s in segs: f.write(f"file '{os.path.abspath(s)}'\n")
run(["-f", "concat", "-safe", "0", "-i", "build/seg/list.txt", "-c:v", "libx264", "-preset", "medium", "-crf", "21",
     "-c:a", "aac", "-b:a", "160k", "-movflags", "+faststart", "pitch.mp4"])
print("done")

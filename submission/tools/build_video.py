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
 "hook": ("", "Закат 16:16,<br>в ущелье —&nbsp;15:41", "связи нет · когда повернуть назад?<br>Жолсерик скажет без интернета"),
 "d1": ("1", "Скачать парк заранее", "162 КБ, пока есть связь. Дальше — режим полёта"),
 "d2": ("2", "Демо-позиция", "у нижнего Кольсая · 25.11.2026 · 08:30"),
 "d3": ("3", "Туалет по тропе", "320 м · ≈ 10 мин · ↑33 м подъёма<br>по прямой было бы 120 м"),
 "d4": ("4", "Точка разворота", "к среднему озеру: развернитесь<br>не позже <b>12:54</b>"),
 "d5": ("5", "Гид на 中文", "карточки «покажи водителю»<br>中文 → қазақша → русский"),
 "d6": ("6", "Жалоба без сети", "сохранена в телефоне с координатой<br>→ QR рейнджеру"),
}
TPL = """<html><body style="margin:0;width:1920px;height:1080px;background:#f4f0e6;font-family:system-ui,-apple-system,sans-serif;color:#1b2822;position:relative;overflow:hidden">
<div style="position:absolute;left:0;top:0;width:900px;height:1080px;background:#1f4a3a"></div>
<div style="position:absolute;left:1000px;top:300px;width:820px">
<div style="font-size:30px;letter-spacing:3px;color:#d9692f;font-weight:700">{kicker}</div>
<div style="font-family:'Iowan Old Style',Palatino,Georgia,serif;font-weight:700;font-size:92px;line-height:1.05;color:#1f4a3a;margin:22px 0 30px">{t}</div>
<div style="font-size:44px;line-height:1.3">{s}</div></div>
<div style="position:absolute;left:1000px;bottom:60px;font-size:28px;color:#5f6f66">jolserik.vercel.app · {SRC}</div>
</body></html>"""
with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(viewport={"width": 1920, "height": 1080})
    for k, (n, t, s) in CAP.items():
        kicker = f"ШАГ {n} · ТУРИСТ, БЕЗ СВЯЗИ" if n else "ОФЛАЙН-ПОПУТЧИК ПО НАЦПАРКАМ"
        html = TPL.format(n=n, t=t, s=s, SRC=SRC, kicker=kicker)
        if not n:  # hook: bigger title
            html = html.replace("font-size:92px", "font-size:108px")
        pg.set_content(html); pg.screenshot(path=f"build/cap/{k}.png")
    # light end card instead of a dark frame: logo, name, link
    team = json.load(open("team.json")) if os.path.exists("team.json") else {}
    who = f'<div style="font-size:34px;color:#5f6f66;margin-top:26px">команда {team["team"]}</div>' if team.get("team") else ""
    pg.set_content(f"""<html><body style="margin:0;width:1920px;height:1080px;background:#f4f0e6;font-family:system-ui,-apple-system,sans-serif;display:flex;align-items:center;justify-content:center;text-align:center;color:#1b2822">
<div><svg viewBox="0 0 64 64" width="220" height="220"><circle cx="32" cy="32" r="30" fill="#1f4a3a"/><path d="M8 44 L24 22 L32 32 L40 18 L56 44 Z" fill="#2f6b52"/><path d="M14 46 C24 40 40 52 52 46" stroke="#7cc6d3" stroke-width="5" fill="none" stroke-linecap="round"/><circle cx="46" cy="16" r="5" fill="#e9a06a"/></svg>
<div style="font-family:'Iowan Old Style',Palatino,Georgia,serif;font-weight:700;font-size:150px;color:#1f4a3a;line-height:1.05">Jolserik</div>
<div style="font-size:40px;margin:14px 0 30px">Пишем в дирекцию Кольсая: бесплатный пилот на сезон 2027</div>
<div style="font-size:56px;font-weight:700;color:#d9692f">jolserik.vercel.app</div>{who}</div></body></html>""")
    pg.screenshot(path="build/cap/end.png")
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
    elif vis == "end":
        run(["-loop", "1", "-t", f"{dur:.2f}", "-i", "build/cap/end.png"] + audio + ["-filter_complex", f"[0:v]scale=1920:1080,{VF_OUT}[v];{afilt}",
             "-map", "[v]", "-map", "[a]", "-t", f"{dur:.2f}", "-c:v", "libx264", "-preset", "medium", "-crf", "20", "-c:a", "aac", "-b:a", "160k", out])
    elif vis.startswith("phone"):
        src = "build/rec/phone.mp4"
        start = M[vis.split(":")[1]] if ":" in vis else M[sid]  # "phone:d3" = reuse that step's footage (hook)
        # phone 780x1688: keep the top 80% of the screen (map + panel), scale to 1040 px high -> ~30% larger phone
        fc = (f"[0:v]trim=start={start:.3f}:duration={dur:.2f},setpts=PTS-STARTPTS,tpad=stop_mode=clone:stop_duration={dur:.2f},"
              f"crop=iw:ih*0.80:0:0,scale=-2:1040,pad=iw+20:ih+20:10:10:color=0x17231d[ph];[2:v]scale=1920:1080[bg];[bg][ph]overlay=x=(900-w)/2:y=(1080-h)/2,{VF_OUT},trim=duration={dur:.2f}[v];{afilt}")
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

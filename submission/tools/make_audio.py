"""Voice every narration block with macOS `say -v Milena`; writes build/audio/<id>.m4a and build/durations.json"""
import json, os, subprocess, sys
RATE = sys.argv[1] if len(sys.argv) > 1 else "185"
FF = os.path.expanduser("~/.local/bin/ffmpeg"); FP = os.path.expanduser("~/.local/bin/ffprobe")
if not os.path.exists(FP): FP = "ffprobe"
os.makedirs("build/audio", exist_ok=True)
dur = {}
for b in json.load(open("tools/narration.json")):
    a = f"build/audio/{b['id']}.aiff"; w = f"build/audio/{b['id']}.wav"
    # a live recording in voice/<id>.(m4a|wav|mp3) wins over speech synthesis (see pitch_script.md)
    live = next((f"voice/{b['id']}.{ext}" for ext in ("m4a", "wav", "mp3", "aac") if os.path.exists(f"voice/{b['id']}.{ext}")), None)
    if live:
        print("live voice:", live)
        subprocess.run([FF, "-loglevel", "error", "-y", "-i", live, "-af", "silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse,loudnorm",
                        "-ar", "48000", "-ac", "2", w], check=True)
    else:
        subprocess.run(["say", "-v", "Milena", "-r", RATE, "-o", a, b["text"]], check=True)
        subprocess.run([FF, "-loglevel", "error", "-y", "-i", a, "-ar", "48000", "-ac", "2", w], check=True)
    d = float(subprocess.check_output([FP, "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", w]))
    dur[b["id"]] = round(d, 2)
json.dump(dur, open("build/durations.json", "w"), indent=1)
print(dur, "total", round(sum(dur.values()), 1))

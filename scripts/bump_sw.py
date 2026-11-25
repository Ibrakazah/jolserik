"""Write sw.js VERSION = short hash of every file in the SHELL list. Run after changing any app file.
python3 scripts/bump_sw.py            # update
python3 scripts/bump_sw.py --check    # exit 1 if stale (used by scripts/check.py)"""
import hashlib
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
SW = ROOT / "sw.js"


def shell_hash():
    sw = SW.read_text()
    files = re.findall(r'"([^"]+)"', re.search(r"const SHELL = \[(.*?)\];", sw, re.S).group(1))
    h = hashlib.sha1()
    for f in files:
        if f == "./":
            continue
        h.update(f.encode())
        h.update((ROOT / f).read_bytes())
    # the worker's own logic (without the VERSION line) is part of the release too
    h.update(re.sub(r'const VERSION = "[^"]*";', "", sw).encode())
    return h.hexdigest()[:10]


def current():
    return re.search(r'const VERSION = "([^"]*)";', SW.read_text()).group(1)


if __name__ == "__main__":
    want = shell_hash()
    if "--check" in sys.argv:
        ok = current() == want
        print("sw.js VERSION", "ok" if ok else f"stale: {current()} != {want} (run python3 scripts/bump_sw.py)")
        sys.exit(0 if ok else 1)
    SW.write_text(re.sub(r'const VERSION = "[^"]*";', f'const VERSION = "{want}";', SW.read_text()))
    print("sw.js VERSION =", want)

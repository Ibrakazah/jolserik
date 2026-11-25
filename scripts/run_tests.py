"""Run every tests/test_*.py one by one; stop at the first failure.
Run: python3 scripts/run_tests.py   (exit code 1 on failure)"""
import pathlib
import subprocess
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent


def main():
    tests = sorted((ROOT / "tests").glob("test_*.py"))
    for t in tests:
        print(f"== {t.name}", flush=True)
        r = subprocess.run([sys.executable, str(t)], cwd=ROOT)
        if r.returncode:
            print(f"FAILED: {t.name} (exit {r.returncode})")
            return 1
    print(f"OK: {len(tests)} test files")
    return 0


if __name__ == "__main__":
    sys.exit(main())

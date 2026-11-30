#!/usr/bin/env python3
"""Run the whole SmartPC Advisor project (backend + frontend) with one command.

    python3 run.py           # development: reloads when you edit the code
    python3 run.py --prod    # much faster pages: builds the frontend first (use for demos)

First run installs everything; later runs start straight away. Ctrl+C stops both.
Add --no-browser to leave the browser closed.
"""
import os
import secrets
import shutil
import signal
import socket
import subprocess
import sys
import threading
import time
import urllib.request
import webbrowser
from pathlib import Path

ROOT = Path(__file__).resolve().parent
BACKEND = ROOT / "backend"
FRONTEND = ROOT / "frontend"
VENV = BACKEND / ".venv"
WINDOWS = os.name == "nt"
VENV_PY = VENV / ("Scripts/python.exe" if WINDOWS else "bin/python")
BACKEND_PORT, FRONTEND_PORT = 8000, 3000
BACKEND_URL = f"http://localhost:{BACKEND_PORT}"
FRONTEND_URL = f"http://localhost:{FRONTEND_PORT}"


def log(msg):
    print(f"[run] {msg}", flush=True)


def step(cmd, cwd):
    if subprocess.run(cmd, cwd=cwd).returncode != 0:
        sys.exit(f"[run] Command failed: {' '.join(map(str, cmd))}")


def check_tools():
    if sys.version_info < (3, 11):
        sys.exit("[run] Python 3.11 or newer is required.")
    node, npm = shutil.which("node"), shutil.which("npm")
    if not node or not npm:
        sys.exit("[run] Node.js 20+ is required: https://nodejs.org")
    version = subprocess.check_output([node, "--version"], text=True).strip()
    if int(version.lstrip("v").split(".")[0]) < 20:
        sys.exit(f"[run] Node.js 20+ is required, found {version}.")
    return npm


def check_ports():
    for port in (BACKEND_PORT, FRONTEND_PORT):
        for host in ("127.0.0.1", "::1"):
            try:
                socket.create_connection((host, port), timeout=0.5).close()
            except OSError:
                continue
            sys.exit(f"[run] Port {port} is already in use. Stop the program using it, then run again.")


def setup_backend():
    healthy = VENV_PY.exists() and subprocess.run([VENV_PY, "-c", "import pip"], capture_output=True).returncode == 0
    if not healthy:
        log("Creating Python virtual environment...")
        step([sys.executable, "-m", "venv", "--clear", VENV], BACKEND)

    requirements = BACKEND / "requirements.txt"
    stamp = VENV / ".requirements-installed"
    wanted = requirements.read_text()
    if not stamp.exists() or stamp.read_text() != wanted:
        log("Installing backend packages...")
        step([VENV_PY, "-m", "pip", "install", "-q", "-r", requirements], BACKEND)
        stamp.write_text(wanted)

    env = BACKEND / ".env"
    if not env.exists():
        text = (BACKEND / ".env.example").read_text()
        env.write_text(text.replace("change-me-to-a-long-random-string", secrets.token_hex(32)))
        log("Created backend/.env")


def setup_frontend(npm):
    installed = FRONTEND / "node_modules" / ".package-lock.json"
    manifests = [FRONTEND / "package.json", FRONTEND / "package-lock.json"]
    if not installed.exists() or any(f.exists() and f.stat().st_mtime > installed.stat().st_mtime for f in manifests):
        log("Installing frontend packages (this can take a few minutes)...")
        step([npm, "install"], FRONTEND)
        if installed.exists():
            installed.touch()  # npm leaves it untouched when nothing changed

    env = FRONTEND / ".env.local"
    if not env.exists():
        shutil.copy(FRONTEND / ".env.example", env)
        log("Created frontend/.env.local")


def start(name, cmd, cwd):
    """Start a server in its own process group and prefix its output with its name."""
    proc = subprocess.Popen(
        cmd, cwd=cwd, stdout=subprocess.PIPE, stderr=subprocess.STDOUT,
        text=True, encoding="utf-8", errors="replace",
        env={**os.environ, "PYTHONUNBUFFERED": "1"}, start_new_session=not WINDOWS,
    )

    def pump():
        for line in proc.stdout:
            print(f"[{name}] {line}", end="", flush=True)

    threading.Thread(target=pump, daemon=True).start()
    return proc


def stop(proc):
    """Stop a server and every child it spawned (npm and uvicorn both spawn some)."""
    if WINDOWS:
        subprocess.run(["taskkill", "/F", "/T", "/PID", str(proc.pid)], capture_output=True)
        return
    try:
        os.killpg(proc.pid, signal.SIGTERM)
        deadline = time.time() + 8
        while time.time() < deadline:
            proc.poll()
            os.killpg(proc.pid, 0)  # raises once the whole group has exited
            time.sleep(0.2)
        os.killpg(proc.pid, signal.SIGKILL)
    except (ProcessLookupError, PermissionError):
        pass


def wait_for(url, procs, timeout=180):
    deadline = time.time() + timeout
    while time.time() < deadline:
        if any(p.poll() is not None for p in procs):
            return False
        try:
            urllib.request.urlopen(url, timeout=60).close()
            return True
        except OSError:
            time.sleep(0.5)
    return False


def main():
    npm = check_tools()
    check_ports()
    setup_backend()
    setup_frontend(npm)
    prod = "--prod" in sys.argv
    if prod:
        log("Building the frontend for production (about a minute)...")
        step([npm, "run", "build"], FRONTEND)

    def interrupt(*_):
        raise KeyboardInterrupt

    signal.signal(signal.SIGTERM, interrupt)
    if not WINDOWS:
        signal.signal(signal.SIGHUP, interrupt)  # terminal window closed

    procs = []
    code = 0
    try:
        log("Starting backend and frontend...")
        server = [VENV_PY, "-m", "uvicorn", "app.main:app", "--port", str(BACKEND_PORT)]
        procs.append(start("backend", server if prod else server + ["--reload"], BACKEND))
        procs.append(start("frontend", [npm, "run", "start" if prod else "dev"], FRONTEND))

        if wait_for(f"{BACKEND_URL}/api/health", procs) and wait_for(FRONTEND_URL, procs):
            log(f"Ready!  App: {FRONTEND_URL}   API docs: {BACKEND_URL}/docs   (Ctrl+C to stop)")
            if "--no-browser" not in sys.argv:
                webbrowser.open(FRONTEND_URL)
        elif all(p.poll() is None for p in procs):
            log("The servers are slow to respond; check the messages above.")

        while all(p.poll() is None for p in procs):
            time.sleep(0.5)
        log("A server stopped unexpectedly; see the messages above.")
        code = 1
    except KeyboardInterrupt:
        print()
        log("Stopping...")
    finally:
        signal.signal(signal.SIGINT, signal.SIG_IGN)  # a second Ctrl+C must not interrupt cleanup
        for p in procs:
            stop(p)
    sys.exit(code)


if __name__ == "__main__":
    main()

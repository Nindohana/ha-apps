"""GymLog : sert la page et garde les données dans /data/gymlog.json (bibliothèque standard uniquement)."""
import json
import math
import os
import re
import shutil
import threading
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import parse_qs, urlsplit

APP = os.path.dirname(os.path.abspath(__file__))
DATA = os.environ.get("GYMLOG_DATA", "/data")
PORT = int(os.environ.get("GYMLOG_PORT", "8099"))
# Seul le Supervisor (ingress) peut joindre le serveur : c'est lui qui vérifie la connexion à Home Assistant.
ALLOWED = set(os.environ.get("GYMLOG_ALLOW", "172.30.32.2").split(","))
FILE = os.path.join(DATA, "gymlog.json")
BACKUP = FILE + ".bak"
MAX_BODY = 4 * 1024 * 1024
ID = re.compile(r"^[A-Za-z0-9_-]{1,64}$")
TAGS = {"push", "pull", "legs", "abs", "cardio"}
FILES = {
    "/": ("index.html", "text/html; charset=utf-8", "no-store"),
    "/index.html": ("index.html", "text/html; charset=utf-8", "no-store"),
    "/fonts/archivo.woff2": ("fonts/archivo.woff2", "font/woff2", "public, max-age=31536000"),
}
lock = threading.Lock()


def number(v, low, high):
    if isinstance(v, bool) or not isinstance(v, (int, float)) or not math.isfinite(v) or not low <= v <= high:
        raise ValueError("nombre invalide")
    return v


def clean(col, key, d):
    """Vérifie un document et n'en garde que les champs connus."""
    if not isinstance(d, dict):
        raise ValueError("document invalide")
    if col == "machines":
        name = str(d.get("name") or "").strip()[:60]
        if not name:
            raise ValueError("nom vide")
        return {"name": name, "t": number(d.get("t", 0), 0, 1e14), "tag": d.get("tag") if d.get("tag") in TAGS else None}
    if col == "sets":
        if not ID.match(str(d.get("m"))):
            raise ValueError("machine invalide")
        return {"m": d["m"], "w": number(d.get("w"), 0, 5000), "r": number(d.get("r"), 1, 5000), "t": number(d.get("t"), 0, 1e14)}
    if key == "session":
        return {"t": number(d.get("t"), 0, 1e14)}
    if key == "main":
        return {"autoRest": bool(d.get("autoRest", True)), "restSec": number(d.get("restSec", 90), 5, 3600),
                "step": number(d.get("step", 2.5), 0.1, 100)}
    raise ValueError("réglage inconnu")


def read(path):
    with open(path, encoding="utf-8") as f:
        s = json.load(f)
    return {"rev": int(s.get("rev", 1)), **{c: dict(s.get(c) or {}) for c in ("machines", "sets", "settings")}}


def load():
    for path in (FILE, BACKUP):
        if os.path.exists(path):
            try:
                return read(path)
            except (ValueError, OSError, TypeError, AttributeError) as e:
                print(f"Lecture impossible de {path} : {e}")
                shutil.copy(path, path + ".illisible")
    if os.path.exists(FILE) or os.path.exists(BACKUP):
        raise SystemExit("Données illisibles : restaure une sauvegarde Home Assistant de GymLog.")
    seed = os.path.join(APP, "seed.json")
    s = read(seed) if os.path.exists(seed) else {"rev": 1, "machines": {}, "sets": {}, "settings": {}}
    save(s)
    print(f"Premier démarrage : {len(s['machines'])} machines et {len(s['sets'])} séries reprises.")
    return s


def save(s):
    tmp = FILE + ".tmp"
    with open(tmp, "w", encoding="utf-8") as f:
        json.dump(s, f, ensure_ascii=False, separators=(",", ":"))
        f.flush()
        os.fsync(f.fileno())
    if os.path.exists(FILE):
        shutil.copy(FILE, BACKUP)
    os.replace(tmp, FILE)


def apply(ops):
    global state
    with lock:
        new = {c: dict(state[c]) for c in ("machines", "sets", "settings")}
        ignored = 0
        for op in ops:
            try:
                col, key = op["col"], op["id"]
                if col not in new or not isinstance(key, str) or not ID.match(key):
                    raise ValueError("adresse invalide")
                if op.get("data") is None:
                    new[col].pop(key, None)
                else:
                    new[col][key] = clean(col, key, op["data"])
            except (ValueError, KeyError, TypeError, AttributeError) as e:
                ignored += 1
                print(f"Modification ignorée : {e}")
        new["rev"] = state["rev"] + 1
        save(new)
        state = new
        return {"rev": new["rev"], "ignored": ignored}


class Handler(BaseHTTPRequestHandler):
    protocol_version = "HTTP/1.1"
    timeout = 60

    def reply(self, code, body, ctype="application/json", cache="no-store"):
        if not isinstance(body, bytes):
            body = json.dumps(body, ensure_ascii=False).encode()
        self.send_response(code)
        self.send_header("Content-Type", ctype)
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", cache)
        self.send_header("X-Content-Type-Options", "nosniff")
        self.end_headers()
        self.wfile.write(body)

    def refused(self):
        if self.client_address[0] in ALLOWED:
            return False
        self.close_connection = True
        self.reply(403, {"error": "accès par Home Assistant uniquement"})
        return True

    def do_GET(self):
        if self.refused():
            return
        url = urlsplit(self.path)
        path = "/" + url.path.lstrip("/")
        if path == "/api/state":
            rev = parse_qs(url.query).get("rev", [""])[0]
            s = state
            return self.reply(200, {"rev": s["rev"], "same": True} if rev == str(s["rev"]) else s)
        if path in FILES:
            name, ctype, cache = FILES[path]
            with open(os.path.join(APP, name), "rb") as f:
                return self.reply(200, f.read(), ctype, cache)
        self.reply(404, {"error": "introuvable"})

    def do_POST(self):
        if self.refused():
            return
        try:
            size = int(self.headers.get("Content-Length", ""))
        except ValueError:
            size = -1
        if not 0 <= size <= MAX_BODY:
            self.close_connection = True
            return self.reply(413, {"error": "taille refusée"})
        raw = self.rfile.read(size)
        if urlsplit(self.path).path.lstrip("/") != "api/ops":
            return self.reply(404, {"error": "introuvable"})
        try:
            ops = json.loads(raw)["ops"]
            if not isinstance(ops, list):
                raise ValueError
        except (ValueError, KeyError, TypeError):
            return self.reply(400, {"error": "requête invalide"})
        try:
            self.reply(200, apply(ops))
        except OSError as e:
            print(f"Écriture impossible : {e}")
            self.reply(500, {"error": "écriture impossible"})

    def log_message(self, *a):
        pass


if __name__ == "__main__":
    state = load()
    print(f"GymLog prêt : {len(state['machines'])} machines, {len(state['sets'])} séries.")
    ThreadingHTTPServer(("", PORT), Handler).serve_forever()

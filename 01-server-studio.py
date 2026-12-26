# -*- coding: utf-8 -*-
"""استودیوی مدل: ذخیرهٔ مدل‌های GLB (base64) و جای آن‌ها در دنیا."""
import uuid, re
from flask import Blueprint, request, jsonify, abort
from srv_db import col, lock
from srv_auth import admin_only
from srv_config import FOOT, CATALOG, COST

bp = Blueprint("studio", __name__)
db = col.database.studio if col is not None else None
mem = {}

def get(k): return db.find_one({"_id": k}) if db is not None else mem.get(k)
def put(d):
    if db is not None: db.replace_one({"_id": d["_id"]}, d, upsert=True)
    else: mem[d["_id"]] = d
def index(): return get("index") or {"_id": "index", "models": [], "places": []}

def reg():
    for m in index()["models"]:
        if m.get("build"):
            k = "u_" + m["id"]
            FOOT[k], CATALOG[k], COST[k] = (m["w"], m["d"]), m["name"], m["cost"]

reg()

@bp.before_app_request
def before():
    if request.path.startswith("/api/admin/building"): reg()

@bp.delete("/api/admin/studio/override/<t>")
@admin_only
def restore(t):
    with lock:
        d = index()
        d["models"] = [m for m in d["models"] if m.get("replace") != t]
        put(d)
    return jsonify(ok=True)

@bp.get("/api/studio")
def listing():
    reg()
    d = index()
    return jsonify(models=d["models"], places=d["places"], citizen=d.get("citizen"))

@bp.get("/api/studio/model/<mid>")
def one(mid):
    d = get("m_" + mid) or abort(404)
    return jsonify(data=d["data"])

@bp.post("/api/admin/studio/model")
@admin_only
def save_model():
    j = request.get_json(silent=True) or {}
    data = str(j.get("data") or "")
    if not data or len(data) > 6_000_000:
        return jsonify(error="حجم مدل باید کمتر از حدود ۴ مگابایت باشد"), 400
    with lock:
        d = index()
        known = {m["id"] for m in d["models"]}
        mid = j["id"] if j.get("id") in known else uuid.uuid4().hex[:10]
        meta = {"id": mid, "name": str(j.get("name") or "مدل")[:40], "rev": uuid.uuid4().hex[:6]}
        meta["name"] = re.sub(r'[<>"&]', "", meta["name"])
        icon = str(j.get("icon") or "🏠")
        ok = re.fullmatch(r"data:image/png;base64,[A-Za-z0-9+/=]{1,20000}", icon) or (len(icon) <= 4 and "<" not in icon)
        meta["icon"] = icon if ok else "🏠"
        t = str(j.get("replace") or "")
        meta["replace"] = t if t in CATALOG and t not in ("road", "path", "wall") and not t.startswith("u_") else ""
        meta["build"] = bool(j.get("build")) and not meta["replace"]
        meta["w"], meta["d"] = (max(2, min(20, int(j.get(k) or 6))) for k in ("w", "d"))
        meta["cost"] = max(0, min(10**9, int(j.get("cost") or 0)))
        if meta["replace"]:
            d["models"] = [m for m in d["models"] if m.get("replace") != meta["replace"]]
        put({"_id": "m_" + mid, "data": data})
        d["models"] = [m for m in d["models"] if m["id"] != mid] + [meta]
        put(d)
        reg()
    return jsonify(meta)

@bp.post("/api/admin/studio/citizen")
@admin_only
def save_citizen():
    j = request.get_json(silent=True) or {}
    col_ = {k: [int(c) & 0xffffff for c in v][:8] for k, v in (j.get("colors") or {}).items() if k in ("skin", "cloth", "hair", "pants", "shoes") and v}
    sc = {k: [max(.5, min(2.0, float(n))) for n in v][:3] for k, v in (j.get("scale") or {}).items() if k in ("head", "body", "arm", "leg")}
    with lock:
        d = index()
        d["citizen"] = {"colors": col_, "scale": sc}
        put(d)
    return jsonify(ok=True)

@bp.post("/api/admin/studio/places")
@admin_only
def save_places():
    j = request.get_json(silent=True) or {}
    with lock:
        d = index()
        d["places"] = [{"m": str(p["m"]), "x": float(p["x"]), "z": float(p["z"]), "r": float(p.get("r", 0))}
                       for p in (j.get("places") or [])[:300]]
        put(d)
    return jsonify(ok=True)

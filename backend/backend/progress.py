import json
import os
from datetime import datetime, timedelta, timezone
from threading import Lock

from flask import abort, jsonify, request, session

TASHKENT = timezone(timedelta(hours=5))

# Test javoblari faqat serverda turadi (0 = birinchi variant)
ANSWERS = {
    "html-1": [1, 0, 2],
    "html-2": [0, 2, 1],
    "html-3": [2, 1, 0],
    "html-4": [1, 2, 0],
    "html-5": [0, 1, 2],
}


def register(app, users, base):
    path = base / "progress.json"
    lock = Lock()

    def current_phone():
        phone = session.get("phone")
        if phone not in users:
            abort(401)
        return phone

    def load():
        return json.loads(path.read_text(encoding="utf-8")) if path.exists() else {}

    def update(lesson=None):
        phone = current_phone()
        with lock:
            data = load()
            me = data.setdefault(phone, {"days": [], "done": []})
            today = datetime.now(TASHKENT).date().isoformat()
            if today not in me["days"]:
                me["days"].append(today)
            if lesson and lesson not in me["done"]:
                me["done"].append(lesson)
            tmp = base / "progress.tmp"
            tmp.write_text(json.dumps(data, indent=2), encoding="utf-8")
            os.replace(tmp, path)
        return {"today": today, **me}

    @app.get("/api/progress")
    def get_progress():
        return jsonify(update())

    @app.post("/api/progress")
    def check_test():
        phone = current_phone()
        data = request.get_json(silent=True)
        if not isinstance(data, dict):
            abort(400)
        lesson = str(data.get("lesson", ""))
        if lesson not in ANSWERS:
            abort(400)

        ids = list(ANSWERS)
        index = ids.index(lesson)
        done = load().get(phone, {}).get("done", [])
        if index and ids[index - 1] not in done:
            return jsonify(error="Avval oldingi darsdan o'ting."), 403

        right = ANSWERS[lesson]
        given = data.get("answers")
        if not isinstance(given, list) or len(given) != len(right):
            abort(400)
        score = sum(a == b for a, b in zip(given, right))
        passed = score == len(right)
        return jsonify(passed=passed, score=score, progress=update(lesson if passed else None))
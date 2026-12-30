"""Admin-only, bounded uploads. The lesson link is committed with the file manifest."""
import hashlib
import json
import re
import time
import uuid
from flask import abort, jsonify, request
from itsdangerous import URLSafeTimedSerializer, BadSignature
from persistent_files import CHUNK

PART = 1024 * 1024
MAX_MB = 200
TYPES = {"video": ("mp4", "webm"), "audio": ("mp3", "wav", "ogg", "m4a")}


def register(app, require_admin, get_db, topics, remote):
    signer = URLSafeTimedSerializer(app.secret_key, salt="lesson-media-v1")

    @app.post("/api/admin/media/start")
    def start_media():
        actor = require_admin()
        if not remote:
            abort(400)
        data = request.get_json()
        if not isinstance(data,dict): abort(400)
        kind, ext = data.get("kind"), data.get("ext")
        size, topic = data.get("size"), data.get("topic")
        if not isinstance(kind, str) or topic not in topics or ext not in TYPES.get(kind, ()):
            abort(400)
        if type(size) is not int or not 0 < size <= MAX_MB * PART:
            return jsonify(error="Fayl hajmi 1 baytdan 200 MB gacha bo‘lishi kerak."), 400
        con = get_db()
        lesson = con.execute("SELECT data FROM lessons WHERE topic=?", (topic,)).fetchone()
        if not lesson:
            abort(404)
        old = json.loads(lesson[0]).get(kind) or ""
        if old != data.get("previous", ""):
            return conflict()
        name = uuid.uuid4().hex + "." + ext
        now = int(time.time())
        # Only expire unfinished transfers long after their signed token expires.
        with con:
            con.execute("DELETE FROM stored_files WHERE complete=0 AND created<? AND name IN "
                        "(SELECT name FROM stored_files WHERE complete=0 AND created<? LIMIT 1)",
                        (now-86400, now-86400))
            con.execute("INSERT INTO stored_files(name,size,created) VALUES(?,?,?)", (name,size,now))
        token = signer.dumps([actor["phone"], name, topic, kind, size, old])
        return jsonify(token=token, partSize=PART)

    def conflict():
        return jsonify(error="Dars o‘zgargan. Sahifani yangilab, qayta tekshiring."), 409

    def authorize():
        actor = require_admin()
        try:
            info = signer.loads(request.headers.get("X-Upload-Token", ""), max_age=21600)
        except BadSignature:
            abort(403)
        if info[0] != actor["phone"]:
            abort(403)
        return info[1:]

    @app.post("/api/admin/media/part/<int:index>")
    def media_part(index):
        name, topic, kind, size, old = authorize()
        length = min(PART, size - index*PART)
        if length <= 0 or request.content_length != length:
            abort(400)
        block = request.get_data(cache=False)
        if len(block) != length or hashlib.sha256(block).hexdigest() != request.headers.get("X-Part-SHA256"):
            abort(400)
        if index == 0 and kind == "video":
            if not (block[4:8] == b"ftyp" if name.endswith(".mp4") else block.startswith(bytes.fromhex("1a45dfa3"))):
                return jsonify(error="MP4 yoki WebM formatidagi video tanlang."), 400
        con = get_db()
        with con:
            con.execute("BEGIN IMMEDIATE")
            if not con.execute("SELECT 1 FROM stored_files WHERE name=? AND complete=0", (name,)).fetchone():
                abort(409)
            for start in range(0, length, 4*CHUNK):
                values = [(name,(index*PART+p)//CHUNK,block[p:p+CHUNK])
                          for p in range(start,min(length,start+4*CHUNK),CHUNK)]
                con.execute("INSERT OR REPLACE INTO stored_file_chunks(name,part,data) VALUES "
                            + ",".join("(?,?,?)" for _ in values),
                            tuple(v for triple in values for v in triple))
        return jsonify(ok=True)

    @app.post("/api/admin/media/finish")
    def finish_media():
        name, topic, kind, size, old = authorize()
        body = request.get_json()
        if not isinstance(body,dict): abort(400)
        digest = body.get("sha256","")
        if not isinstance(digest, str) or not re.fullmatch("[a-f0-9]{64}", digest):
            abort(400)
        con = get_db()
        url = "/api/media/" + name
        with con:
            con.execute("BEGIN IMMEDIATE")
            data = json.loads(con.execute("SELECT data FROM lessons WHERE topic=?", (topic,)).fetchone()[0])
            current = data.get(kind) or ""
            if current not in (old, url):
                return conflict()
            if current != url:
                if not con.execute("SELECT 1 FROM stored_files WHERE name=? AND complete=0", (name,)).fetchone():
                    abort(409)
                count, total = con.execute("SELECT COUNT(*), SUM(length(data)) FROM stored_file_chunks WHERE name=?", (name,)).fetchone()
                if count != (size+CHUNK-1)//CHUNK or total != size:
                    return jsonify(error="Yuklash tugamadi. Avvalgi dars saqlandi."),409
                con.execute("UPDATE stored_files SET complete=1,sha256=? WHERE name=?", (digest,name))
                data[kind] = url
                if kind == "video": data.pop("guide", None)
                con.execute("UPDATE lessons SET data=? WHERE topic=?", (json.dumps(data),topic))
        return jsonify(lesson={k:data.get(k) for k in ("title","draft","audio","video")})

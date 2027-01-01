"""Daily private SQLite snapshots. Never include prior backup payloads."""
import base64, hashlib, hmac, json, os, tempfile, zlib
from pathlib import Path
from datetime import datetime
from cryptography.fernet import Fernet
from flask import abort,request,jsonify,Response
from remote_backup import snapshot

SCHEMA="""
CREATE TABLE IF NOT EXISTS daily_runs(
 day TEXT PRIMARY KEY, started INTEGER NOT NULL, finished INTEGER, state TEXT NOT NULL,
 manifest TEXT, size INTEGER, digest TEXT);
CREATE TABLE IF NOT EXISTS daily_blocks(id TEXT PRIMARY KEY, data BLOB NOT NULL);
"""
BLOCK=512*1024

def keys(secret):
    seed=secret.encode() if isinstance(secret,str) else secret
    key=hmac.digest(seed,b'saiko-daily-archive-v1','sha256')
    return Fernet(base64.urlsafe_b64encode(key)),key

def build(connect,con,secret,day,t,now):
    cipher,key=keys(secret)
    with tempfile.TemporaryDirectory() as tmp:
        path=Path(tmp)/'saiko.db'
        snapshot(connect,path,daily=True)
        size=path.stat().st_size
        digest=hashlib.sha256()
        parts=[]
        existing={r[0] for r in con.execute("SELECT id FROM daily_blocks")}
        with path.open('rb') as f:
            while True:
                raw=f.read(BLOCK)
                if not raw:break
                digest.update(raw)
                name=hmac.digest(key,raw,'sha256').hex()
                parts.append(name)
                if name not in existing:
                    block=cipher.encrypt(zlib.compress(raw,5))
                    con.execute("INSERT OR IGNORE INTO daily_blocks VALUES(?,?)",(name,block))
                    con.commit()
                    existing.add(name)
        con.execute('BEGIN IMMEDIATE')
        try:
            if not con.execute("""UPDATE daily_runs SET finished=?,state='ready',manifest=?,size=?,digest=?
                WHERE day=? AND started=? AND state='running'""",
                (now(),json.dumps(parts),size,digest.hexdigest(),day,t)).rowcount:
                raise RuntimeError('Backup lease expired')
            con.execute("""DELETE FROM daily_runs WHERE day NOT IN
                (SELECT day FROM daily_runs WHERE state='ready' ORDER BY day DESC LIMIT 7) AND day<=?""",(day,))
            con.execute("""DELETE FROM daily_blocks WHERE id NOT IN
                (SELECT j.value FROM daily_runs r,json_each(r.manifest) j WHERE r.state='ready')""")
            con.commit()
        except Exception:
            con.rollback()
            raise

        try:
            from offsite import upload
            return upload(path,day)
        except Exception:
            return "failed"

def register(app,connect,db,require_admin,owner,now,tz,row,rows,run):
    def guard():
        if require_admin()['phone']!=owner:abort(403)

    @app.get('/api/admin/daily')
    def daily_backup_history():
        guard()
        return jsonify(today=datetime.fromtimestamp(now(),tz).date().isoformat(),items=rows("""SELECT day,started,finished,size,
            CASE WHEN state='running' AND started<? THEN 'failed' ELSE state END state,
            json_array_length(manifest) parts,digest FROM daily_runs ORDER BY day DESC LIMIT 8""",now()-900))

    @app.get('/api/admin/daily/<day>/<int:part>')
    def download_part(day,part):
        guard()
        info=row("SELECT manifest FROM daily_runs WHERE day=? AND state='ready'",day)
        if not info:abort(404)
        parts=json.loads(info['manifest'])
        if part>=len(parts):abort(404)
        data=row("SELECT data FROM daily_blocks WHERE id=?",parts[part])
        if not data:abort(404)
        cipher,key=keys(app.secret_key)
        raw=zlib.decompress(cipher.decrypt(bytes(data['data'])))
        if hmac.digest(key,raw,'sha256').hex()!=parts[part]:abort(500)
        return Response(raw,mimetype='application/octet-stream',headers={'Cache-Control':'private, no-store'})

    @app.get('/api/scheduled/daily-backup')
    @app.post('/api/admin/daily')
    def make_backup():
        manual=request.method=='POST'
        t=now()
        local=datetime.fromtimestamp(t,tz)
        if manual:guard()
        else:
            token=os.getenv('CRON_SECRET')
            if token and not hmac.compare_digest(request.headers.get('Authorization','').encode(),('Bearer '+token).encode()):abort(403)
            # Without a provisioned secret this route can only start the due job once.
            if not token and (local.hour!=2 or not request.user_agent.string.startswith('vercel-cron/')):abort(404)
        day=local.date().isoformat()
        claimed=run("""INSERT INTO daily_runs(day,started,state) VALUES(?,?,'running')
            ON CONFLICT(day) DO UPDATE SET started=excluded.started,state='running'
            WHERE ? AND state!='ready' AND (state='failed' OR started<?)""",day,t,int(manual),t-900).rowcount
        if claimed:
            try:
                result=build(connect,db(),app.secret_key,day,t,now)
                if result=="failed":
                    app.logger.error("External backup failed. Internal copy retained.")
                    try:
                        run("INSERT INTO errors(source,message,detail,url,created) VALUES(?,?,?,?,?)",
                            "backend","Tashqi zaxira yuklanmadi","Ichki nusxa saqlandi. S3/R2 sozlamalarini tekshiring.",request.path,now())
                    except Exception:
                        db().rollback()
                    return jsonify(error="Ichki nusxa saqlandi. Tashqi zaxira yuklanmadi."),503
                return jsonify(ok=True,external=result)
            except Exception:
                db().rollback()
                run("UPDATE daily_runs SET state='failed' WHERE day=? AND started=? AND state='running'",day,t)
                app.logger.exception("Daily snapshot failed")
                return jsonify(error="Zaxira yaratilmadi. Qayta urinib ko‘ring."),503
        return jsonify(ok=True)

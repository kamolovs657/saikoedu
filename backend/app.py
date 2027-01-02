import market
import lesson_videos
import video_check
import daily
import admin_activity
import account_safety
import billing
import milestones
import benefits
import student_rooms
import showcase
import medal_lab
import studio
import services
import hmac
import json
import os
import re
import secrets
import sqlite3
import sys
import time
import traceback
import uuid
import tempfile
import zipfile
from datetime import datetime, timedelta, timezone
from pathlib import Path

from flask import Flask, abort, has_request_context, g, jsonify, request, send_from_directory, send_file, session
from werkzeug.exceptions import HTTPException
from werkzeug.security import check_password_hash, generate_password_hash

from curriculum import ANSWERS, LEVEL_XP, MAX_TRIES, PASS_SCORE, SECTIONS
from contextlib import closing
from db_adapter import config, connect as open_database, RemoteDatabaseError
from homework import brief
from persistent_files import FileStore, SCHEMA as FILE_SCHEMA, CLOUD_MAX

DB_REMOTE, TURSO_URL, TURSO_TOKEN = config()
if os.getenv("VERCEL") == "1" and not DB_REMOTE:
    raise RuntimeError("Configure Turso on Vercel. Temporary SQLite storage is disabled.")
DB_BACKEND = "turso" if DB_REMOTE else "sqlite"

BASE = Path(__file__).resolve().parent
OWNER = "+998942236823"
V10 = json.loads((BASE / "v10_catalog.json").read_text(encoding="utf8"))
SECTIONS.update(V10["sections"])
EXAMS = V10["exam_seconds"]
import course_extension as extension
SECTIONS.update(extension.sections)

packs = json.loads((BASE/"practice.json").read_text(encoding="utf8"))
TASKS = packs["tasks"]
TASKS.update(extension.tasks)
PROJECTS = {V10["project_last"].get(c, SECTIONS[c][-1]): a for c,a in packs["projects"].items()}
ALLOWED_DOCS = {".blend",".docx",".xlsx",".pptx",".csv",".py",".js",".css",".sql",".svg",".psd",".ai",".fig",".json",".md",".mov"}
DATA = Path(os.environ.get("DATA_DIR", str(BASE)))
DATA.mkdir(parents=True, exist_ok=True)
DB_PATH = DATA / "saiko.db"
# Existing deployments must retain the exact DATA_DIR and source DB.
# If explicitly required, do not boot an empty replacement database.
if not DB_REMOTE and os.environ.get("SAIKO_REQUIRE_EXISTING_DB") == "1" and not DB_PATH.is_file():
    raise RuntimeError("Existing saiko.db not found. Check DATA_DIR / persistent disk before deployment.")

UPLOADS = DATA / "uploads"
if not DB_REMOTE: UPLOADS.mkdir(exist_ok=True)
STARTED = time.time()
TZ = timezone(timedelta(hours=5))  # Toshkent

SECTIONS = {k:v for k,v in SECTIONS.items() if k != 'WEB-INTRO'}
TOPICS = [t for ids in SECTIONS.values() for t in ids]
# Active catalog is separate from historical SQLite rows. No retired data is deleted.
ACTIVE_TOPICS_JSON = json.dumps(TOPICS)
IMAGE_EXT = {".png", ".jpg", ".jpeg", ".gif", ".webp"}
VIDEO_EXT = {".mp4", ".webm", ".mov"}
ALLOWED_EXT = ALLOWED_DOCS | IMAGE_EXT | VIDEO_EXT | {".html", ".zip", ".txt", ".pdf"}


def load_secret_key():
    path = DATA / "secret.key"
    if not path.exists():
        path.write_text(secrets.token_hex(32))
    return path.read_text().strip()


# Stable secret must live in Render's environment, not on its disposable disk.
if DB_REMOTE and len(os.environ.get("SECRET_KEY", "")) < 32:
    raise RuntimeError("Turso mode requires a persistent SECRET_KEY of at least 32 characters.")
app = Flask(__name__)
app.config.update(
    SECRET_KEY=os.environ.get("SECRET_KEY") or load_secret_key(),
    # Read-only polling responses must not restore a stale impersonation cookie.
    SESSION_REFRESH_EACH_REQUEST=False,
    SESSION_COOKIE_HTTPONLY=True,
    SESSION_COOKIE_SAMESITE="Lax",
    SESSION_COOKIE_SECURE=os.getenv("VERCEL") == "1" or os.getenv("HTTPS") == "1",
    PERMANENT_SESSION_LIFETIME=timedelta(days=30),
    MAX_CONTENT_LENGTH=(CLOUD_MAX+1024*1024 if DB_REMOTE else 200*1024*1024),
)

# ---------------------------------------------------------------- baza

SCHEMA = """
CREATE TABLE IF NOT EXISTS login_window(subject TEXT NOT NULL, attempted INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS login_by_subject ON login_window(subject, attempted);
CREATE INDEX IF NOT EXISTS login_by_time ON login_window(attempted);
CREATE TABLE IF NOT EXISTS admin_sessions(
    token_hash TEXT PRIMARY KEY, phone TEXT NOT NULL, expires INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS admin_session_expiry ON admin_sessions(expires);
CREATE TABLE IF NOT EXISTS used_keys(digest TEXT PRIMARY KEY);
CREATE TABLE IF NOT EXISTS sessions_test(phone TEXT REFERENCES users(phone) ON UPDATE CASCADE ON DELETE CASCADE,topic TEXT,token TEXT,PRIMARY KEY(phone,topic));

CREATE TABLE IF NOT EXISTS lessons(topic TEXT PRIMARY KEY, data TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS users(
  phone TEXT PRIMARY KEY, role TEXT NOT NULL DEFAULT 'user', password_hash TEXT NOT NULL,
  name TEXT NOT NULL DEFAULT '', blocked INTEGER NOT NULL DEFAULT 0,
  created INTEGER NOT NULL, last_seen INTEGER NOT NULL DEFAULT 0);
CREATE TABLE IF NOT EXISTS invite_codes(
  phone TEXT PRIMARY KEY REFERENCES users(phone) ON UPDATE CASCADE ON DELETE CASCADE,
  code TEXT UNIQUE NOT NULL);
CREATE TABLE IF NOT EXISTS friend_invites(
  guest TEXT PRIMARY KEY REFERENCES users(phone) ON UPDATE CASCADE ON DELETE CASCADE,
  host TEXT REFERENCES users(phone) ON UPDATE CASCADE ON DELETE SET NULL,
  paid INTEGER NOT NULL DEFAULT 0, CHECK(guest<>host));
CREATE INDEX IF NOT EXISTS friend_host ON friend_invites(host,paid);
CREATE TABLE IF NOT EXISTS student_presence(
 phone TEXT PRIMARY KEY REFERENCES users(phone) ON DELETE CASCADE ON UPDATE CASCADE,
 topic TEXT, seen INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS learning_preferences(
  phone TEXT PRIMARY KEY REFERENCES users(phone) ON UPDATE CASCADE ON DELETE CASCADE,
  goal INTEGER NOT NULL DEFAULT 2, last_topic TEXT);
CREATE TABLE IF NOT EXISTS reading_log(
  phone TEXT REFERENCES users(phone) ON UPDATE CASCADE ON DELETE CASCADE,
  day TEXT NOT NULL, topic TEXT NOT NULL, PRIMARY KEY(phone,day,topic));
CREATE TABLE IF NOT EXISTS graduation(
 phone TEXT REFERENCES users(phone) ON UPDATE CASCADE ON DELETE CASCADE, course TEXT NOT NULL,
 status TEXT DEFAULT '', token TEXT, until INTEGER DEFAULT 0, paper TEXT, score INTEGER DEFAULT 0,
 project TEXT DEFAULT '', note TEXT DEFAULT '', recipient TEXT, serial TEXT UNIQUE, issued TEXT,
 PRIMARY KEY(phone,course));
CREATE TABLE IF NOT EXISTS course_awards(
  phone TEXT REFERENCES users(phone) ON UPDATE CASCADE ON DELETE CASCADE,
  section TEXT NOT NULL, serial TEXT UNIQUE NOT NULL, issued TEXT NOT NULL,
  PRIMARY KEY(phone,section));
CREATE TABLE IF NOT EXISTS course_access(phone TEXT REFERENCES users(phone) ON UPDATE CASCADE ON DELETE CASCADE, course TEXT NOT NULL, PRIMARY KEY(phone,course));
CREATE TABLE IF NOT EXISTS topic_state(
  phone TEXT NOT NULL REFERENCES users(phone) ON UPDATE CASCADE ON DELETE CASCADE,
  topic TEXT NOT NULL, passed INTEGER NOT NULL DEFAULT 0, best INTEGER NOT NULL DEFAULT 0,
  attempts INTEGER NOT NULL DEFAULT 0, unlocked INTEGER NOT NULL DEFAULT 0,
  done INTEGER NOT NULL DEFAULT 0, PRIMARY KEY(phone, topic));
CREATE TABLE IF NOT EXISTS submissions(
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  phone TEXT NOT NULL REFERENCES users(phone) ON UPDATE CASCADE ON DELETE CASCADE,
  topic TEXT NOT NULL, filename TEXT NOT NULL, stored TEXT NOT NULL, note TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'pending', score INTEGER, comment TEXT NOT NULL DEFAULT '',
  created INTEGER NOT NULL, reviewed INTEGER, seen INTEGER NOT NULL DEFAULT 0);
CREATE TABLE IF NOT EXISTS points(
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  phone TEXT NOT NULL REFERENCES users(phone) ON UPDATE CASCADE ON DELETE CASCADE,
  delta INTEGER NOT NULL, reason TEXT NOT NULL, created INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS events(
  id INTEGER PRIMARY KEY AUTOINCREMENT, phone TEXT, kind TEXT NOT NULL,
  text TEXT NOT NULL, created INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS days(
  phone TEXT NOT NULL REFERENCES users(phone) ON UPDATE CASCADE ON DELETE CASCADE,
  day TEXT NOT NULL, PRIMARY KEY(phone, day));
CREATE TABLE IF NOT EXISTS errors(
  id INTEGER PRIMARY KEY AUTOINCREMENT, source TEXT NOT NULL, message TEXT NOT NULL,
  detail TEXT NOT NULL DEFAULT '', url TEXT NOT NULL DEFAULT '', phone TEXT,
  agent TEXT NOT NULL DEFAULT '', created INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS ix_events ON events(created);
CREATE INDEX IF NOT EXISTS ix_sub ON submissions(status, created);
"""


def now():
    return int(time.time())


def today():
    return datetime.now(TZ).date().isoformat()


def connect():
    return open_database(DB_PATH, DB_REMOTE, TURSO_URL, TURSO_TOKEN)

FILES = FileStore(connect, UPLOADS, DB_REMOTE)

def init_db():
    # Local mode retains the consistent pre-migration snapshot.
    # Remote mode uses Turso's authoritative storage, not any instance-local copy.
    if not DB_REMOTE:
        from backup_data import backup_database
        if DB_PATH.is_file() and DB_PATH.stat().st_size:
            dest=DATA / "backups" / "before-v10.db"
            if not dest.exists():
                backup_database(DB_PATH,dest)
    with closing(connect()) as con:
        if DB_REMOTE and os.environ.get("SAIKO_REQUIRE_EXISTING_DB") == "1":
            exists=con.execute("SELECT 1 FROM sqlite_master WHERE type='table' AND name='users'").fetchone()
            if not exists or not con.execute("SELECT 1 FROM users WHERE phone=? AND role='admin'",(OWNER,)).fetchone():
                raise RuntimeError("Existing Turso database/owner not found. Check URL; refusing to initialize a replacement.")
        if not DB_REMOTE:
            con.execute("PRAGMA journal_mode=WAL")
        import campus,control
        schema=SCHEMA+account_safety.SCHEMA+market.SCHEMA+daily.SCHEMA+milestones.SCHEMA+billing.SCHEMA+benefits.SCHEMA+student_rooms.SCHEMA+medal_lab.SCHEMA+showcase.SCHEMA+services.SCHEMA+campus.SCHEMA+control.SCHEMA+(FILE_SCHEMA if DB_REMOTE else "")
        # Avoid replaying dozens of remote DDL statements on every serverless cold start.
        # Re-apply if either the application schema or actual database schema changes.
        import hashlib
        def schema_stamp():
            objects=[tuple(r) for r in con.execute("SELECT name,sql FROM sqlite_master WHERE type IN ('table','index') ORDER BY name")]
            digest=hashlib.sha256(('migration-2'+schema+repr(objects)).encode()).hexdigest()
            return digest,any(n=='service_config' for n,_ in objects)
        ready=False
        if DB_REMOTE:
            digest,available=schema_stamp()
            ready=available and con.execute("SELECT 1 FROM service_config WHERE k='schema_stamp' AND v=?",(digest,)).fetchone()
        if not ready:
            con.executescript(schema)
            if "is_test" not in {r[1] for r in con.execute("PRAGMA table_info(transfers)")}:
                con.execute("ALTER TABLE transfers ADD COLUMN is_test INTEGER NOT NULL DEFAULT 0")
            con.execute("CREATE INDEX IF NOT EXISTS sub_phone ON submissions(phone,topic,status)")
            con.execute("CREATE INDEX IF NOT EXISTS point_phone ON points(phone)")
            for field in ("audio","video"):
                con.execute(f"CREATE INDEX IF NOT EXISTS lesson_{field} ON lessons(json_extract(data,'$.{field}'))")
            cols = {r[1] for r in con.execute("PRAGMA table_info(users)")}
            for field in ("photo","mentor","birth_date"):
                if field not in cols:con.execute(f"ALTER TABLE users ADD COLUMN {field} TEXT DEFAULT ''")
            if "test_skipped" not in {r[1] for r in con.execute("PRAGMA table_info(topic_state)")}:
                con.execute("ALTER TABLE topic_state ADD COLUMN test_skipped INTEGER NOT NULL DEFAULT 0")
            if "started" not in {r[1] for r in con.execute("PRAGMA table_info(sessions_test)")}:
                con.execute("ALTER TABLE sessions_test ADD COLUMN started INTEGER DEFAULT 0")
            if "runs" not in {r[1] for r in con.execute("PRAGMA table_info(topic_state)")}:
                con.execute("ALTER TABLE topic_state ADD COLUMN runs INTEGER DEFAULT 0")
                con.execute("UPDATE topic_state SET runs=attempts")
            if "coins" not in {r[1] for r in con.execute("PRAGMA table_info(submissions)")}:
                con.execute("ALTER TABLE submissions ADD COLUMN coins INTEGER")
                con.execute("UPDATE submissions SET coins=score WHERE status='approved'")
            for col in ("access_start","access_end"):
                if col not in cols: con.execute(f"ALTER TABLE users ADD COLUMN {col} INTEGER")
            con.commit()
            if DB_REMOTE:
                con.execute("INSERT OR REPLACE INTO service_config(k,v) VALUES('schema_stamp',?)",(schema_stamp()[0],))
                con.commit()
        # Only seed missing lesson IDs. Small batches avoid hundreds of remote round trips.
        # Every batch commits independently; startup can resume without overwriting anything.
        quiz={r[0]:bool(r[1]) for r in con.execute("SELECT topic,json_array_length(data,'$.questions') FROM lessons")}
        seed=json.loads((BASE/"lesson_seed.json").read_text(encoding="utf-8"))
        seed.update(extension.lessons)
        missing=[(key,json.dumps(value,ensure_ascii=False)) for key,value in seed.items() if key not in quiz]
        batch=[];size=0
        def flush():
            if batch:
                con.execute("INSERT OR IGNORE INTO lessons(topic,data) VALUES "+",".join("(?,?)" for _ in batch),
                            tuple(v for pair in batch for v in pair))
                con.commit();batch.clear()
        for item in missing:
            n=len(item[1].encode("utf-8"))
            if batch and (len(batch)>=25 or size+n>300000):
                flush();size=0
            batch.append(item);size+=n
        flush()
        lesson_videos.install(con, set(TOPICS))
        # Legacy files are only imported in local mode; never upload implicit local personal data.
        if not DB_REMOTE and not con.execute("SELECT 1 FROM users LIMIT 1").fetchone():
            users_file=BASE/"users.json"
            if users_file.exists():
                for phone,u in json.loads(users_file.read_text(encoding="utf-8")).items():
                    con.execute("INSERT INTO users(phone,role,password_hash,created) VALUES(?,?,?,?)",
                                (phone,u["role"],u["password_hash"],now()))
                prog_file=BASE/"progress.json"
                if prog_file.exists():
                    for phone,progress in json.loads(prog_file.read_text(encoding="utf-8")).items():
                        if not con.execute("SELECT 1 FROM users WHERE phone=?",(phone,)).fetchone():continue
                        for day in progress.get("days",[]):
                            con.execute("INSERT OR IGNORE INTO days VALUES(?,?)",(phone,day))
                        for topic in progress.get("done",[]):
                            con.execute("INSERT OR IGNORE INTO topic_state(phone,topic,passed,done) VALUES(?,?,1,1)",(phone,topic))
        con.commit()
        if missing:
            quiz={r[0]:bool(r[1]) for r in con.execute("SELECT topic,json_array_length(data,'$.questions') FROM lessons")}
        owner=con.execute("SELECT role FROM users WHERE phone=?",(OWNER,)).fetchone()
        if owner and owner["role"]!="admin":
            raise RuntimeError("Owner phone already belongs to a student")
    print("SAIKO database ready:", DB_BACKEND, "new lessons:", len(missing), flush=True)
    return quiz, bool(owner)


# Preserve any existing administrator password, including databases older than V9.
def bootstrap_admin():
    name = os.environ.get("ADMIN_NAME","Saidbek Kamolov").strip()[:60] or "Admin"
    with closing(connect()) as con, con:
        con.execute("BEGIN IMMEDIATE")
        existing = con.execute("SELECT role FROM users WHERE phone=?", (OWNER,)).fetchone()
        if existing:
            if existing["role"] != "admin":
                raise RuntimeError("Owner phone already belongs to a student")
            return
        password = os.environ.get("ADMIN_PASSWORD")
        if password and not 8 <= len(password) <= 128:
            raise RuntimeError("ADMIN_PASSWORD must contain 8–128 characters.")
        # Without a setup password, keep a secure random hash. Owner recovery can set one.
        if not password and DB_REMOTE:
            raise RuntimeError("New Turso database: configure ADMIN_PASSWORD (8–128 characters) before deploy.")
        if not password:
            password = secrets.token_urlsafe(32)
            print("New database: configure ADMIN_PASSWORD before first startup, or use owner recovery.", file=sys.stderr)
        con.execute("INSERT INTO users(phone,role,password_hash,name,created) VALUES(?,'admin',?,?,?)",
                    (OWNER, generate_password_hash(password), name, now()))


QUIZ, owner_exists = init_db()
if not owner_exists:
    bootstrap_admin()

def db():
    if "db" not in g:
        g.db = connect()
    return g.db


@app.teardown_appcontext
def close_db(_):
    con = g.pop("db", None)
    if con:
        con.close()


# Short GET reads reuse HTTPS connections. Never switch connections after
# opening the request database or while writing. No results cross requests.
def _fast_rows(sql, args):
    if (not has_request_context() or _read_pool is None or "db" in g or request.method != "GET"
        or "/image/" in request.path or "/file/" in request.path
        or request.path.endswith(("/portrait","/avatar","/frame","/cover","/backup"))
        or not sql.lstrip().upper().startswith("SELECT ")
        or not all(type(x) in (str,int) for x in args)):
        return None
    result = _read_pool.submit(_pooled_read, sql, args).result()
    return result

def rows(sql, *args):
    result = _fast_rows(sql,args)
    if result is not None:
        return result
    return [dict(r) for r in db().execute(sql, args).fetchall()]


def row(sql, *args):
    result = _fast_rows(sql,args)
    if result is not None:
        return result[0] if result else None
    r = db().execute(sql, args).fetchone()
    return dict(r) if r else None


def run(sql, *args):
    cur = db().execute(sql, args)
    db().commit()
    return cur


def log_event(kind, phone, text):
    run("INSERT INTO events(phone,kind,text,created) VALUES(?,?,?,?)", phone, kind, text, now())


def log_error(source, message, detail="", url="", phone=None, agent=""):
    try:
        run("INSERT INTO errors(source,message,detail,url,phone,agent,created) VALUES(?,?,?,?,?,?,?)",
            source, message[:500], detail[:4000], url[:300], phone, agent[:200], now())
    except Exception:
        pass


# ---------------------------------------------------------------- xavfsizlik

DUMMY_HASH = generate_password_hash(secrets.token_hex(16))
MAX_TRIES_LOGIN = 5
BLOCK_SECONDS = 15 * 60
ADMIN_SESSION_SECONDS = 12 * 60 * 60
report_times = []

def security_id(scope, value):
    secret = app.secret_key
    if isinstance(secret, str):
        secret = secret.encode()
    return hmac.digest(secret, (scope + ":" + value).encode(), "sha256").hex()


def reserve_login(phone):
    # Reserve the account atomically across workers. Count only actual failures
    # against the network so concurrent classroom logins do not consume its quota.
    cutoff = now() - BLOCK_SECONDS
    address = security_id("ip", request.remote_addr or "unknown")
    account = security_id("account", phone)
    con = db()
    con.execute("DELETE FROM login_window WHERE attempted <= ?", (cutoff,))
    cur = con.execute("""INSERT INTO login_window(subject,attempted)
        SELECT ?,? WHERE NOT EXISTS (
            SELECT subject FROM login_window
            WHERE subject IN (?,?) AND attempted>?
            GROUP BY subject HAVING count(*)>=?
        )""", (account,now(),account,address,cutoff,MAX_TRIES_LOGIN))
    con.commit()
    return (account,address) if cur.rowcount == 1 else None


def revoke_admin_session():
    if session.get("device"):
        run("DELETE FROM login_devices WHERE id=?",security_id("device",session["device"]))
    token = session.get("admin_token")
    if token:
        run("DELETE FROM admin_sessions WHERE token_hash=?", security_id("session", token))


def start_admin_session(phone):
    token = secrets.token_urlsafe(32)
    db().execute("DELETE FROM admin_sessions WHERE expires<=?", (now(),))
    run("INSERT INTO admin_sessions(token_hash,phone,expires) VALUES(?,?,?)",
        security_id("session", token), phone, now()+ADMIN_SESSION_SECONDS)
    session["admin_token"] = token


@app.url_value_preprocessor
def student_phone(endpoint, values):
    # Accept digits across rewrites and retain old links, including a double-encoded +.
    if values and "phone" in values and request.path.startswith("/api/admin/student/"):
        match = re.fullmatch(r"(?:[+ ]|%2[Bb])?([0-9]{8,15})", values["phone"])
        if match:
            values["phone"] = "+" + match[1]


@app.before_request
def check_csrf():
    g.started_at=time.monotonic()
    if request.endpoint != "click_callback" and request.method not in {"GET","HEAD","OPTIONS"}:
        if request.headers.get("Sec-Fetch-Site") == "cross-site":
            abort(403)
        if request.headers.get("X-Requested-With") != "saiko":
            abort(400)


@app.after_request
def security_headers(resp):
    if resp.status_code==200 and request.args.get("entry")=="1" and hasattr(g,"started_at"):
        resp.headers["X-Saiko-Duration"]=str(round((time.monotonic()-g.started_at)*1000))
    resp.headers["X-Content-Type-Options"] = "nosniff"
    resp.headers["X-Frame-Options"] = "DENY"
    resp.headers["Referrer-Policy"] = "no-referrer"
    if request.path.startswith("/api/") and (resp.is_json or resp.status_code >= 400):
        resp.headers["Cache-Control"] = "private, no-store"
    else:
        resp.headers.setdefault("Cache-Control", "no-store")
    if request.path.startswith("/api/") and resp.is_json:
        resp.headers.setdefault("Content-Security-Policy", "default-src 'none'; frame-ancestors 'none'; base-uri 'none'")
    elif resp.mimetype == "text/html":
        resp.headers.setdefault("Content-Security-Policy", "frame-ancestors 'none'; base-uri 'self'; object-src 'none'")
    return resp


MESSAGES = {400: "So'rov noto'g'ri.", 401: "Avval kiring.", 403: "Ruxsat yo'q.",
            404: "Topilmadi.", 413: "Fayl juda katta (200 MB gacha)."}


@app.errorhandler(Exception)
def on_error(e):
    if isinstance(e, HTTPException):
        return jsonify(error="Turso rejimida yuklanadigan fayl 20 MB gacha; katta video uchun YouTube havolasidan foydalaning." if e.code==413 and DB_REMOTE else MESSAGES.get(e.code, e.description)), e.code
    # Roll back pending writes before logging; otherwise log_error could commit them.
    con=g.pop("db",None)
    if con:
        try:con.rollback()
        except Exception:pass
        con.close()
    if isinstance(e,RemoteDatabaseError):
        print("Turso operation failed:",str(e),file=sys.stderr,flush=True)
        return jsonify(error="Doimiy bazaga ulanishda xatolik. Amal bajarilganini tekshirib, qayta urinib ko‘ring."),503
    log_error("backend", f"{type(e).__name__}: {e}", traceback.format_exc(), request.path,
              session.get("phone"), request.headers.get("User-Agent", ""))
    return jsonify(error="Serverda xatolik. Admin xabardor qilindi."), 500


def public_user(u):
    return {"phone": u["phone"], "role": u["role"], "name": u["name"],
            "owner": u["phone"]==OWNER and u["role"]=="admin", "testClip":session.get("admin")==OWNER and u["phone"] in ("qa-reel-f72af2a-1","qa-reel-f72af2a-2"), "impersonating": bool(session.get("admin"))}


def expired(u):
    return billing.expired(u,now())

def local_input(ts):
    return datetime.fromtimestamp(ts, TZ).strftime("%Y-%m-%dT%H:%M") if ts is not None else ""

def stamp(u):
    import hashlib
    return hashlib.sha256(u["password_hash"].encode()).hexdigest()

# The login screen warms the remote connection while the form is being filled.
# Each worker owns its connection. Never retain credentials or account results.
from concurrent.futures import ThreadPoolExecutor
from threading import local
_entry_pool = ThreadPoolExecutor(max_workers=2, thread_name_prefix="entry") if DB_REMOTE else None
_entry_local = local()


_read_pool = ThreadPoolExecutor(max_workers=6, thread_name_prefix="view") if DB_REMOTE else None

def _pooled_read(sql, args):
    if time.monotonic() < getattr(_entry_local,"fallback_until",0):
        return None
    try:
        return _entry_http(sql,args,False,many=True)
    except Exception:
        _entry_local.fallback_until=time.monotonic()+30
        return None


def _entry_http(sql, args, write, many=False):
    # One HTTPS exchange per statement. Only the configured Turso host is
    # used; never follow redirects with a database credential.
    import requests
    from urllib.parse import urlsplit
    host=urlsplit(TURSO_URL).hostname
    if not host or not host.endswith(".turso.io"):
        raise RemoteDatabaseError("Invalid database hostname")
    client=getattr(_entry_local,"client",None)
    if client is None:
        client=requests.Session()
        client.trust_env=False
        _entry_local.client=client
    params=[{"type":"integer" if isinstance(x,int) else "text","value":str(x)} for x in args]
    statements=[]
    if write:
        statements.append({"type":"execute","stmt":{"sql":"PRAGMA foreign_keys=ON"}})
    statements.extend([{"type":"execute","stmt":{"sql":sql,"args":params}},{"type":"close"}])
    res=client.post("https://"+host+"/v2/pipeline",json={"requests":statements},
                    headers={"Authorization":"Bearer "+TURSO_TOKEN},
                    allow_redirects=False,timeout=(2,4))
    if res.status_code!=200:
        raise RemoteDatabaseError("Database response unavailable")
    results=res.json()["results"]
    if len(results)!=len(statements) or any(r["type"]!="ok" for r in results):
        raise RemoteDatabaseError("Database request failed")
    result=results[-2]["response"]["result"]
    if write:
        if result["affected_row_count"]!=1:
            raise RemoteDatabaseError("Login event not recorded")
        return None
    if not result["rows"]:
        return [] if many else None
    def decode(cell):
        kind=cell["type"]
        if kind=="null":return None
        if kind=="integer":return int(cell["value"])
        if kind=="float":return float(cell["value"])
        if kind=="text":return cell["value"]
        raise RemoteDatabaseError("Unexpected database field type")
    def unpack(values):
        return {col["name"]:decode(value) for col,value in zip(result["cols"],values)}
    if many:
        return [unpack(values) for values in result["rows"]]
    return unpack(result["rows"][0])


def _entry_io(sql, args, write):
    if time.monotonic()>=getattr(_entry_local,"fallback_until",0):
        try:
            return _entry_http(sql,args,write)
        except Exception:
            _entry_local.fallback_until=time.monotonic()+120
            # Never replay an ambiguous write.
            if write:
                raise RemoteDatabaseError("Login audit failed") from None
    with closing(connect()) as con:
        cursor=con.execute(sql,args)
        if write:
            con.commit()
            return None
        r=cursor.fetchone()
        return dict(r) if r is not None else None


def entry_query(sql, *args, write=False):
    if _entry_pool is None:
        return run(sql, *args) if write else row(sql, *args)
    return _entry_pool.submit(_entry_io, sql, args, write).result()


# Fetch just the signed-in user's first screen. The full state endpoint
# continues to handle attendance, presence, notifications and rankings.
ENTRY_ACCOUNT = """WITH account AS (""" + billing.ACCOUNT + """)
SELECT a.*,
 CASE WHEN a.role='admin' THEN (SELECT count(*) FROM users WHERE role='user') END student_count,
 CASE WHEN a.role='admin' THEN (SELECT count(*) FROM days WHERE day=?) END active_count,
 CASE WHEN a.role='user' THEN (SELECT json_group_object(topic,json_object(
    'unlocked',unlocked,'done',done,'passed',passed,'test_skipped',test_skipped,
    'best',best,'attempts',attempts)) FROM topic_state WHERE phone=a.phone) END progress,
 (SELECT json_group_array(topic) FROM submissions WHERE phone=a.phone AND status='pending') pending_topics,
 (SELECT last_topic FROM learning_preferences WHERE phone=a.phone) resume_topic,
 (SELECT coalesce(sum(delta),0) FROM points WHERE phone=a.phone) total_xp,
 (SELECT json_group_array(day) FROM days WHERE phone=a.phone) attendance,
 (SELECT count(*) FROM alerts WHERE phone=a.phone AND seen=0) unread_count,
 (SELECT count(*) FROM room_people WHERE phone=a.phone AND state='invited') invites_count,
 (SELECT coalesce(max(expires),0) FROM passes WHERE phone=a.phone) premium_until,
 (SELECT state FROM transfers WHERE payer=a.phone ORDER BY id DESC LIMIT 1) payment_status
 FROM account a"""


def entry_account(phone):
    return entry_query(ENTRY_ACCOUNT, phone, today())


def first_screen(user):
    account=public_user(user)
    if user['role']=='admin':
        account['quickStats']=dict(students=user['student_count'],active=user['active_count'])
        return account
    ends=billing.deadlines(user)
    state=dict(deadlines=ends,access_start=user['access_start'],access_end=user['access_end'],
               courses=[],topics={},partial=True,expired=expired(user))
    account['initialState']=state
    if state['expired']:
        return account
    courses=[c for c,end in ends.items() if c in COURSE_SECTIONS and (end is None or end>now())]
    topics=topic_statuses(user['phone'],courses,json.loads(user['progress']),
                          set(json.loads(user['pending_topics'])))
    xp=user['total_xp']
    days=set(json.loads(user['attendance']))
    if not session.get('admin'):
        days.add(today())
    state.update(courses=courses,topics={k:v for k,v in topics.items() if v['status']!='locked'},
        resume_topic=user['resume_topic'],xp=xp,level=xp//LEVEL_XP+1,level_xp=LEVEL_XP,
        streak=streak_of(user['phone'],days),unread=user['unread_count'],room_invites=user['invites_count'],
        premium_end=user['premium_until'],latest_payment=user['payment_status'],
        profile=dict(name=user['name'],photo=user['photo'],mentor=user['mentor'] or 'Saidbek · Saiko'))
    return account


def validate_session(lookup=None):
    if not session.get("phone"):abort(401)
    phone=session.get("admin") or session.get("phone")
    actor=lookup(phone) if lookup else row(billing.ACCOUNT,phone)
    if not actor or actor['role']=='archived' or actor["blocked"] or session.get("stamp")!=stamp(actor) or (session.get("admin") and actor["role"]!="admin"):
        session.clear()
        abort(401)
    if actor["role"] == "admin":
        token = session.get("admin_token")
        if not token or not row("SELECT 1 AS active FROM admin_sessions WHERE token_hash=? AND phone=? AND expires>?",
                                security_id("session", token), phone, now()):
            session.clear()
            abort(401)
    if not session.get("device") or not row("SELECT 1 AS active FROM login_devices WHERE id=? AND phone=? AND expires>?",
        security_id("device",session["device"]),phone,now()):
        session.clear()
        abort(401)
    return actor

def current():
    actor=validate_session()
    u = actor if not session.get("admin") else row(billing.ACCOUNT, session.get("phone"))
    if not u or u["role"]=="archived" or (u["blocked"] and not session.get("admin")):
        session.clear()
        abort(401)
    if expired(u) and request.endpoint not in ("state", "me", "logout", "unimpersonate", "payments", "transfer_quote", "submit_transfer"):
        abort(403)
    run("UPDATE users SET last_seen=? WHERE phone=?", now(), u["phone"]) if not session.get("admin") and now()-u["last_seen"]>=60 else None
    return u


def require_admin(*, quick=False):
    a = validate_session(entry_account) if quick else validate_session()
    if not a or a["role"] != "admin" or a["blocked"] or session.get("admin"):
        abort(403)
    return a


def label(u):
    if u.get("name"):
        return u["name"]
    p = u["phone"]
    return p[:4] + " ** *** " + p[-4:-2] + " " + p[-2:] if len(p) > 8 else p


# ---------------------------------------------------------------- kirish

@app.get("/api/me")
def me():
    if request.args.get("entry")=="1" and session.get("admin"):
        validate_session(entry_account)
        student=entry_account(session["phone"])
        if not student or student["role"]!="user":
            abort(401)
        return jsonify(first_screen(student))
    if request.args.get("entry")=="1" and not session.get("admin"):
        if not session.get("phone"):
            # No credentials are supplied to the warm-up.
            if _entry_pool is not None:
                entry_query("SELECT 1 AS ready")
            abort(401)
        return jsonify(first_screen(validate_session(entry_account)))
    user = current()
    account = public_user(user)
    if request.args.get("dashboard") == "1" and (user["role"] == "user" or session.get("admin")):
        account["initialState"] = student_state(user)
    return jsonify(account)


@app.post("/api/login")
def login():
    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        abort(400)
    code = re.sub(r"\D", "", str(data.get("code", "")))[:4]
    number = re.sub(r"\D", "", str(data.get("number", "")))[:15]
    password = str(data.get("password", ""))[:128]
    phone = make_phone(code,number) or ""
    keys = reserve_login(phone)
    if keys is None:
        return jsonify(error="Juda ko'p urinish. 15 daqiqadan keyin qayta urinib ko'ring."), 429, {"Retry-After": str(BLOCK_SECONDS)}

    quick = request.args.get("entry")=="1"
    user = entry_account(phone) if quick else row("SELECT * FROM users WHERE phone=?", phone)
    ok = check_password_hash(user["password_hash"] if user else DUMMY_HASH, password) and user
    if ok:
        if user["blocked"] or user["role"]=='archived':
            return jsonify(error="Hisobingiz bloklangan. Admin bilan bog'laning."), 403
        if user["role"]=="admin" and not verify_factor(phone,str(data.get("otp","")).strip()):
            run("INSERT INTO login_window VALUES(?,?)",keys[1],now())
            return jsonify(error="Autentifikator kodi kerak. Yangi kodni kiriting."),403
        run("DELETE FROM login_window WHERE subject IN (?,?)", *keys)
        revoke_admin_session()
        session.clear()
        if user["role"] == "admin":
            start_admin_session(phone)
        device=secrets.token_urlsafe(32)
        db().execute("DELETE FROM login_devices WHERE expires<=?",(now(),))
        run("INSERT INTO login_devices VALUES(?,?,?,?,?)",security_id("device",device),phone,
            request.user_agent.string[:240],now(),now()+(ADMIN_SESSION_SECONDS if user["role"]=="admin" else account_safety.WINDOW))
        session["device"]=device
        session.permanent = True
        session["stamp"]=stamp(user)
        session["phone"] = phone
        if quick:
            try:
                result=first_screen(user)
                entry_query("INSERT INTO events(phone,kind,text,created) VALUES(?,?,?,?)",
                            phone,"login","tizimga kirdi",now(),write=True)
                return jsonify(result)
            except Exception:
                session.clear()
                raise
        log_event("login", phone, "tizimga kirdi")
        return jsonify(public_user(user))
    run("INSERT INTO login_window(subject,attempted) VALUES(?,?)", keys[1], now())
    return jsonify(error="Telefon raqam yoki parol noto'g'ri."), 401


@app.post("/api/logout")
def logout():
    revoke_admin_session()
    if session.get('phone') and not session.get('admin'):
        run("DELETE FROM student_presence WHERE phone=?",session['phone'])
    session.clear()
    return jsonify(ok=True)


# ---------------------------------------------------------------- o'quvchi

COURSE_SECTIONS = {'web': ('WEB-HTML', 'WEB-CSS', 'WEB-JS', 'WEB-BS', 'WEB-REACT', 'WEB-GIT', 'WEB-HOST', 'WEB-PORT'), 'python': ('PY-BASIC', 'PY-LOGIC', 'PY-DATA', 'PY-FUNC', 'PY-OOP', 'PY-FILE', 'PY-API', 'PY-DB', 'PY-BACKEND', 'PY-PROJECT'), 'design': ('GD-BASIC', 'GD-COLOR', 'GD-COMP', 'GD-TYPE', 'GD-PS', 'GD-AI', 'GD-FIGMA', 'GD-UIUX', 'GD-BRAND', 'GD-PORT'), 'literacy': ('CL-BASIC', 'CL-WIN', 'CL-FILE', 'CL-KEY', 'CL-WORD', 'CL-EXCEL', 'CL-PPT', 'CL-NET', 'CL-MAIL', 'CL-SEC', 'CL-AI')}

COURSE_SECTIONS["backend"] = ("WEB-BACKEND",)
COURSE_SECTIONS.update({k: tuple(v) for k,v in V10["courses"].items()})

for group in extension.groups:
    course_key = group["course"]
    COURSE_SECTIONS[course_key] = (*COURSE_SECTIONS.get(course_key, ()), group["id"])

def assigned_courses(phone):
    return [c for c,end in billing.deadlines(row(billing.ACCOUNT,phone) or {}).items()
            if c in COURSE_SECTIONS and (end is None or end>now())]

def topic_statuses(phone, courses=None, st=None, pending=None):
    compact = courses is not None
    allowed = {sec for c in (courses if compact else assigned_courses(phone)) for sec in COURSE_SECTIONS.get(c, ())}
    if st is None:
        st = {r["topic"]: r for r in rows("SELECT * FROM topic_state WHERE phone=?", phone)}
    if pending is None:
        pending = {r["topic"] for r in rows("SELECT topic FROM submissions WHERE phone=? AND status='pending'", phone)}
    out = {}

    for sec, ids in SECTIONS.items():
        if compact and sec not in allowed: continue
        for i, t in enumerate(ids):
            r = st.get(t)
            if sec not in allowed or (r and r["unlocked"] == -1):
                s = "locked"
            elif r and r["done"]:
                s = "done"
            elif t in pending:
                s = "submitted"
            elif r and (r["passed"] or r["test_skipped"]):
                s = "passed"
            elif (r and r["unlocked"]) or i == 0 or (st.get(ids[i - 1]) or {}).get("done"):
                s = "open"
            else:
                s = "locked"
            out[t] = {"status": s, "best": r["best"] if r else 0,
                      "tries_left": max(0, MAX_TRIES - (r["attempts"] if r else 0)),
                      "has_test": QUIZ.get(t,False), "test_skipped": bool(r and r["test_skipped"]), "is_final": t in EXAMS}
    return out


def xp_of(phone):
    return row("SELECT COALESCE(SUM(delta),0) x FROM points WHERE phone=?", phone)["x"]


def streak_of(phone, days=None):
    if days is None: days = {r["day"] for r in rows("SELECT day FROM days WHERE phone=?", phone)}
    d = datetime.now(TZ).date()
    if d.isoformat() not in days:
        d -= timedelta(days=1)
    n = 0
    while d.isoformat() in days:
        n += 1
        d -= timedelta(days=1)
    return n


def standings(phone,period='all'):
    d=datetime.now(TZ).replace(hour=0,minute=0,second=0,microsecond=0)
    starts = [int(t.timestamp()) for t in (d,d-timedelta(days=d.weekday()),d.replace(day=1))]
    # Aggregate all four periods in one read. Original order breaks ties.
    board=rows(f"""SELECT u.phone,u.name,u.photo,u.mentor,{market.BADGE},
        p.nickname,coalesce(x.total,0) xp,coalesce(x.daily,0) day,
        coalesce(x.weekly,0) week,coalesce(x.monthly,0) month,
        CASE WHEN u.phone=? THEN (SELECT COUNT(*) FROM topic_state WHERE phone=u.phone AND done=1 AND topic IN (SELECT value FROM json_each(?))) END done,
        CASE WHEN u.phone=? THEN (SELECT COUNT(*) FROM submissions WHERE phone=u.phone AND status='approved' AND topic IN (SELECT value FROM json_each(?))) END works,
        coalesce(x.tests,0) tests
        FROM users u LEFT JOIN portfolios p ON p.phone=u.phone AND p.visible=1
        LEFT JOIN (SELECT phone,sum(delta) total,
             sum(CASE WHEN created>=? THEN delta ELSE 0 END) daily,
             sum(CASE WHEN created>=? THEN delta ELSE 0 END) weekly,
             sum(CASE WHEN created>=? THEN delta ELSE 0 END) monthly,
             count(CASE WHEN reason LIKE 'Test: %' THEN 1 END) tests
             FROM points WHERE created>=0 GROUP BY phone) x ON x.phone=u.phone
        WHERE u.role='user' AND u.blocked=0 ORDER BY u.created,u.phone""",
        phone,ACTIVE_TOPICS_JSON,phone,ACTIVE_TOPICS_JSON,*starts)
    qa=phone.startswith('qa-reel-f72af2a-')
    board=[b for b in board if b['phone'].startswith('qa-reel-f72af2a-')==qa]
    for order,b in enumerate(board):
        b['tie']=order
        if period in ('day','week','month'):
            b['xp']=b[period]
    board.sort(key=lambda b:-b['xp'])
    for i,b in enumerate(board):
        market.dress(b)
        b['handle']=b['badge'].get('handle')
        b['has_avatar']=bool(b['badge'].get('image'))
        b['member_key']=student_rooms.token(b['phone'])
        b['alias']=student_rooms.alias(b)
        b.pop('nickname',None)
        b["name"]=b["alias"]
        b["me"]=b.pop("phone")==phone
        if not b["me"]:
            for private in ('tests','works','done','mentor','photo'):b.pop(private,None)
        b["rank"]=i+1
        if b["me"]:b["mentor"]=b["mentor"] or "Saidbek · Saiko"
    return board

@app.get("/api/standings")
def stats():
    actor=current()
    return jsonify(board=standings(actor["phone"],request.args.get("period")))

@app.post("/api/admin/student/<phone>/profile")
def set_profile(phone):
    require_admin()
    u=student_or_404(phone)
    photo=u["photo"]
    mentor=request.form.get("mentor",u["mentor"]).strip()[:60]
    f=request.files.get("photo")
    if f:
        from PIL import Image, ImageOps
        from io import BytesIO
        data=f.stream.read(5*1024*1024+1)
        if len(data)>5*1024*1024:return jsonify(error="Rasm 5 MB dan kichik bo‘lsin"),400
        try:
            with Image.open(BytesIO(data),formats=("PNG","JPEG","WEBP")) as im:
                if im.width*im.height>16000000:abort(400)
                pic=ImageOps.fit(ImageOps.exif_transpose(im).convert("RGB"),(256,256))
        except (ValueError,OSError,Image.DecompressionBombError):abort(400)
        photo=uuid.uuid4().hex+".webp"
        buffer=BytesIO();pic.save(buffer,format="WEBP",quality=85);buffer.seek(0)
        FILES.put(photo,buffer)
    elif request.form.get("remove")=="1":photo=""
    run("UPDATE users SET mentor=?,photo=? WHERE phone=?",mentor,photo,phone)
    if u["photo"] and u["photo"]!=photo: FILES.remove(u["photo"])
    return jsonify(ok=True)

@app.get("/api/avatar/<name>")
def avatar(name):
    current()
    if not re.fullmatch("[0-9a-f]{32}[.]webp",name) or not row("SELECT 1 FROM users WHERE photo=?",name):abort(404)
    res=FILES.send(name)
    res.headers["Cache-Control"]="private, max-age=300"
    return res

def learning_summary(phone, pref=None):
    end=datetime.now(TZ).date()
    dates=[(end-timedelta(days=n)).isoformat() for n in range(6,-1,-1)]
    start=int(datetime.fromisoformat(dates[0]).replace(tzinfo=TZ).timestamp())
    # One mark per topic, day and activity. Repeated submissions do not inflate the chart.
    activity=rows("""SELECT day,kind,topic FROM (
        SELECT day,'read' kind,topic FROM reading_log WHERE phone=? AND day>=?
        UNION SELECT date(created+18000,'unixepoch'),'test',substr(reason,7)
          FROM points WHERE phone=? AND created>=? AND reason LIKE 'Test: %' AND delta>0
        UNION SELECT date(created+18000,'unixepoch'),'work',topic
          FROM submissions WHERE phone=? AND created>=?
        ) WHERE topic IN (SELECT value FROM json_each(?))""",
        phone,dates[0],phone,start,phone,start,ACTIVE_TOPICS_JSON)
    week={day:dict(day=day,read=0,test=0,work=0) for day in dates}
    for r in activity:
        if r['day'] in week: week[r['day']][r['kind']]+=1
    if pref is None:
        pref=row("SELECT goal,last_topic FROM learning_preferences WHERE phone=?",phone) or dict(goal=2,last_topic=None)
    return dict(**pref,week=list(week.values()),
        read=[r["topic"] for r in activity if r["day"]==dates[-1] and r["kind"]=="read"])


@app.post("/api/learning")
def learning():
    u=current()
    if u["role"]!="user" or session.get("admin"): abort(403)
    phone=u["phone"]
    d=body()
    if "goal" in d:
        goal=d["goal"]
        if type(goal)!=int or goal not in range(1,6): abort(400)
        run("""INSERT INTO learning_preferences(phone,goal) VALUES(?,?)
            ON CONFLICT(phone) DO UPDATE SET goal=excluded.goal""",phone,goal)
        return jsonify(goal=goal)
    topic=d.get("topic")
    if topic not in TOPICS or topic_statuses(phone)[topic]["status"]=="locked": abort(403)
    if d.get("read") is True:
        day=today()
        if topic not in TASKS and not QUIZ.get(topic):
            db().execute("INSERT INTO topic_state(phone,topic,done) VALUES(?,?,1) ON CONFLICT(phone,topic) DO UPDATE SET done=1",(phone,topic))
        db().execute("INSERT OR IGNORE INTO reading_log(phone,day,topic) VALUES(?,?,?)",(phone,day,topic))
        reason='Dars: '+topic
        gained=run("INSERT INTO points(phone,delta,reason,created) SELECT ?,1,?,? WHERE NOT EXISTS(SELECT 1 FROM points WHERE phone=? AND reason=?)",phone,reason,now(),phone,reason).rowcount
        if gained:notify(phone,topic+' · Dars o‘qildi. +1 Coin','read-'+topic)
        return jsonify(day=day)
    run("""INSERT INTO learning_preferences(phone,last_topic) VALUES(?,?)
        ON CONFLICT(phone) DO UPDATE SET last_topic=excluded.last_topic""",phone,topic)
    return jsonify(last_topic=topic)


# Graduation is independent of historical module certificates and topic unlocks.
from final_bank import BANK, questions as bank_questions
from urllib.parse import urlsplit
PROGRAMS={"web":"Web Development","python":"Python Programming","design":"Graphic Design",
          "literacy":"Computer Literacy","backend":"Backend Development","blender":"Blender 3D",
          "cyber":"Cybersecurity","kali":"Kali Linux"}
PROGRAMS.update(extension.programs)

def program_ids(course):
    return [t for section in COURSE_SECTIONS[course] for t in SECTIONS[section]]

def graduation(phone,course):
    return row("SELECT * FROM graduation WHERE phone=? AND course=?",phone,course) or {}

def diploma_progress(phone,course,states,record):
    ids=program_ids(course)
    left=[t for t in ids if states.get(t,{}).get("status")!="done"]
    finals=[t for t in ids if t in EXAMS]
    score=record.get("score",0)
    if finals and not any(states.get(t,{}).get("test_skipped") for t in finals):
        score=min((states.get(t,{}).get("best",0) if not states.get(t,{}).get("test_skipped") else 0) for t in finals)
    return dict(left=len(left),tasks=sum(t in TASKS for t in left),score=score,external=bool(finals and score>=32),
                project=record.get("project",""),status=record.get("status",""),serial=record.get("serial"),
                note=record.get("note",""),until=record.get("until",0))

def graduation_user(data):
    u=current()
    if session.get("admin") or u["role"]!="user":abort(403)
    course=data.get('course')
    if not isinstance(course,str) or course not in PROGRAMS:abort(400)
    if course not in assigned_courses(u["phone"]):abort(403)
    return u,course

def paper(course):
    rng=secrets.SystemRandom()
    finals=[t for t in program_ids(course) if t in EXAMS]
    if finals:
        pool=json.loads(row("SELECT data FROM lessons WHERE topic=?",finals[0])["data"])["questions"]
    elif course in extension.programs:
        pool=extension.final_questions(course)
    elif course in BANK:
        pool=bank_questions(course)
    else:
        pool=[]
        # Load only questions, never send answer keys to clients.
        subset=[]
        for section in COURSE_SECTIONS[course]:
            candidates=[t for t in SECTIONS[section] if QUIZ.get(t)]
            subset.extend(rng.sample(candidates,min(10,len(candidates))))
        for r in rows("SELECT json_extract(data,'$.questions') items FROM lessons WHERE topic IN (SELECT value FROM json_each(?))",json.dumps(subset)):
            pool.extend(json.loads(r["items"] or '[]'))
    pool=list({q['q']:q for q in pool if len(q.get('o',[]))==4 and q.get('answer') in range(4)}.values())
    if len(pool)<40:return None
    result=[]
    for q in rng.sample(pool,40):
        order=rng.sample(range(4),4)
        result.append(dict(q=q['q'],o=[q['o'][i] for i in order],answer=order.index(q['answer'])))
    return result

@app.post("/api/graduation")
def graduate():
    d=body()
    u,c=graduation_user(d)
    p=u["phone"]
    action=d.get("action")
    if action not in ("start","finish","submit"):abort(400)
    db().execute("BEGIN IMMEDIATE")
    rec=graduation(p,c)
    prog=diploma_progress(p,c,topic_statuses(p,[c]),rec)
    if prog["left"]:return jsonify(error="Barcha mavzularni yakunlang."),409
    if rec.get("status") in ("issued","revoked","pending"):abort(409)
    if action=="submit":
        if prog["score"]<32:abort(409)
        link=d.get("project","")
        if not isinstance(link,str) or not re.fullmatch(r"https://[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/[^\s]{1,460}",link):
            return jsonify(error="Loyihaning to‘liq HTTPS havolasini kiriting."),400
        run("""INSERT INTO graduation(phone,course,project,status) VALUES(?,?,?,'pending')
            ON CONFLICT(phone,course) DO UPDATE SET project=excluded.project,status='pending',note=''""",p,c,link)
        return jsonify(ok=True)
    if prog["external"] or prog["score"]>=32:abort(409)
    if action=="start":
        if rec.get("until",0)>now() and rec.get("paper"):
            qs=json.loads(rec['paper'])
            token,until=rec['token'],rec['until']
        else:
            qs=paper(c)
            if not qs:return jsonify(error="Yakuniy savollar yetarli emas. Ustozga yozing."),409
            token,until=secrets.token_hex(16),now()+1800
            run("""INSERT INTO graduation(phone,course,token,until,paper) VALUES(?,?,?,?,?)
                ON CONFLICT(phone,course) DO UPDATE SET token=excluded.token,until=excluded.until,paper=excluded.paper""",
                p,c,token,until,json.dumps(qs))
        return jsonify(token=token,seconds=max(0,until-now()),questions=[dict(q=q["q"],o=q["o"]) for q in qs])
    if not rec.get('token') or rec["token"]!=d.get("token") or rec["until"]<=now():
        return jsonify(error="Urinish yakunlangan yoki vaqt tugagan."),409
    answers=d.get("answers")
    if not isinstance(answers,list) or len(answers)!=40 or any(type(i)!=int or i not in range(4) for i in answers):abort(400)
    score=sum(a==q["answer"] for a,q in zip(answers,json.loads(rec["paper"])))
    run("UPDATE graduation SET score=?,paper=NULL,token=NULL,until=0 WHERE phone=? AND course=?",score,p,c)
    return jsonify(score=score)

@app.get("/api/admin/graduation")
def award_list():
    require_admin()
    return jsonify(items=rows("""SELECT g.course,g.project,g.status,g.serial,g.score,g.phone,u.name FROM graduation g
        JOIN users u ON u.phone=g.phone WHERE g.status IN ('pending','issued','revoked') ORDER BY (g.status='pending') DESC,g.rowid DESC"""))

@app.post("/api/admin/graduation")
def award_decision():
    actor=require_admin()
    d=body()
    p,c,action=d.get("phone"),d.get("course"),d.get("action")
    if not isinstance(p,str) or not isinstance(c,str) or c not in PROGRAMS:abort(400)
    db().execute("BEGIN IMMEDIATE")
    rec=graduation(p,c)
    if not rec or not rec['project']:abort(409)
    if action=='revoke' and rec['status']=='issued' and rec['serial']==d.get('serial'):
        db().execute("UPDATE graduation SET status='revoked' WHERE phone=? AND course=?",(p,c))
    elif rec['status']=='pending' and rec['project']==d.get('project'):
        if action=='approve':
            if c not in assigned_courses(p):abort(409)
            prog=diploma_progress(p,c,topic_statuses(p,[c]),rec)
            if prog['left'] or prog['score']<32:abort(409)
            name=student_or_404(p)['name'].strip()
            if len(name.split())<2 or any(x.isdigit() for x in name):
                return jsonify(error="Avval ism va familiyani to‘liq yozing."),409
            db().execute("""UPDATE graduation SET status='issued',recipient=?,serial=?,issued=?,score=?
                         WHERE phone=? AND course=?""",(name,'SE-'+secrets.token_hex(10).upper(),today(),prog['score'],p,c))
        elif action=='reject' and str(d.get('note','')).strip():
            db().execute("UPDATE graduation SET status='returned',note=? WHERE phone=? AND course=?",(str(d['note'])[:500],p,c))
        else:abort(400)
    else:abort(409)
    log_event("admin",p,f"{c} sertifikat {action} · {actor['name']}")
    notify(p,PROGRAMS[c]+' · '+{'approve':'Sertifikatingiz tayyor','reject':'Loyihaga izoh berildi','revoke':'Sertifikat bekor qilindi'}[action])
    return jsonify(ok=True)

def award_data(rec):
    return dict(serial=rec['serial'],title=PROGRAMS[rec['course']],date=datetime.fromisoformat(rec['issued']).strftime('%d.%m.%Y'))

@app.post("/api/certificate")
def certificate():
    u,c=graduation_user(body())
    rec=graduation(u["phone"],c)
    if rec.get('status')!='issued':return jsonify(error="Tasdiqlangan sertifikat mavjud emas."),409
    return jsonify(**award_data(rec),name=rec['recipient'])

@app.get("/api/verify/<serial>")
def verify_award(serial):
    if not re.fullmatch("SE-[A-F0-9]{20}",serial):abort(404)
    rec=row("SELECT serial,course,recipient,issued,status FROM graduation WHERE serial=?",serial)
    if not rec:
        part=row("SELECT * FROM section_awards WHERE serial=?",serial)
        if part:return jsonify(milestones.record(part,PROGRAMS,public=True))
    if not rec or rec['status'] not in ('issued','revoked'):abort(404)
    parts=rec['recipient'].split()
    return jsonify(**award_data(rec),status=rec['status'],name=parts[0]+" "+parts[1][0]+".")


@app.get("/api/state")
def state():
    return jsonify(student_state(current()))


def student_state(u):
    phone = u["phone"]
    ends=billing.deadlines(u)
    if expired(u):return dict(expired=True,courses=[],topics={},deadlines=ends,access_start=u['access_start'],access_end=u['access_end'])
    payment=row("""SELECT COALESCE((SELECT expires FROM passes WHERE phone=?),0) premium_end,
        (SELECT state FROM transfers WHERE payer=? ORDER BY id DESC LIMIT 1) latest_payment,
        (SELECT coalesce(sum(delta),0) FROM points WHERE phone=?) xp,
        (SELECT json_group_array(topic) FROM submissions WHERE phone=? AND status='pending') pending,
        (SELECT json_group_array(day) FROM days WHERE phone=?) days,
        (SELECT json_object('goal',goal,'last_topic',last_topic) FROM learning_preferences WHERE phone=?) pref
        """, *([phone]*6))
    premium_end=payment['premium_end']
    days=set(json.loads(payment["days"]))
    day=today()
    if not session.get("admin") and day not in days:
        run("INSERT OR IGNORE INTO days VALUES(?,?)", phone, day)
        days.add(day)
    xp = payment["xp"]
    board = standings(phone)
    rank = next((i + 1 for i, b in enumerate(board) if b["me"]), None)
    subs = rows("""SELECT id,topic,status,score,coins,comment,created,seen FROM submissions
                   WHERE phone=? AND topic IN (SELECT value FROM json_each(?)) ORDER BY id DESC LIMIT 50""", phone, ACTIVE_TOPICS_JSON)
    courses=[c for c,end in ends.items() if c in COURSE_SECTIONS and (end is None or end>now())]
    states=topic_statuses(phone,courses,pending=set(json.loads(payment["pending"])))
    if not session.get('admin') and request.args.get('live')=='1':
        topic=request.args.get('topic')
        if topic not in states or states[topic]['status']=='locked':topic=None
        run("""INSERT INTO student_presence(phone,topic,seen) VALUES(?,?,?)
            ON CONFLICT(phone) DO UPDATE SET topic=excluded.topic,seen=excluded.seen""",phone,topic,now())
    records={r["course"]:r for r in rows("SELECT course,status,score,project,note,serial,until FROM graduation WHERE phone=?",phone)}
    streak=streak_of(phone,days)
    if not session.get("admin"):
        for code,end in {**(ends or {'account':u['access_end']}),'premium':premium_end}.items():
            if end and 0<end-now()<=259200:
                label_text=PROGRAMS.get(code,'Premium' if code=='premium' else 'Kirish')
                notify(phone,label_text+' muddati 3 kun ichida tugaydi.',f"expiry-{code}-{end}")
        if streak in (3,7,15,30,100):notify(phone,f'{streak} kunlik yutuq ochildi!',f'streak-{today()}')
    counts=row("""SELECT
        (SELECT count(*) FROM room_people WHERE phone=? AND state='invited') room_invites,
        (SELECT count(*) FROM alerts WHERE phone=? AND seen=0) unread""", phone, phone)
    return dict(
        **counts,
        graduation={c:diploma_progress(phone,c,states,records.get(c,{})) for c in courses},
        learning=learning_summary(phone,json.loads(payment["pref"]) if payment["pref"] else dict(goal=2,last_topic=None)),
        deadlines=ends,latest_payment=payment["latest_payment"],premium_end=premium_end,access_end=u["access_end"], courses=courses, topics={t:v for t,v in states.items() if v["status"]!="locked"}, xp=xp, level=xp // LEVEL_XP + 1, level_xp=LEVEL_XP,
        streak=streak, rank=rank, subs=subs,
        news=[s for s in subs if s["status"] != "pending" and not s["seen"]],
        board=board,profile={"name":u["name"],"photo":u["photo"],"mentor":u["mentor"] or "Saidbek · Saiko"},
    )


@app.post("/api/test/start")
def start_test():
    phone=current()["phone"]
    t=body().get("topic")
    db().execute("BEGIN IMMEDIATE")
    info=topic_statuses(phone).get(t)
    if not info or info["status"]!="open" or not info["has_test"] or not info["tries_left"]:
        return jsonify(error="Test yopiq yoki jon qolmadi."),409
    token=secrets.token_hex(24)
    db().execute("INSERT INTO topic_state(phone,topic,attempts,runs) VALUES(?,?,1,1) ON CONFLICT(phone,topic) DO UPDATE SET attempts=attempts+1,runs=runs+1",(phone,t))
    started=now()
    run("INSERT OR REPLACE INTO sessions_test(phone,topic,token,started) VALUES(?,?,?,?)",phone,t,token,started)
    return jsonify(token=token,lives=info["tries_left"],expires_at=started+EXAMS.get(t,600))

@app.post("/api/test/leave")
def leave_test():
    d=body()
    run("DELETE FROM sessions_test WHERE phone=? AND topic=? AND token=?",current()["phone"],d.get("topic"),d.get("token"))
    return jsonify(ok=True)

@app.post("/api/test")
def take_test():
    u = current()
    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        abort(400)
    topic, given = data.get("topic"), data.get("answers")
    if topic not in TOPICS:
        abort(400)
    if not lesson_answers(topic):
        return jsonify(error="Bu mavzuga test hali qo'shilmagan."), 400
    right = lesson_answers(topic)
    if not isinstance(given, list) or len(given) != len(right):
        abort(400)
    db().execute("BEGIN IMMEDIATE")
    attempt = row("SELECT started FROM sessions_test WHERE phone=? AND topic=? AND token=?",u["phone"],topic,data.get("token"))
    if topic_statuses(u["phone"])[topic]["status"]!="open" or not attempt:
        return jsonify(error="Test yakunlangan yoki boshqa oynada ochilgan."),409
    if attempt["started"] and now()>=attempt["started"]+EXAMS.get(topic,600):
        run("DELETE FROM sessions_test WHERE phone=? AND topic=?",u["phone"],topic)
        return jsonify(error="Test vaqti tugadi. Jon sarflandi. Qayta boshlang."),409
    db().execute("DELETE FROM sessions_test WHERE phone=? AND topic=? AND token=?", (u["phone"],topic,data.get("token")))
    wrong = [i for i, (a, b) in enumerate(zip(given, right)) if a != b]
    if wrong:
        db().execute("INSERT OR REPLACE INTO mistakes VALUES(?,?,?)",(u["phone"],topic,json.dumps([i+1 for i in wrong])))
    else:
        db().execute("DELETE FROM mistakes WHERE phone=? AND topic=?",(u["phone"],topic))
    score = len(right) - len(wrong)
    passed = score * 100 >= len(right) * 80
    was = row("SELECT passed,runs FROM topic_state WHERE phone=? AND topic=?", u["phone"], topic)
    db().execute("UPDATE topic_state SET best=max(best,?), passed=?,attempts=max(0,attempts-?) WHERE phone=? AND topic=?",(score,int(passed),int(passed),u["phone"],topic))
    xp_gain = 0
    if passed and not (was and was["passed"]) and not row("SELECT 1 FROM points WHERE phone=? AND reason=?",u["phone"],f"Test: {topic}"):
        xp_gain = max(1,10-len(wrong)-2*(was["runs"]-1))
        run("INSERT INTO points(phone,delta,reason,created) VALUES(?,?,?,?)",
            u["phone"], xp_gain, f"Test: {topic}", now())
    db().commit()
    if passed and topic not in TASKS:
        run("UPDATE topic_state SET done=1 WHERE phone=? AND topic=?", u["phone"], topic)
    log_event("test", u["phone"], f"{topic} testi: {score}/{len(right)} " + ("✓ o'tdi" if passed else "✗ o'tmadi"))
    if xp_gain:notify(u['phone'],f'{topic} · +{xp_gain} Coin')
    return jsonify(score=score, total=len(right), passed=passed, wrong=wrong, xp=xp_gain,
                   tries_left=topic_statuses(u["phone"])[topic]["tries_left"])


@app.post("/api/submit")
def submit_work():
    u = current()
    topic = request.form.get("topic", "")
    f = request.files.get("file")
    if topic not in TOPICS or topic not in TASKS or not f or not f.filename:
        abort(400)
    info = topic_statuses(u["phone"])[topic]
    if info["status"] not in ("open", "passed") or (info["has_test"] and info["status"] != "passed"):
        return jsonify(error="Hozir bu mavzuga ish yuborib bo'lmaydi."), 403
    ext = Path(f.filename).suffix.lower()
    if ext not in ALLOWED_EXT:
        return jsonify(error="Bu fayl turi qabul qilinmaydi."), 400
    stored = uuid.uuid4().hex + ext
    FILES.put(stored,f.stream)
    db().execute("BEGIN IMMEDIATE")
    if topic_statuses(u["phone"])[topic]["status"]!=info["status"]:
        db().rollback()
        FILES.remove(stored)
        abort(409)
    run("INSERT INTO submissions(phone,topic,filename,stored,note,created) VALUES(?,?,?,?,?,?)",
        u["phone"], topic, Path(f.filename).name[:120], stored, request.form.get("note", "")[:500], now())
    log_event("submit", u["phone"], f"{topic} bo'yicha amaliy ish yubordi")
    return jsonify(ok=True)


@app.post("/api/seen")
def seen():
    u = current()
    ids = [int(i) for i in (request.get_json(silent=True) or {}).get("ids", []) if str(i).isdigit()]
    for i in ids:
        run("UPDATE submissions SET seen=1 WHERE id=? AND phone=?", i, u["phone"])
    return jsonify(ok=True)


@app.get("/api/file/<int:sid>")
def get_file(sid):
    s = row("SELECT * FROM submissions WHERE id=?", sid)
    if not s:
        abort(404)
    current()
    owner = session.get("phone") == s["phone"]
    if not owner:
        require_admin()
    ext = Path(s["stored"]).suffix.lower()
    inline = ext in IMAGE_EXT | {".mp4", ".webm"}
    resp = FILES.send(s["stored"], as_attachment=not inline,
                               download_name=s["filename"], conditional=True)
    resp.headers["Content-Security-Policy"] = "sandbox; default-src 'none'; img-src 'self'; media-src 'self'"
    return resp


@app.post("/api/report-error")
def report_error():
    t = time.time()
    report_times[:] = [x for x in report_times if t - x < 60]
    if len(report_times) >= 30:
        return jsonify(ok=False)
    report_times.append(t)
    d = request.get_json(silent=True) or {}
    log_error("frontend", str(d.get("message", "?")), str(d.get("stack", "")), str(d.get("url", "")),
              session.get("phone"), request.headers.get("User-Agent", ""))
    return jsonify(ok=True)


# ---------------------------------------------------------------- admin

def make_phone(code, number):
    code = re.sub(r"\D", "", str(code))[:4]
    digits = re.sub(r"\D", "", str(number))
    if digits.startswith(code) and len(digits) >= len(code) + 9:
        digits = digits[len(code):]
    full = code + digits
    ok = len(full) == 12 if code == "998" else 8 <= len(full) <= 15
    return f"+{full}" if ok else None


def body():
    d = request.get_json(silent=True)
    if not isinstance(d, dict):
        abort(400)
    return d


# Keep opaque reports available, without counting them as identified application errors.
DIAGNOSTIC = """CASE
 WHEN source='frontend' AND agent LIKE '%HiBrowser/%'
 AND message IN ('Uncaught ReferenceError: WebViewJavascriptBridge is not defined','WebViewJavascriptBridge is not defined')
 AND detail LIKE '%<anonymous>:1:%' AND detail NOT LIKE '%/assets/%' THEN 'HiBrowser'
 WHEN source='frontend' AND message='Script error.' AND trim(detail, char(10)||char(13)||' ')=':0:0'
 THEN 'Manbasi noma’lum' END"""


@app.get("/api/admin/overview")
def overview():
    actor=require_admin()
    if now()-actor["last_seen"]>=60:
        run("UPDATE users SET last_seen=? WHERE phone=?",now(),actor["phone"])
    since = now() - 7 * 86400
    days = [(datetime.now(TZ).date()-timedelta(days=i)).isoformat() for i in range(6,-1,-1)]
    active = {r["day"]:r["c"] for r in rows("SELECT day, COUNT(*) c FROM days WHERE day>=? GROUP BY day",days[0])}
    works = {r["day"]:r["c"] for r in rows("""SELECT date(created+18000,'unixepoch') day, COUNT(*) c
            FROM submissions WHERE created>=strftime('%s',?)-18000
            AND topic IN (SELECT value FROM json_each(?)) GROUP BY day""",days[0],ACTIVE_TOPICS_JSON)}
    series = [dict(day=d[5:],active=active.get(d,0),works=works.get(d,0)) for d in days]
    feed = rows("""SELECT e.kind,e.text,e.created,e.phone,u.name FROM events e
                   LEFT JOIN users u ON u.phone=e.phone ORDER BY e.id DESC LIMIT 25""")
    for f in feed:
        f["who"] = label({"name": f.pop("name") or "", "phone": f["phone"] or ""})
    t=now()
    midnight=datetime.fromtimestamp(t,TZ).replace(hour=0,minute=0,second=0,microsecond=0)
    income=None
    if actor['phone']==OWNER:
        income=row("""SELECT
            coalesce(sum(CASE WHEN reviewed>=? THEN amount ELSE 0 END),0) today,
            coalesce(sum(CASE WHEN reviewed>=? THEN amount ELSE 0 END),0) week,
            coalesce(sum(CASE WHEN reviewed>=? THEN amount ELSE 0 END),0) month
            FROM transfers WHERE state='approved' AND is_test=0 AND reviewed BETWEEN ? AND ?""",
            int(midnight.timestamp()),int((midnight-timedelta(days=midnight.weekday())).timestamp()),
            int(midnight.replace(day=1).timestamp()),int((midnight-timedelta(days=max(midnight.weekday(),midnight.day-1))).timestamp()),t)
    stats=row(f"""SELECT
        (SELECT count(*) FROM mentoring WHERE teacher=0 AND id IN
            (SELECT max(id) FROM mentoring WHERE student IS NOT NULL GROUP BY student)) unanswered,
        (SELECT count(*) FROM users WHERE role='user') students,
        (SELECT count(*) FROM submissions WHERE status='pending' AND topic IN (SELECT value FROM json_each(?))) pending,
        (SELECT count(*) FROM errors WHERE created>? AND ({DIAGNOSTIC}) IS NULL) errors_24h,
        (SELECT count(*) FROM events WHERE kind='test' AND created>?) tests""",
        ACTIVE_TOPICS_JSON, t-86400, since)
    return jsonify(
        server_time=t,income=income,**stats,
        receipts=row("SELECT count(*) n, max(id) latest FROM transfers WHERE state='pending'") if actor['phone']==OWNER else None,
        active_today=series[-1]["active"],
        series=series, feed=feed,
        board=[{"name": label(b), "xp": b["xp"], "phone": b["phone"], "badge": market.badge(b)} for b in rows(f"""
            SELECT u.phone,u.name,{market.BADGE},COALESCE((SELECT sum(delta) FROM points WHERE phone=u.phone AND created>=0),0) xp
            FROM users u WHERE role='user' AND blocked=0 ORDER BY xp DESC,u.created,u.phone LIMIT 5""")],
    )


@app.get("/api/admin/students")
def students():
    require_admin()
    out = rows(f"""SELECT u.phone,u.name,u.photo,u.mentor,{market.BADGE},u.blocked,u.created,u.last_seen,u.access_start,u.access_end,
                  p.seen live_seen,p.topic live_topic,json_extract(l.data,'$.title') live_title,
                  (SELECT json_group_object(c.course,coalesce(t.expires,u.access_end)) FROM course_access c
                   LEFT JOIN course_terms t USING(phone,course) WHERE c.phone=u.phone) deadlines,
                  (SELECT MAX(created) FROM submissions WHERE phone=u.phone AND topic IN (SELECT value FROM json_each(?))) latest_work,
                  COALESCE((SELECT SUM(delta) FROM points WHERE phone=u.phone),0) xp,
                  (SELECT COUNT(*) FROM topic_state WHERE phone=u.phone AND done=1 AND topic IN (SELECT value FROM json_each(?))) done,
                  (SELECT COUNT(*) FROM submissions WHERE phone=u.phone AND status='pending' AND topic IN (SELECT value FROM json_each(?))) pending,
                  (SELECT COUNT(*) FROM submissions WHERE phone=u.phone AND status!='pending' AND topic IN (SELECT value FROM json_each(?))) reviewed
                  FROM users u LEFT JOIN student_presence p ON p.phone=u.phone
                  LEFT JOIN lessons l ON l.topic=p.topic WHERE u.role='user' ORDER BY u.created DESC""", ACTIVE_TOPICS_JSON, ACTIVE_TOPICS_JSON, ACTIVE_TOPICS_JSON, ACTIVE_TOPICS_JSON)
    for item in out:
        market.dress(item)
        item["deadlines"]=billing.deadlines(item)
    return jsonify(students=out, total_topics=len(TOPICS))


def new_password():
    return secrets.token_urlsafe(6)


def birth_date(value):
    if value == "":
        return ""
    if isinstance(value,str) and re.fullmatch(r"[0-9]{4}-[0-9]{2}-[0-9]{2}",value):
        try:
            day = datetime.strptime(value,"%Y-%m-%d").date()
            if day <= datetime.now(TZ).date():
                return value
        except ValueError:
            pass
    abort(400, description="Tug‘ilgan sanani tekshiring.")


@app.post("/api/admin/students")
def add_student():
    require_admin()
    d = body()
    name = str(d.get("name", "")).strip()[:60]
    phone = make_phone(d.get("code", "998"), d.get("number", ""))
    if not name:
        return jsonify(error="Ismni kiriting."), 400
    if phone==OWNER or (d.get("role")=="admin" and require_admin()["phone"]!=OWNER): abort(403)
    if not phone:
        return jsonify(error="Telefon raqam noto'g'ri."), 400
    if row("SELECT 1 FROM users WHERE phone=?", phone):
        return jsonify(error="Bu raqam avval qo'shilgan."), 409
    pw = str(body().get("password", ""))
    if not 8 <= len(pw) <= 128:
        return jsonify(error="Parol 8–128 belgi bo‘lsin."), 400
    start=end=None
    if d.get("days") and d.get("role")!="admin":
        if not re.fullmatch("[0-9]{1,4}",str(d["days"])) or not 1<=int(d["days"])<=3650: abort(400)
        start=now()
        end=start+86400*int(d["days"])
    run("INSERT INTO users(phone,role,password_hash,name,created,access_start,access_end,mentor,birth_date) VALUES(?,?,?,?,?,?,?,?,?)",
        phone, "admin" if d.get("role") == "admin" else "user", generate_password_hash(pw), name, now(),start,end,require_admin()["name"],
        "" if d.get("role")=="admin" else birth_date(d.get("birth_date","")))
    log_event("admin", phone, f"{name} qo'shildi")
    return jsonify(phone=phone, name=name, password=pw)


def student_or_404(phone):
    s = row("SELECT * FROM users WHERE phone=? AND role='user'", phone)
    if not s:
        abort(404)
    return s


@app.get("/api/admin/student/<phone>")
@app.get("/api/admin/student-detail")
def student_detail(phone=None):
    require_admin()
    phone = phone if phone is not None else request.args.get("phone", "")
    # A proxy may decode the leading plus sign in a query parameter as a space.
    if re.fullmatch(r" ?[0-9]{8,15}",phone): phone="+"+phone.strip()
    s = row(f"""SELECT phone,name,blocked,photo,mentor,birth_date,created,last_seen,access_start,access_end,{market.BADGE},
          (SELECT coalesce(sum(delta),0) FROM points WHERE phone=u.phone) balance,
          (SELECT json_group_array(day) FROM days WHERE phone=u.phone) dates,
          (SELECT json_group_array(course) FROM course_access WHERE phone=u.phone) courses
          FROM users u WHERE phone=? AND role='user'""",phone)
    if not s:abort(404)
    courses=[c for c in json.loads(s['courses']) if c in COURSE_SECTIONS]
    st = {r["topic"]: r for r in rows("SELECT * FROM topic_state WHERE phone=?", phone)}
    topics = {t: {**v, "attempts": st.get(t, {}).get("attempts", 0), "unlocked": st.get(t, {}).get("unlocked", 0)}
              for t, v in topic_statuses(phone, courses, st).items()}
    return jsonify(
        student={"badge":market.badge(s), **{k: s[k] for k in ("phone", "name", "blocked", "photo","mentor","birth_date","created", "last_seen")}, "access_start":local_input(s["access_start"]), "access_end":local_input(s["access_end"])},
        paid_terms=rows("SELECT course,expires FROM course_terms WHERE phone=?",phone),
        courses=courses, xp=s["balance"], streak=streak_of(phone,set(json.loads(s["dates"]))), topics=topics, max_tries=MAX_TRIES,
        points=rows("SELECT delta,reason,created FROM points WHERE phone=? ORDER BY id DESC LIMIT 15", phone),
        subs=rows("SELECT id,topic,filename,status,score,created FROM submissions WHERE phone=? AND topic IN (SELECT value FROM json_each(?)) ORDER BY id DESC LIMIT 15", phone, ACTIVE_TOPICS_JSON),
    )


@app.post("/api/admin/student/<phone>/access")
def student_access(phone):
    require_admin()
    student_or_404(phone)
    d=body()
    try:
        start,end=[int(datetime.strptime(d[k], "%Y-%m-%dT%H:%M").replace(tzinfo=TZ).timestamp()) if d.get(k) else None for k in ("start","end")]
        if start is not None and end is not None and end <= start: raise ValueError()
    except (ValueError, TypeError): return jsonify(error="Muddat noto‘g‘ri"),400
    run("UPDATE users SET access_start=?,access_end=? WHERE phone=?",start,end,phone)
    return jsonify(ok=True)

@app.post("/api/admin/student/<phone>/update")
def student_update(phone):
    require_admin()
    student_or_404(phone)
    d = body()
    name = str(d.get("name", "")).strip()[:60]
    new = make_phone(d.get("code", "998"), d.get("number", "")) if d.get("number") else phone
    if new == OWNER: abort(403)
    if not name or not new:
        return jsonify(error="Ism yoki raqam noto'g'ri."), 400
    if new != phone and row("SELECT 1 FROM users WHERE phone=?", new):
        return jsonify(error="Bu raqam boshqa o'quvchida bor."), 409
    dob = birth_date(d["birth_date"]) if "birth_date" in d else None
    run("UPDATE users SET name=?, phone=?, birth_date=coalesce(?,birth_date) WHERE phone=?", name, new, dob, phone)
    return jsonify(phone=new)


@app.post("/api/admin/student/<phone>/password")
def student_password(phone):
    require_admin()
    student_or_404(phone)
    pw = str(body().get("password", ""))
    if not 8 <= len(pw) <= 128:
        return jsonify(error="Parol 8–128 belgi bo‘lsin."), 400
    run("UPDATE users SET password_hash=? WHERE phone=?", generate_password_hash(pw), phone)
    return jsonify(password=pw)


@app.post("/api/admin/student/<phone>/block")
def student_block(phone):
    require_admin()
    student_or_404(phone)
    run("UPDATE users SET blocked=? WHERE phone=?", int(bool(body().get("blocked"))), phone)
    return jsonify(ok=True)


@app.post("/api/admin/student/<phone>/delete")
def student_delete(phone):
    require_admin()
    student=student_or_404(phone)
    con=db()
    con.execute("INSERT INTO student_archive SELECT phone,?,blocked FROM users WHERE phone=? AND role='user'",(now(),phone))
    if not con.execute("UPDATE users SET role='archived',blocked=1 WHERE phone=? AND role='user'",(phone,)).rowcount:abort(404)
    con.execute("DELETE FROM login_devices WHERE phone=?",(phone,))
    con.commit()
    return jsonify(ok=True)


@app.post("/api/admin/student/<phone>/course")
def student_course(phone):
    require_admin()
    student_or_404(phone)
    d = body()
    course = d.get('course')
    if course not in COURSE_SECTIONS or not isinstance(d.get('enabled'), bool): abort(400)
    if d['enabled']:
        run('INSERT OR IGNORE INTO course_access VALUES(?,?)', phone, course)
        notify(phone,'Kurs biriktirildi · '+PROGRAMS.get(course,course))
    else:
        run('DELETE FROM course_access WHERE phone=? AND course=?', phone, course)
    return jsonify(ok=True)

@app.post("/api/admin/student/<phone>/topic")
def student_topic(phone):
    require_admin()
    student_or_404(phone)
    d = body()
    topic, action = d.get("topic"), d.get("action")
    if topic not in TOPICS:
        abort(400)
    if not any(topic in SECTIONS[sec] for c in assigned_courses(phone) for sec in COURSE_SECTIONS.get(c, ())): abort(403)
    if action in ("skip_test","unskip_test"):
        # Waiver is separate from a real passed test; no fake score / Coin.
        con=db()
        con.execute("BEGIN IMMEDIATE")
        info=topic_statuses(phone)[topic]
        if action=="skip_test":
            if info["status"]!="open" or not info["has_test"]:
                return jsonify(error="Faqat ochiq, testli, hali topshirilmagan mavzu o‘tkaziladi."),409
            active=con.execute("DELETE FROM sessions_test WHERE phone=? AND topic=?",(phone,topic)).rowcount
            con.execute("INSERT OR IGNORE INTO topic_state(phone,topic) VALUES(?,?)",(phone,topic))
            con.execute("UPDATE topic_state SET test_skipped=1,unlocked=1,done=?,attempts=max(0,attempts-?) WHERE phone=? AND topic=?",
                (int(topic not in TASKS),int(bool(active)),phone,topic))
            event=f"{topic}: admin testni o‘tkazib yubordi (ball berilmadi)"
        else:
            if not info["test_skipped"] or info["status"] in ("submitted","done") or row("SELECT 1 FROM submissions WHERE phone=? AND topic=?",phone,topic):
                return jsonify(error="Amaliyot topshirilmagan, o‘tkazilgan testni qaytarish mumkin."),409
            con.execute("UPDATE topic_state SET test_skipped=0 WHERE phone=? AND topic=?",(phone,topic))
            event=f"{topic}: test qayta majburiy qilindi"
        con.execute("INSERT INTO events(phone,kind,text,created) VALUES(?,?,?,?)",(phone,"admin",event,now()))
        con.commit()
        return jsonify(ok=True)
    if action in ("wipe","reset","lock","done"):
        run("DELETE FROM sessions_test WHERE phone=? AND topic=?",phone,topic)
    if action == 'wipe':
        con = db()
        files=[r["stored"] for r in rows("SELECT stored FROM submissions WHERE phone=? AND topic=?",phone,topic)]
        with con:
            con.execute('DELETE FROM submissions WHERE phone=? AND topic=?', (phone, topic))
            con.execute('DELETE FROM points WHERE phone=? AND reason IN (?,?)', (phone, f'Test: {topic}', f'Amaliy ish: {topic}'))
            con.execute('INSERT INTO topic_state(phone,topic,unlocked) VALUES(?,?,1) ON CONFLICT(phone,topic) DO UPDATE SET unlocked=1,done=0,passed=0,best=0,attempts=0,runs=0,test_skipped=0', (phone,topic))
        for name in files:FILES.remove(name)
        return jsonify(ok=True)
    run("INSERT OR IGNORE INTO topic_state(phone,topic) VALUES(?,?)", phone, topic)
    sql = {"life":"UPDATE topic_state SET attempts=max(0,attempts-1) WHERE phone=? AND topic=?", "unlock": "UPDATE topic_state SET unlocked=1 WHERE phone=? AND topic=?",
           "lock": "UPDATE topic_state SET unlocked=-1 WHERE phone=? AND topic=?",
           "done": "UPDATE topic_state SET done=1, passed=1, unlocked=1 WHERE phone=? AND topic=?",
           "reset": "UPDATE topic_state SET attempts=0 WHERE phone=? AND topic=?",
           "wipe": "DELETE FROM topic_state WHERE phone=? AND topic=?"}.get(action)
    if not sql:
        abort(400)
    run(sql, phone, topic)
    if action=='unlock':notify(phone,'Dars ochildi · '+topic)
    return jsonify(ok=True)


@app.post("/api/admin/points")
def add_points():
    require_admin()
    d = body()
    s = student_or_404(str(d.get("phone", "")))
    try:
        delta = int(d.get("delta"))
    except (TypeError, ValueError):
        abort(400)
    reason = str(d.get("reason", "")).strip()[:80] or "Admin ball"
    if delta == 0 or abs(delta) > 1000:
        return jsonify(error="Ball 1 dan 1000 gacha bo'lsin."), 400
    run("INSERT INTO points(phone,delta,reason,created) VALUES(?,?,?,?)", s["phone"], delta, reason, now())
    log_event("points", s["phone"], f"{delta:+d} ball: {reason}")
    notify(s['phone'],f'Coin balansi {delta:+d}')
    return jsonify(xp=xp_of(s["phone"]))


@app.get("/api/admin/submissions")
def submissions():
    require_admin()
    conditions, params = ["s.topic IN (SELECT value FROM json_each(?))"], [ACTIVE_TOPICS_JSON]
    if request.args.get("status") == "pending":
        conditions.append("s.status='pending'")
    if request.args.get("phone"):
        conditions.append("s.phone=?")
        params.append(request.args["phone"])
    only = "WHERE " + " AND ".join(conditions) if conditions else ""
    out = rows(f"""SELECT s.id,s.phone,s.topic,s.filename,s.stored,s.note,s.status,s.score,s.comment,s.created,u.name,u.photo,{market.BADGE}
                   FROM submissions s JOIN users u ON u.phone=s.phone {only}
                   ORDER BY (s.status='pending') DESC, s.id DESC LIMIT 60""", *params)
    for s in out:
        market.dress(s)
        ext = Path(s.pop("stored")).suffix.lower()
        s["kind"] = "image" if ext in IMAGE_EXT else "video" if ext in {".mp4", ".webm"} else "file"
    return jsonify(submissions=out)

@app.get("/api/admin/answers/<topic>")
def solutions(topic):
    require_admin()
    items=[]
    if topic in TASKS:
        task=brief(topic,TASKS[topic])
        items.append({"Hozirgi uy vazifasi":task["requirements"],
                      "Topshirish":task["submission_instructions"],
                      "Baholash": ["Asosiy vazifa bajarilgan — 60 ball", "Natija to‘g‘ri ishlaydi — 30 ball", "Ish tushunarli — 10 ball"]})
    if topic in PROJECTS: items.append(PROJECTS[topic]["admin_only"])
    return jsonify(items=items,previous=TASKS.get(topic,{}).get("admin_only"))

@app.get("/api/admin/team")
def team():
    if require_admin()["phone"]!=OWNER: abort(403)
    return jsonify(items=rows("SELECT phone,name FROM users WHERE role='admin'"))

@app.post("/api/admin/team/remove")
def remove_admin():
    if require_admin()["phone"]!=OWNER: abort(403)
    phone=body().get("phone")
    if phone==OWNER: abort(403)
    if not run("DELETE FROM users WHERE role='admin' AND phone=?",phone).rowcount: abort(404)
    log_event("admin",OWNER,"Admin o‘chirildi "+phone)
    return jsonify(ok=True)

@app.post("/api/owner/reset")
def reset_owner():
    import hashlib
    d=body()
    key=os.getenv("OWNER_RECOVERY_KEY","")
    pw=str(d.get("password",""))
    if len(key)<32 or not secrets.compare_digest(key.encode(),str(d.get("key","")).encode()) or make_phone("998",d.get("number",""))!=OWNER: abort(403)
    if not 12<=len(pw)<=128: return jsonify(error="Yangi parol 12–128 belgi bo‘lsin."),400
    profile=os.getenv("OWNER_PROFILE_HASH")
    if profile:
        answers=[str(d.get(k,"")).strip().casefold() for k in ("name","alias","birth","father","grandfather","song")]
        if answers[0]=="said": answers[0]="saidbek"
        if not check_password_hash(profile,"|".join(answers)): abort(403)
    digest=hashlib.sha256(key.encode()).hexdigest()
    if not db().execute("INSERT OR IGNORE INTO used_keys VALUES(?)",(digest,)).rowcount:
        return jsonify(error="Kalit ishlatilgan. Serverda yangi kalit belgilang."),409
    run("""INSERT INTO users(phone,name,role,password_hash,created) VALUES(?,'Saidbek','admin',?,?)
        ON CONFLICT(phone) DO UPDATE SET role='admin',blocked=0,name='Saidbek',password_hash=excluded.password_hash""",OWNER,generate_password_hash(pw),now())
    run("DELETE FROM login_window WHERE subject=?", security_id("account", OWNER))
    run("DELETE FROM admin_sessions WHERE phone=?", OWNER)
    session.clear()
    return jsonify(ok=True)


@app.post("/api/admin/submissions/<int:sid>/review")
def review(sid):
    require_admin()
    s = row("SELECT * FROM submissions WHERE id=?", sid)
    if s and s["topic"] not in TOPICS: abort(404)
    if not s or s["status"] != "pending":
        return jsonify(error="Bu ish allaqachon ko'rib chiqilgan."), 409
    d = body()
    approve = bool(d.get("approve"))
    comment = str(d.get("comment", "")).strip()[:300]
    score = max(0, min(100, int(d.get("score") or 0))) if approve else None
    coins=score//10 if approve else None
    db().execute("BEGIN IMMEDIATE")
    if approve and row("SELECT 1 FROM points WHERE phone=? AND reason=?",s['phone'],f"Amaliy ish: {s['topic']}"):
        coins=0
    if not db().execute("UPDATE submissions SET status=?, score=?, comment=?, reviewed=?,coins=? WHERE id=? AND status='pending'",
        ("approved" if approve else "rejected", score, comment, now(),coins,sid)).rowcount: abort(409)
    if approve:
        db().execute("""INSERT INTO topic_state(phone,topic,passed,done) VALUES(?,?,1,1)
               ON CONFLICT(phone,topic) DO UPDATE SET done=1, passed=1""", (s["phone"], s["topic"]))
        if coins:db().execute("INSERT INTO points(phone,delta,reason,created) VALUES(?,?,?,?)",
            (s["phone"], coins, f"Amaliy ish: {s['topic']}", now()))
    db().commit()
    log_event("review", s["phone"], f"{s['topic']} ishi " + (f"qabul qilindi ({score} ball)" if approve else "qaytarildi"))
    notify(s['phone'],s['topic']+(' · Ish qabul qilindi. +'+str(coins)+' Coin' if approve else ' · Ish qaytarildi. Izohni tekshiring.'))
    return jsonify(ok=True)


# Temporary, owner-only acceptance test. No login credentials are issued.
@app.post('/api/admin/qa-reel-check')
def qa_check():
    if require_admin()['phone']!=OWNER:abort(403)
    action=body().get('action')
    if action not in ('1','2','clean'):abort(400)
    db().execute("BEGIN IMMEDIATE")
    for k in ('1','2'):
        if action not in (k,'clean'):continue
        p='qa-reel-f72af2a-'+k
        name='SAIKO QA '+k
        r=row('SELECT * FROM users WHERE phone=?',p)
        if r and (r['name']!=name or r['role']!='user' or r['mentor']!='QA-f72af2a'):abort(409)
        if action=='clean':
            if r:db().execute('DELETE FROM users WHERE phone=? AND mentor=?',(p,'QA-f72af2a'))
        else:
            if not r:
                db().execute("INSERT INTO users(phone,role,password_hash,name,created,mentor) VALUES(?,'user',?,?,?,?)",
                             (p,generate_password_hash(secrets.token_urlsafe(40)),name,now(),'QA-f72af2a'))
            session['admin']=OWNER
            session['phone']=p
    db().commit()
    return jsonify(ok=True)

@app.post("/api/admin/impersonate")
def impersonate():
    quick=request.args.get("entry")=="1"
    admin = require_admin(quick=quick)
    phone=str(body().get("phone", ""))
    s=entry_account(phone) if quick else student_or_404(phone)
    if not s or s["role"]!="user":abort(404)
    session["admin"] = admin["phone"]
    session["phone"] = s["phone"]
    return jsonify(first_screen(s) if quick else public_user(s))


@app.post("/api/unimpersonate")
def unimpersonate():
    if not session.get("admin"):
        abort(400)
    session["phone"] = session.pop("admin")
    return jsonify(public_user(current()))


@app.get("/api/admin/errors")
def errors():
    require_admin()
    return jsonify(errors=rows(f"""SELECT e.*,u.name,({DIAGNOSTIC}) diagnostic FROM errors e LEFT JOIN users u ON u.phone=e.phone
                                  ORDER BY e.id DESC LIMIT 80"""))


@app.post("/api/admin/errors/clear")
def errors_clear():
    require_admin()
    run("DELETE FROM errors")
    return jsonify(ok=True)


@app.get("/api/admin/health")
def health():
    require_admin()
    if DB_REMOTE:
        totals=row("""SELECT (SELECT COALESCE(SUM(size),0) FROM stored_files WHERE complete=1) files,
                             (SELECT COALESCE(SUM(length(data)),0) FROM lessons) lessons""")
        size=totals['files']
        db_kb=(totals['lessons']+size)//1024
    else:
        size=FILES.size()
        db_kb=DB_PATH.stat().st_size//1024
    return jsonify(uptime=int(time.time() - STARTED), db_kb=db_kb, database=DB_BACKEND,
                   uploads_mb=round(size / 1048576, 1), python=sys.version.split()[0])


def lesson_answers(topic):
    r = row("SELECT data FROM lessons WHERE topic=?", topic)
    return [q["answer"] for q in json.loads(r["data"])["questions"]] if r else ANSWERS.get(topic, [])

@app.get("/api/lesson/<topic>")
def lesson_get(topic):
    u = current()
    if topic not in TOPICS: abort(404)
    # Read the lesson and its prerequisites together. Apply the same access
    # rules as the dashboard before returning any lesson content.
    phone=u["phone"]
    r=row("""SELECT (SELECT data FROM lessons WHERE topic=?) data,
        EXISTS(SELECT 1 FROM submissions WHERE phone=? AND topic=? AND status='pending') pending,
        (SELECT json_group_object(topic,json_object('unlocked',unlocked,'done',done,
          'passed',passed,'test_skipped',test_skipped,'best',best,'attempts',attempts))
          FROM topic_state WHERE phone=?) progress""",topic,phone,topic,phone)
    courses=[c for c,end in billing.deadlines(u).items() if end is None or end>now()]
    info=topic_statuses(phone,courses,json.loads(r["progress"]),{topic} if r["pending"] else set()).get(topic)
    if u["role"]!="admin" and (not info or info["status"]=="locked"): abort(403)
    status=info["status"] if info else "locked"
    if r["data"] is None: return jsonify(lesson=None)
    d = json.loads(r["data"])
    for q in d["questions"]:
        q.pop("answer", None)
        q.pop("explanation", None)
    d["upload_limit_mb"]=20 if DB_REMOTE else 200
    d["requires_practice"]=topic in TASKS
    d["has_drill"]=not d["questions"] and topic in drills.source()
    d["is_final"]=topic in EXAMS
    d["test_skipped"]=bool(info and info["test_skipped"])
    if topic in TASKS:
        if not QUIZ.get(topic) or status in ("passed","submitted","done"):
            d["practice"]=[brief(topic,TASKS[topic])]
            if topic in PROJECTS:
                d["practice"].append({k:v for k,v in PROJECTS[topic].items() if k!="admin_only"})
    return jsonify(lesson=lesson_videos.annotate(d))

from lesson_media import register as register_media, MAX_MB
register_media(app, require_admin, db, TOPICS, DB_REMOTE)
video_check.register(app, require_admin, body)

@app.get("/api/admin/lessons")
def lesson_list():
    require_admin()
    return jsonify(upload_limit_mb=MAX_MB, chunked=DB_REMOTE, lessons={r.pop("topic"):lesson_videos.annotate(r) for r in rows("""SELECT topic,json_extract(data,'$.title') title,json_extract(data,'$.audio') audio,json_extract(data,'$.video') video,json_extract(data,'$.guide') guide,json_extract(data,'$.draft') draft FROM lessons WHERE topic IN (SELECT value FROM json_each(?))""", ACTIVE_TOPICS_JSON)})

@app.post("/api/admin/youtube-import")
def youtube_import():
    # Emergency recovery of URLs only. Never overwrites a lesson that has a video.
    if require_admin()["phone"] != OWNER: abort(403)
    links=body().get("links")
    if not isinstance(links,dict) or len(links)>3000:abort(400)
    pattern=r"https://www[.]youtube-nocookie[.]com/embed/[a-zA-Z0-9_-]{11}"
    if any(not isinstance(k,str) or not isinstance(v,str) or not re.fullmatch(pattern,v) for k,v in links.items()):
        return jsonify(error="Faqat SAIKO formatidagi YouTube havolalari fayli qabul qilinadi."),400
    con=db()
    con.execute("BEGIN IMMEDIATE")
    taken={r[0] for r in con.execute("SELECT json_extract(data,'$.video') FROM lessons WHERE topic IN (SELECT value FROM json_each(?))",(ACTIVE_TOPICS_JSON,)).fetchall()}
    added=existing=unknown=0
    for topic,link in links.items():
        r=con.execute("SELECT data FROM lessons WHERE topic=?",(topic,)).fetchone()
        if not r or topic not in TOPICS:
            unknown+=1;continue
        d=json.loads(r["data"])
        if d.get("video") or link in taken:
            existing+=1;continue
        taken.add(link)
        d.pop("guide",None)
        d["video"]=link
        con.execute("UPDATE lessons SET data=? WHERE topic=?",(json.dumps(d),topic))
        added+=1
    con.commit()
    return jsonify(added=added,existing=existing,unknown=unknown)

@app.post("/api/admin/lesson/<topic>")
def lesson_save(topic):
    require_admin()
    if topic not in TOPICS: abort(404)
    r = row("SELECT data FROM lessons WHERE topic=?", topic)
    if not r: abort(404)
    d = json.loads(r["data"])
    kind = request.form.get("kind")
    if kind not in ("audio", "video"): abort(400)
    f = request.files.get("file")
    previous=d.get(kind) or ""
    link=request.form.get("link","").strip()
    if link and kind=="video":
        from urllib.parse import urlsplit,parse_qs
        url=urlsplit(link)
        parts=url.path.strip("/").split("/")
        code=""
        if url.hostname=="youtu.be":code=parts[0]
        elif url.hostname in {"youtube.com","www.youtube.com","m.youtube.com","www.youtube-nocookie.com"}:
            if parts[0]=="watch":code=parse_qs(url.query).get("v",[""])[0]
            elif len(parts)>1 and parts[0] in {"shorts","embed","live"}:code=parts[1]
        if url.scheme!="https" or not re.fullmatch("[a-zA-Z0-9_-]{11}",code):
            return jsonify(error="YouTube video havolasini tekshiring."),400
        d[kind]="https://www.youtube-nocookie.com/embed/"+code
    elif request.form.get("remove") == "1":
        d[kind] = ""
    else:
        ext = Path(f.filename).suffix.lower() if f else ""
        allowed = {".mp3", ".wav", ".ogg", ".m4a"} if kind == "audio" else {".mp4", ".webm"}
        if ext not in allowed: abort(400)
        name = uuid.uuid4().hex + ext
        FILES.put(name,f.stream)
        d[kind] = "/api/media/" + name
    new=d[kind]
    db().execute("BEGIN IMMEDIATE")
    d=json.loads(row("SELECT data FROM lessons WHERE topic=?",topic)["data"])
    previous=d.get(kind) or ""
    if kind=="video" and new.startswith(lesson_videos.EMBED):
        assigned=db().execute("SELECT topic FROM lessons WHERE json_extract(data,'$.video')=? AND topic<>? AND topic IN (SELECT value FROM json_each(?)) LIMIT 1",(new,topic,ACTIVE_TOPICS_JSON)).fetchone()
        if assigned:
            db().rollback()
            return jsonify(error=f"Bu video {assigned[0]} darsiga biriktirilgan. Boshqa video tanlang."),409
    d[kind]=new
    if kind=="video": d.pop("guide",None)
    run("UPDATE lessons SET data=? WHERE topic=?", json.dumps(d), topic)
    return jsonify(lesson=lesson_videos.annotate({k:d.get(k) for k in ("title","draft","audio","video","guide")}))

@app.get("/api/media/<name>")
@app.get("/api/audio/<name>")
def audio_get(name):
    u = current()
    if not re.fullmatch(r"[a-f0-9]{32}\.(mp3|wav|ogg|m4a|webm|mp4)", name): abort(404)
    if u["role"] != "admin":
        statuses = topic_statuses(u["phone"])
        urls=("/api/media/"+name,"/api/audio/"+name)
        links=rows("SELECT topic FROM lessons WHERE json_extract(data,'$.audio') IN (?,?) OR json_extract(data,'$.video') IN (?,?)",*urls,*urls)
        if not any(statuses.get(r["topic"],{}).get("status","locked")!="locked" for r in links):abort(403)
    if DB_REMOTE: return FILES.stream_media(name)
    return FILES.send(name,conditional=True)

@app.get("/api/admin/backup")
def admin_backup():
    actor=require_admin()
    if actor["phone"]!=OWNER: abort(403)
    from backup_data import create_backup
    # The ZIP is private to the owner. Use a temporary path, then unlink after the
    # response is closed (Linux); files are never served from frontend.
    fd,name=tempfile.mkstemp(prefix="saiko-backup-",suffix=".zip")
    os.close(fd)
    target=Path(name)
    try:
        if DB_REMOTE:
            from remote_backup import create_remote_backup
            try:create_remote_backup(connect,target)
            except (ValueError, RemoteDatabaseError):
                abort(503, description="Turso nazorat panelida Export Database → Download SQLite File orqali zaxira oling.")
        else:
            create_backup(DATA,target,include_secret=False)
        response=send_file(target,as_attachment=True,download_name="SAIKO-EDU-BACKUP-"+datetime.now(TZ).strftime("%Y%m%d-%H%M")+".zip",mimetype="application/zip")
        # The opened file handle remains usable on Linux after unlink.
        try:target.unlink()
        except PermissionError:response.call_on_close(lambda:target.unlink(missing_ok=True))
        return response
    except Exception:
        target.unlink(missing_ok=True)
        raise

@app.get("/healthz")
def healthz():
    db().execute("SELECT 1")
    if os.getenv("VERCEL") != "1" and not (BASE.parent/"frontend/dist/index.html").is_file():return jsonify(status="error"),503
    return jsonify(status="ok",release="saiko-v10.3",database=DB_BACKEND)

@app.get("/")
@app.get("/<path:path>")
def frontend(path="index.html"):
    if path.rstrip("/")=="battle":
        from flask import redirect
        return redirect("/")
    if path.startswith("u/") or path.startswith("verify/") or path=="verify" or path.rstrip("/") in ("admin","login","student","family","landing.html"): path="index.html"
    if path.startswith("api/"): abort(404)
    root=BASE.parent/"frontend"/"dist"
    if re.fullmatch(r"assets/[a-zA-Z0-9_-]+\.(js|css)",path) and request.accept_encodings["gzip"] and (root/(path+".gz")).is_file():
        resp=send_from_directory(root,path+".gz",mimetype="text/css" if path.endswith(".css") else "text/javascript",max_age=31536000)
        resp.headers["Content-Encoding"]="gzip"
        resp.vary.add("Accept-Encoding")
        return resp
    return send_from_directory(root,path,max_age=31536000 if path.startswith("assets/") else 0)

import campus,control
notify=services.notifier(row,rows,run,now)
def learner():
    u=current()
    if session.get("admin") or u["role"]!="user":abort(403)
    return u["phone"]
@app.route('/api/friend-invite',methods=['GET','POST'])
def friend_invite():
    p=learner()
    if request.method=='POST':
        code=str(body().get('code','')).strip().upper()
        db().execute("BEGIN IMMEDIATE")
        try:
            added=db().execute("""INSERT OR IGNORE INTO friend_invites(guest,host)
                SELECT g.phone,h.phone FROM users g JOIN invite_codes c ON c.code=?
                JOIN users h ON h.phone=c.phone WHERE g.phone=? AND h.blocked=0 AND h.role='user'
                AND g.created>h.created AND g.created>=?
                AND NOT EXISTS(SELECT 1 FROM transfers WHERE target=g.phone AND state='approved' AND is_test=0 AND product<>'premium')""",
                (code,p,now()-7*86400)).rowcount
            if added:
                db().execute("INSERT INTO invite_history(guest,accepted) VALUES(?,?)",(p,now()))
            db().commit()
        except Exception:
            db().rollback()
            raise
        if not added:
            return jsonify(error="Kod yaroqsiz yoki taklif shartlari bajarilmagan."),400
    own=row('SELECT code FROM invite_codes WHERE phone=?',p)
    if not own:
        run("INSERT OR IGNORE INTO invite_codes(phone,code) VALUES(?,?)",p,secrets.token_hex(5).upper())
        own=row('SELECT code FROM invite_codes WHERE phone=?',p)
    info=row("""SELECT COUNT(*) total,COALESCE(SUM(paid),0) rewarded,
        EXISTS(SELECT 1 FROM friend_invites WHERE guest=?) joined,
        EXISTS(SELECT 1 FROM users WHERE phone=? AND created>=?) AND
        NOT EXISTS(SELECT 1 FROM transfers WHERE target=? AND state='approved' AND is_test=0 AND product<>'premium') eligible
        FROM friend_invites WHERE host=?""",p,p,now()-7*86400,p,p)
    credit=row("SELECT days FROM invite_credit WHERE phone=?",p)
    return jsonify(**own,**info,bonus=billing.INVITE_BONUS,days=billing.INVITE_DAYS,
                   saved_days=credit['days'] if credit else 0)

import drills
def market_account():
    u=current()
    if not session.get('admin') and u['phone']==OWNER and u['role']=='admin':
        return u['phone'], True
    return community_member(u), False

def community_learner():
    return community_member(current())

def community_member(u):
    if u['role']!='user':abort(403)
    if session.get('admin') and not (public_user(u)['testClip'] and u['mentor']=='QA-f72af2a'):
        abort(403)
    return u['phone']

milestones.register(app,row,rows,run,learner,require_admin,body,today,assigned_courses,topic_statuses,COURSE_SECTIONS,SECTIONS,EXAMS,PROGRAMS)
billing.register(app,current,require_admin,OWNER,row,rows,db,run,now,body,PROGRAMS,TZ)
benefits.register(app,learner,require_admin,OWNER,row,rows,run,db,now,body)
student_rooms.register(app,current,community_learner,require_admin,row,rows,run,db,now,body,OWNER,FILES)
market.register(app,market_account,body,row,rows,run,now)
medal_lab.register(app,community_learner,require_admin,body,rows,row,run,now,studio.flags)
showcase.register(app,current,row,run,OWNER,rows)
drills.register(app,learner,topic_statuses,body,row,now)
control.register(app,db,row,rows,run,now,today,TZ,learner,require_admin,body,notify,log_event,topic_statuses,EXAMS)
campus.register(app,current,require_admin,body,run,rows,row,now,db,notify,LEVEL_XP,PROGRAMS,OWNER)

services.register(app,db,row,rows,run,now,learner,require_admin,body,notify)
verify_factor=account_safety.register(app,db,row,rows,run,now,security_id,validate_session,require_admin,body,reserve_login)
admin_activity.register(app,require_admin,rows,now,TZ,ACTIVE_TOPICS_JSON)
daily.register(app,connect,db,require_admin,OWNER,now,TZ,row,rows,run)

if __name__ == "__main__":
    if os.getenv("OPEN_BROWSER")=="1":
        import threading,webbrowser
        threading.Timer(1.2,lambda:webbrowser.open("http://127.0.0.1:5000/")).start()
    app.run(host="127.0.0.1", port=5000, debug=False)

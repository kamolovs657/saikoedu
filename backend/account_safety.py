"""Revocable sessions, administrator MFA and non-destructive student archiving."""
import base64, secrets, hmac
from cryptography.fernet import Fernet
from cryptography.hazmat.primitives.twofactor.totp import TOTP
from cryptography.hazmat.primitives.hashes import SHA1
from flask import abort, jsonify, request, session
from werkzeug.security import check_password_hash

SCHEMA="""
CREATE TABLE IF NOT EXISTS login_devices(
 id TEXT PRIMARY KEY, phone TEXT NOT NULL REFERENCES users(phone) ON UPDATE CASCADE ON DELETE CASCADE,
 agent TEXT NOT NULL, started INTEGER NOT NULL, expires INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS device_owner ON login_devices(phone,expires);
CREATE TABLE IF NOT EXISTS admin_mfa(
 phone TEXT PRIMARY KEY REFERENCES users(phone) ON UPDATE CASCADE ON DELETE CASCADE,
 secret TEXT NOT NULL, active INTEGER NOT NULL, step INTEGER NOT NULL, created INTEGER NOT NULL, recovery TEXT);
CREATE TABLE IF NOT EXISTS student_archive(
 phone TEXT PRIMARY KEY REFERENCES users(phone) ON UPDATE CASCADE ON DELETE CASCADE,
 archived INTEGER NOT NULL, was_blocked INTEGER NOT NULL);
"""
WINDOW=30*86400

def cipher(secret):
    if isinstance(secret,str):secret=secret.encode()
    return Fernet(base64.urlsafe_b64encode(hmac.digest(secret,b'admin-totp-v1','sha256')))

def check(secret,code,t):
    if len(code)!=6 or not code.isascii() or not code.isdigit():return -1
    totp=TOTP(secret,6,SHA1(),30)
    for step in (t//30,t//30-1,t//30+1):
        if hmac.compare_digest(totp.generate(step*30),code.encode()):return step
    return -1

def register(app,db,row,rows,run,now,security_id,validate,admin,body,reserve):
    box=cipher(app.secret_key)
    def factor(phone,code):
        item=row("SELECT * FROM admin_mfa WHERE phone=? AND active=1",phone)
        if not item:return True
        if not code:return False
        if item['recovery'] and hmac.compare_digest(item['recovery'],security_id('recovery',code)):
            return run('DELETE FROM admin_mfa WHERE phone=? AND recovery=?',phone,item['recovery']).rowcount==1
        step=check(box.decrypt(item['secret'].encode()),code,now())
        return step>=0 and run('UPDATE admin_mfa SET step=? WHERE phone=? AND active=1 AND secret=? AND step<?',step,phone,item['secret'],step).rowcount==1

    @app.get('/api/devices')
    def devices():
        u=validate()
        if session.get('admin'):abort(403)
        p=u['phone']
        return jsonify(items=rows('SELECT id,agent,started,expires FROM login_devices WHERE phone=? AND expires>? ORDER BY started DESC',p,now()),
            current=security_id('device',session['device']),mfa=bool(row('SELECT 1 FROM admin_mfa WHERE phone=? AND active=1',p)))

    @app.post('/api/devices/revoke')
    def revoke_device():
        p=validate()['phone']
        if session.get('admin'):abort(403)
        target=str(body().get('id',''))
        if target==security_id('device',session['device']):abort(400)
        run('DELETE FROM login_devices WHERE phone=? AND id=?',p,target)
        return jsonify(ok=True)

    @app.post('/api/admin/factor')
    def configure():
        p=admin()['phone']
        d=body()
        keys=reserve(p)
        if not keys:abort(429)
        u=row("SELECT password_hash FROM users WHERE phone=? AND role='admin'",p)
        if not check_password_hash(u['password_hash'],str(d.get('password',''))):abort(403)
        mode=d.get('mode')
        if mode=='start':
            secret=secrets.token_bytes(20)
            if not run("""INSERT INTO admin_mfa VALUES(?,?,0,-1,?,NULL) ON CONFLICT(phone)
                DO UPDATE SET secret=excluded.secret,created=excluded.created WHERE active=0""",
                p,box.encrypt(secret).decode(),now()).rowcount:abort(409)
            return jsonify(secret=base64.b32encode(secret).decode())
        if mode!='confirm':abort(400)
        item=row("SELECT secret FROM admin_mfa WHERE phone=? AND active=0 AND created>?",p,now()-600)
        if not item:abort(409)
        step=check(box.decrypt(item['secret'].encode()),str(d.get('code','')),now())
        if step<0:return jsonify(error='Kod noto‘g‘ri yoki muddati tugagan.'),403
        recovery=secrets.token_hex(16)
        con=db()
        if not con.execute("UPDATE admin_mfa SET active=1,step=?,recovery=? WHERE phone=? AND active=0 AND secret=?",
            (step,security_id('recovery',recovery),p,item['secret'])).rowcount:abort(409)
        con.execute('DELETE FROM login_devices WHERE phone=? AND id<>?',(p,security_id('device',session['device'])))
        con.execute('DELETE FROM login_window WHERE subject=?',(keys[0],))
        con.commit()
        return jsonify(recovery=recovery)

    @app.get('/api/admin/archive')
    def archive_list():
        admin()
        return jsonify(items=rows("""SELECT a.phone,u.name,a.archived FROM student_archive a
            JOIN users u ON a.phone=u.phone WHERE u.role='archived' AND a.archived>=? ORDER BY a.archived DESC""",now()-WINDOW))

    @app.post('/api/admin/archive/restore')
    def restore():
        admin()
        p=str(body().get('phone',''))
        con=db()
        if not con.execute("""UPDATE users SET role='user',blocked=(SELECT was_blocked FROM student_archive WHERE phone=?)
            WHERE phone=? AND role='archived' AND EXISTS(SELECT 1 FROM student_archive WHERE phone=? AND archived>=?)""",
            (p,p,p,now()-WINDOW)).rowcount:abort(404)
        con.execute('DELETE FROM student_archive WHERE phone=?',(p,))
        con.commit()
        return jsonify(ok=True)
    return factor

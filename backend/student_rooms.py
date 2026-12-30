"""Invitation-only student rooms. Observers are disclosed before acceptance."""
import hmac
import json
import os
import re
import uuid
import market
from flask import abort, current_app, jsonify, request, session

SCHEMA="""
CREATE TABLE IF NOT EXISTS pair_messages(
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 sender TEXT NOT NULL REFERENCES users(phone) ON UPDATE CASCADE ON DELETE CASCADE,
 recipient TEXT NOT NULL REFERENCES users(phone) ON UPDATE CASCADE ON DELETE CASCADE,
 content TEXT NOT NULL,created INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS pair_history ON pair_messages(sender,recipient,id);

CREATE TABLE IF NOT EXISTS student_rooms(
 id INTEGER PRIMARY KEY AUTOINCREMENT, creator TEXT NOT NULL UNIQUE REFERENCES users(phone) ON UPDATE CASCADE ON DELETE CASCADE,
 title TEXT NOT NULL, created INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS room_people(
 room INTEGER NOT NULL REFERENCES student_rooms(id) ON DELETE CASCADE,
 phone TEXT NOT NULL REFERENCES users(phone) ON UPDATE CASCADE ON DELETE CASCADE,
 state TEXT NOT NULL CHECK(state IN ('joined','invited','declined','left')), since_id INTEGER DEFAULT 0,
 PRIMARY KEY(room,phone));
CREATE INDEX IF NOT EXISTS room_invites ON room_people(phone,state);
CREATE TABLE IF NOT EXISTS room_posts(
 id INTEGER PRIMARY KEY AUTOINCREMENT, room INTEGER NOT NULL REFERENCES student_rooms(id) ON DELETE CASCADE,
 sender TEXT REFERENCES users(phone) ON UPDATE CASCADE ON DELETE SET NULL,
 content TEXT NOT NULL, created INTEGER NOT NULL, stored TEXT, filename TEXT, mime TEXT, deleted INTEGER DEFAULT 0);
CREATE INDEX IF NOT EXISTS room_history ON room_posts(room,id);
CREATE TABLE IF NOT EXISTS room_calls(
 room INTEGER NOT NULL REFERENCES student_rooms(id) ON DELETE CASCADE, phone TEXT REFERENCES users(phone) ON UPDATE CASCADE ON DELETE CASCADE,
 peer TEXT UNIQUE NOT NULL, seen INTEGER NOT NULL, PRIMARY KEY(room,phone));
CREATE TABLE IF NOT EXISTS room_signal(
 id INTEGER PRIMARY KEY AUTOINCREMENT, source TEXT REFERENCES room_calls(peer) ON DELETE CASCADE,
 target TEXT REFERENCES room_calls(peer) ON DELETE CASCADE, payload TEXT NOT NULL, created INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS room_inbox ON room_signal(target,id);
"""

def token(phone):
    return hmac.new(current_app.secret_key.encode() if isinstance(current_app.secret_key,str) else current_app.secret_key,
                    ('member:'+phone).encode(),'sha256').hexdigest()[:24]

def alias(user):
    if not user.get('phone'):return 'Sobiq a’zo'
    return ((user.get('nickname') or '').strip() or (user.get('name') or '').strip()
            or user.get('handle') or 'O‘quvchi')

def register(app,current,student,admin,row,rows,run,db,now,body,owner,files):
    def actor():
        u=current()
        if u['role']=='admin':
            admin()
        elif session.get('admin'):
            student()
        return u

    def authorize(rid):
        u=actor()
        group=row("""SELECT r.*,m.state,m.since_id FROM student_rooms r LEFT JOIN room_people m
                      ON m.room=r.id AND m.phone=? WHERE r.id=?""",u['phone'],rid)
        if not group or (u['role']!='admin' and group['state']!='joined'):abort(403)
        return u,group

    def members(with_art=True):
        art=','+market.BADGE if with_art else ''
        return rows(f"""SELECT u.phone,u.name,p.handle,p.nickname{art} FROM users u
                       LEFT JOIN portfolios p ON p.phone=u.phone AND p.visible=1
                       WHERE u.role='user' AND u.blocked=0""")

    def contacts(p, with_art=True):
        qa=p.startswith('qa-reel-f72af2a-')
        return [m for m in members(with_art) if m['phone']!=p and m['phone'].startswith('qa-reel-f72af2a-')==qa]

    def person(m):
        role='owner' if m.get('phone')==owner and m.get('role')=='admin' else 'admin' if m.get('role')=='admin' else 'student'
        return dict(name={'owner':'PHOENIX','admin':'Admin'}.get(role) or alias(m),
                    badge=market.badge(m),handle=m.get('handle'),role=role,key=token(m['phone']) if m.get('phone') else None)

    def text(value,limit):
        if not isinstance(value,str) or len(value)>limit or '\x00' in value:abort(400)
        return value.strip()

    def directory(u):
        staff=u['role']=='admin'
        qa=u['phone'].startswith('qa-reel-f72af2a-')
        members=rows(f"""SELECT u.phone,u.name,p.handle,p.nickname,b.expires,{market.BADGE},
           (SELECT MAX(id) FROM pair_messages m WHERE m.sender=u.phone AND m.recipient=?) recent
           FROM users u LEFT JOIN portfolios p ON p.phone=u.phone AND p.visible=1
           LEFT JOIN passes b ON b.phone=u.phone
           WHERE u.role='user' AND u.blocked=0 AND u.phone<>?
           ORDER BY recent DESC,u.name""",u['phone'],u['phone'])
        return [(m,dict(key=token(m['phone']),name=alias(m),badge=market.badge(m),handle=m['handle'],premium=(m['expires'] or 0)>now(),
                    received=bool(m['recent']) and not session.get("admin")))
                for m in members if staff or m['phone'].startswith('qa-reel-f72af2a-')==qa]

    @app.get('/api/people')
    def people():
        u=current()
        return jsonify(items=[v for m,v in directory(u)],creator=market.creator_badge(row,owner))

    @app.route('/api/people/<key>/messages',methods=['GET','POST'])
    def messages(key):
        p=student()
        other=next((m['phone'] for m in contacts(p,False) if token(m['phone'])==key),None)
        if not other or other==owner:abort(404)
        if request.method=='POST':
            content=text(body().get('content'),1500)
            if not content:abort(400)
            if not run("""INSERT INTO pair_messages(sender,recipient,content,created)
             SELECT ?,?,?,? WHERE (SELECT count(*) FROM pair_messages WHERE sender=? AND created>?)<30""",
             p,other,content,now(),p,now()-60).rowcount:abort(429)
        items=rows("""SELECT id,content,created,sender=? mine FROM pair_messages
            WHERE (sender=? AND recipient=?) OR (sender=? AND recipient=?) ORDER BY id DESC LIMIT 60""",
            p,p,other,other,p)
        badges={r['phone']:market.badge(r) for r in rows(
            f"SELECT u.phone,{market.BADGE} FROM users u WHERE u.phone IN (?,?)",p,other)}
        return jsonify(items=items[::-1],mine=badges.get(p),peer=badges.get(other))

    @app.get('/api/rooms/member/<key>')
    def summary(key):
        # Basic ranking cards are visible in preview. Chat endpoints still require actor().
        viewer=current()
        qa=viewer['phone'].startswith('qa-reel-f72af2a-')
        m=next((i for i in members() if
                (viewer['role']=='admin' or i['phone'].startswith('qa-reel-f72af2a-')==qa)
                and token(i['phone'])==key),None)
        if not m:abort(404)
        from medal_lab import CATALOG
        badges=rows("SELECT medal FROM medal_entries WHERE phone=? AND status='approved' ORDER BY id DESC",m['phone'])
        card=person(m)
        card['birth_date']=row('SELECT birth_date FROM users WHERE phone=?',m['phone'])['birth_date']
        card['name']=(m.get('name') or '').strip() or card['name']
        return jsonify(**card,coins=row('SELECT coalesce(sum(delta),0) xp FROM points WHERE phone=?',m['phone'])['xp'],
                       medals=[CATALOG[i['medal']]['name'] for i in badges])

    @app.get('/api/rooms')
    def rooms():
        u=actor()
        p=u['phone']
        staff=u['role']=='admin'
        items=rows(f"""SELECT r.id,r.title,r.creator,m.state,v.handle,v.nickname,u.name,r.creator phone,{market.BADGE},
            (SELECT count(*) FROM room_people a WHERE a.room=r.id AND a.state='joined') members
            FROM student_rooms r LEFT JOIN room_people m ON m.room=r.id AND m.phone=?
            LEFT JOIN users u ON u.phone=r.creator LEFT JOIN portfolios v ON v.phone=r.creator AND v.visible=1
            WHERE ?=1 OR m.state IN ('invited','joined') ORDER BY r.id DESC""",p,int(staff))
        return jsonify(items=[dict(id=i['id'],title=i['title'],mine=i['creator']==p,by=alias(i),badge=market.badge(i),
                        state='joined' if staff else i['state'],members=i['members']) for i in items],
                       people=[] if staff else [person(m) for m in contacts(p)],staff=staff)

    @app.post('/api/rooms')
    def room_change():
        p=student()
        d=body()
        action=d.get('action')
        rid=d.get('room')
        if action=='create':
            title=text(d.get('title'),60)
            if not title:abort(400)
        elif type(rid)!=int:abort(400)
        if action in ('create','invite'):
            ids=d.get('people')
            if not isinstance(ids,list) or not 1<=len(ids)<=50 or not all(isinstance(k,str) for k in ids):abort(400)
            targets={m['phone'] for m in contacts(p,False) if token(m['phone']) in ids}
            if len(targets)!=len(ids):abort(400)
            con=db()
            con.execute('BEGIN IMMEDIATE')
            if action=='create':
                result=con.execute('INSERT OR IGNORE INTO student_rooms(creator,title,created) VALUES(?,?,?)',(p,title,now()))
                if not result.rowcount:
                    con.rollback()
                    return jsonify(error='Sizda allaqachon bitta chat bor.'),409
                rid=row('SELECT id FROM student_rooms WHERE creator=?',p)['id']
                con.execute("INSERT INTO room_people(room,phone,state) VALUES(?,?,'joined')",(rid,p))
            elif not row('SELECT id FROM student_rooms WHERE creator=? AND id=?',p,rid):
                con.rollback()
                abort(403)
            params=[]
            for other in targets:params.extend([rid,other])
            result=con.execute("INSERT OR IGNORE INTO room_people(room,phone,state) VALUES "+','.join(["(?,?,'invited')"]*len(targets)),tuple(params))
            if not result.rowcount:
                con.rollback()
                return jsonify(error='Bu a’zo avval taklif qilingan.'),409
            con.commit()
            return jsonify(ok=True,room=rid)
        if action in ('accept','decline'):
            state='joined' if action=='accept' else 'declined'
            ok=run("""UPDATE room_people SET state=?,since_id=(SELECT coalesce(max(id),0) FROM room_posts WHERE room=?)
                   WHERE room=? AND phone=? AND state='invited'""",state,rid,rid,p)
            if not ok.rowcount:abort(409)
        elif action=='leave':
            ok=run("""UPDATE room_people SET state='left' WHERE room=? AND phone=? AND state='joined'
                    AND EXISTS(SELECT 1 FROM student_rooms WHERE id=? AND creator!=?)""",rid,p,rid,p)
            if not ok.rowcount:abort(409)
            run('DELETE FROM room_calls WHERE room=? AND phone=?',rid,p)
        else:abort(400)
        return jsonify(ok=True)

    @app.get('/api/rooms/<int:rid>')
    def history(rid):
        u,g=authorize(rid)
        before=request.args.get('before',0,type=int)
        people=rows(f"""SELECT m.phone,m.state,p.nickname,p.handle,u.name,{market.BADGE} FROM room_people m LEFT JOIN users u ON u.phone=m.phone
                     LEFT JOIN portfolios p ON m.phone=p.phone AND p.visible=1
                     WHERE m.room=? AND (m.state='joined' OR ?=1)""",rid,int(g['creator']==u['phone']))
        posts=rows(f"""SELECT x.id,x.content,x.created,x.filename,x.mime,x.deleted,x.sender phone,
                     u.role,u.name,p.handle,p.nickname,{market.BADGE} FROM room_posts x LEFT JOIN users u ON x.sender=u.phone
                     LEFT JOIN portfolios p ON x.sender=p.phone AND p.visible=1
                     WHERE x.room=? AND x.id>? AND (?=0 OR x.id<?) ORDER BY x.id DESC LIMIT 41""",
                     rid,g['since_id'] or 0,before,before)
        active=rows(f"""SELECT c.peer,c.phone,u.role,u.name,p.handle,p.nickname,{market.BADGE} FROM room_calls c JOIN users u ON u.phone=c.phone
                    LEFT JOIN portfolios p ON p.phone=c.phone AND p.visible=1 WHERE c.room=? AND c.seen>? AND u.blocked=0""",rid,now()-35)
        messages=[]
        creator=market.creator_badge(row,owner) if any(m['phone']==owner for m in posts+active) else {}
        def author(m):
            result=person(m)
            if result['role']=='owner':result['badge']=creator
            return result
        for m in posts[:40]:
            info=author(m)
            mine=m['phone']==u['phone']
            messages.append(dict(id=m['id'],content=m['content'],created=m['created'],filename=m['filename'],
                            mime=m['mime'],deleted=m['deleted'],author=info,mine=mine))
        return jsonify(messages=messages[::-1],more=len(posts)>40,
                       members=[dict(person(m),state=m['state']) for m in people],
                       calls=[dict(author(m),peer=m['peer']) for m in active])

    @app.post('/api/rooms/<int:rid>/send')
    def send(rid):
        u,g=authorize(rid)
        if not row("SELECT 1 FROM room_people WHERE room=? AND state='joined' AND phone!=?",rid,g['creator']):
            return jsonify(error='Taklif qabul qilinishini kuting.'),409
        if (request.content_length or 0)>4100000:abort(413)
        content=text(request.form.get('content',''),4000)
        f=request.files.get('file')
        if row('SELECT COUNT(*) n FROM room_posts WHERE room=? AND sender=? AND created>?',rid,u['phone'],now()-60)['n']>=45:
            return jsonify(error='Xabarlar juda tez yuborildi. Biroz kuting.'),429
        stored=filename=mime=None
        if f:
            filename=re.sub(r'[\x00-\x1f/\\]','_',f.filename)[:150] or 'fayl'
            mime=f.mimetype.lower()
            if mime not in ('image/jpeg','image/png','image/webp','image/gif','audio/webm','audio/mp4','audio/ogg',
                            'audio/mpeg','audio/wav','video/webm','video/mp4','video/ogg'):
                mime='application/octet-stream'
            stored=uuid.uuid4().hex+'.room'
            files.put(stored,f.stream)
        elif not content:abort(400)
        try:
            run('INSERT INTO room_posts(room,sender,content,created,stored,filename,mime) VALUES(?,?,?,?,?,?,?)',
                rid,u['phone'],content,now(),stored,filename,mime)
        except Exception:
            if stored:files.remove(stored)
            raise
        return jsonify(ok=True)

    @app.get('/api/rooms/<int:rid>/file/<int:mid>')
    def attachment(rid,mid):
        _,g=authorize(rid)
        m=row("SELECT * FROM room_posts WHERE room=? AND id=? AND id>? AND deleted=0",rid,mid,g['since_id'] or 0)
        if not m or not m['stored']:abort(404)
        response=files.send(m['stored'],download_name=m['filename'],mimetype=m['mime'],
                           as_attachment=m['mime']=='application/octet-stream' or 'download' in request.args)
        response.headers['Content-Security-Policy']="default-src 'none'; sandbox"
        response.headers['Cache-Control']='private, no-store'
        return response

    @app.post('/api/rooms/<int:rid>/delete/<int:mid>')
    def remove_message(rid,mid):
        u,g=authorize(rid)
        m=row('SELECT sender,stored FROM room_posts WHERE id=? AND room=? AND deleted=0',mid,rid)
        if not m or (m['sender']!=u['phone'] and u['role']!='admin'):abort(403)
        run("UPDATE room_posts SET deleted=1,content='',stored=NULL,filename=NULL,mime=NULL WHERE id=? AND room=?",mid,rid)
        if m['stored']:files.remove(m['stored'])
        return jsonify(ok=True)

    @app.post('/api/rooms/<int:rid>/call')
    def call(rid):
        u,g=authorize(rid)
        d=body()
        action=d.get('action')
        peer=text(d.get('peer',''),40)
        p=u['phone']
        t=now()
        if action=='join':
            if not row("SELECT 1 FROM room_people WHERE room=? AND state='joined' AND phone!=?",rid,g['creator']):abort(409)
            run('DELETE FROM room_calls WHERE seen<?',t-35)
            run('DELETE FROM room_signal WHERE created<?',t-60)
            if row('SELECT COUNT(*) n FROM room_calls WHERE room=? AND phone!=?',rid,p)['n']>=6:abort(409)
            peer=uuid.uuid4().hex
            run('INSERT OR REPLACE INTO room_calls(room,phone,peer,seen) VALUES(?,?,?,?)',rid,p,peer,t)
            ice=json.loads(os.getenv('ROOM_ICE_SERVERS','[{"urls":"stun:stun.l.google.com:19302"}]'))
            return jsonify(peer=peer,ice=ice)
        if action=='leave':
            run('DELETE FROM room_calls WHERE room=? AND phone=? AND peer=?',rid,p,peer)
            return jsonify(ok=True)
        active=row('SELECT seen FROM room_calls WHERE room=? AND phone=? AND peer=? AND seen>?',rid,p,peer,t-35)
        if not active:abort(403)
        if action=='signal':
            target=text(d.get('target'),40)
            if target==peer or not row('SELECT 1 FROM room_calls WHERE room=? AND peer=? AND seen>?',rid,target,t-35):abort(404)
            msg=d.get('description')
            if not isinstance(msg,dict) or msg.get('type') not in ('offer','answer') or not isinstance(msg.get('sdp'),str):abort(400)
            payload=json.dumps({'type':msg['type'],'sdp':msg['sdp']})
            if len(payload)>64000:abort(400)
            run('INSERT INTO room_signal(source,target,payload,created) VALUES(?,?,?,?)',peer,target,payload,t)
            return jsonify(ok=True)
        if action!='poll' or type(d.get('after'))!=int:abort(400)
        if active['seen']<=t-9:
            run('UPDATE room_calls SET seen=? WHERE peer=?',t,peer)
        peers=rows('SELECT peer FROM room_calls WHERE room=? AND seen>? AND peer!=?',rid,t-35,peer)
        signals=rows("""SELECT s.id,s.source,s.payload FROM room_signal s JOIN room_calls c ON c.peer=s.source
                      WHERE s.target=? AND s.id>? AND c.room=? AND c.seen>? ORDER BY s.id LIMIT 24""",peer,d['after'],rid,t-35)
        return jsonify(peers=[i['peer'] for i in peers],signals=signals)

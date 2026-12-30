"""Owner-reviewed bank transfers. A receipt alone never grants access."""
import base64
import hashlib
import secrets
import json
import re
from datetime import datetime
from io import BytesIO

from cryptography.fernet import Fernet
from cryptography.hazmat.primitives import hashes
from cryptography.hazmat.primitives.kdf.hkdf import HKDF
from flask import abort, jsonify, request, session, Response
from itsdangerous import URLSafeTimedSerializer, BadSignature
from PIL import Image, ImageOps
import benefits

# 30-day defaults for schools without a configured receiving account.
MONTHLY = dict(web=100000,design=100000,literacy=80000,python=110000,
               backend=120000,blender=120000,cyber=130000,kali=130000,
               smm=100000,english=80000,freelance=80000,linux=90000,
               docker=90000,devops=120000,flutter=120000,ai=110000)
DAY = 86400
INVITE_BONUS = 300
INVITE_DAYS = 15
SCHEMA = """
CREATE TABLE IF NOT EXISTS invite_history(
 guest TEXT PRIMARY KEY REFERENCES friend_invites(guest) ON UPDATE CASCADE ON DELETE CASCADE,
 accepted INTEGER, receipt INTEGER UNIQUE, rewarded INTEGER, coins INTEGER, days INTEGER,
 course TEXT, applied INTEGER, expires INTEGER);
CREATE TABLE IF NOT EXISTS invite_credit(
 phone TEXT PRIMARY KEY REFERENCES users(phone) ON UPDATE CASCADE ON DELETE CASCADE,
 days INTEGER NOT NULL CHECK(days>0));
CREATE TABLE IF NOT EXISTS course_terms(
 phone TEXT NOT NULL, course TEXT NOT NULL, expires INTEGER NOT NULL,
 PRIMARY KEY(phone,course), FOREIGN KEY(phone,course) REFERENCES course_access(phone,course)
 ON UPDATE CASCADE ON DELETE CASCADE);
CREATE TABLE IF NOT EXISTS transfer_settings(
 id INTEGER PRIMARY KEY CHECK(id=1), card BLOB NOT NULL, recipient TEXT NOT NULL,
 prices TEXT NOT NULL, revision INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS transfers(
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 payer TEXT REFERENCES users(phone) ON UPDATE CASCADE ON DELETE SET NULL,
 target TEXT REFERENCES users(phone) ON UPDATE CASCADE ON DELETE SET NULL,
 product TEXT NOT NULL, amount INTEGER NOT NULL, days INTEGER NOT NULL, last4 TEXT NOT NULL,
 created INTEGER NOT NULL, state TEXT NOT NULL DEFAULT 'pending',
 is_test INTEGER NOT NULL DEFAULT 0, digest TEXT NOT NULL, picture BLOB, reviewed INTEGER, reason TEXT, expires INTEGER,
 CHECK(state IN ('pending','approved','rejected')));
CREATE UNIQUE INDEX IF NOT EXISTS transfer_digest ON transfers(digest) WHERE state!='rejected';
CREATE UNIQUE INDEX IF NOT EXISTS transfer_wait ON transfers(payer,target,product) WHERE state='pending';
CREATE INDEX IF NOT EXISTS transfer_queue ON transfers(state,id);
CREATE INDEX IF NOT EXISTS transfer_payer ON transfers(payer,id);
CREATE INDEX IF NOT EXISTS transfer_target ON transfers(target,id);
"""

# Include deadlines in the existing account lookup. An unpaid course retains its original term.
ACCOUNT = """SELECT u.*, (SELECT json_group_object(c.course,coalesce(t.expires,u.access_end))
 FROM course_access c LEFT JOIN course_terms t USING(phone,course)
 WHERE c.phone=u.phone) deadlines FROM users u WHERE u.phone=?"""

def deadlines(u):
    return json.loads(u.get('deadlines') or '{}')

def expired(u,t):
    if u['role']!='user':return False
    if u['access_start'] and t<u['access_start']:return True
    ends=deadlines(u)
    if ends:return all(end is not None and end<=t for end in ends.values())
    return u['access_end'] is not None and t>=u['access_end']

def reward_invitation(con,row,item,t,programs):
    """Run inside the same transaction as a verified course purchase."""
    guest=item['target']
    if (item['is_test'] or item['payer']!=guest or item['amount']<=0 or item['days']<=0
            or item['product']=='premium' or item['product'] not in programs):
        return
    ref=row("""SELECT host FROM friend_invites JOIN users ON phone=host
        WHERE guest=? AND paid=0 AND host<>guest AND blocked=0 AND role='user'""",guest)
    if not ref:
        return
    host=ref['host']
    account=row(ACCOUNT,host)
    ends=deadlines(account)
    timed=[c for c,end in ends.items() if end is not None and c in programs]
    if not con.execute("UPDATE friend_invites SET paid=1 WHERE guest=? AND paid=0",(guest,)).rowcount:
        return
    con.execute("INSERT INTO points(phone,delta,reason,created) VALUES(?,?,?,?)",
                (host,INVITE_BONUS,"Do‘st taklifi",t))
    if timed:
        # Prefer the active course ending soonest, otherwise the most recently expired.
        active=[c for c in timed if ends[c]>t]
        course=min(active,key=ends.get) if active else max(timed,key=ends.get)
        end=max(t,ends[course],account.get('access_start') or 0)+DAY*INVITE_DAYS
        con.execute("""INSERT INTO course_terms(phone,course,expires) VALUES(?,?,?)
            ON CONFLICT(phone,course) DO UPDATE SET expires=excluded.expires""",(host,course,end))
        note=f"{programs[course]} kursiga {INVITE_DAYS} kun qo‘shildi."
    else:
        con.execute("""INSERT INTO invite_credit(phone,days) VALUES(?,?)
            ON CONFLICT(phone) DO UPDATE SET days=days+excluded.days""",(host,INVITE_DAYS))
        note=f"Keyingi pullik kursingiz uchun {INVITE_DAYS} kun saqlandi."
    con.execute("""INSERT INTO invite_history(guest,receipt,rewarded,coins,days,course,applied,expires)
        VALUES(?,?,?,?,?,?,?,?) ON CONFLICT(guest) DO UPDATE SET
        receipt=excluded.receipt,rewarded=excluded.rewarded,coins=excluded.coins,days=excluded.days,
        course=excluded.course,applied=excluded.applied,expires=excluded.expires""",
        (guest,item['id'],t,INVITE_BONUS,INVITE_DAYS,course if timed else None,
         t if timed else None,end if timed else None))
    con.execute("INSERT INTO alerts(phone,message,created,tag) VALUES(?,?,?,?)",
        (host,f"Do‘stingiz kursga qo‘shildi! +{INVITE_BONUS} Coin. {note}",t,'invite-'+str(item['id'])))

def receipt():
    f=request.files.get('receipt')
    if not f:abort(400)
    raw=f.read(3200001)
    if len(raw)>3200000:abort(413)
    try:
        with Image.open(BytesIO(raw),formats=('PNG','JPEG','WEBP')) as source:
            if source.width*source.height>14000000 or getattr(source,'is_animated',False):abort(400)
            source.thumbnail((1600,2100))
            im=ImageOps.exif_transpose(source).convert('RGB')
            im.info.clear()
            buf=BytesIO()
            im.save(buf,'JPEG',quality=86,optimize=True)
            data=buf.getvalue()
    except (OSError,ValueError,Image.DecompressionBombError):abort(400)
    if len(data)>1200000:abort(413)
    return data

def register(app,current,admin,owner,row,rows,db,run,now,body,programs,tz):
    secret=app.secret_key.encode() if isinstance(app.secret_key,str) else app.secret_key
    key=HKDF(algorithm=hashes.SHA256(),length=32,salt=None,info=b'saiko-billing-v1').derive(secret)
    vault=Fernet(base64.urlsafe_b64encode(key))
    ticket=URLSafeTimedSerializer(secret,salt='saiko-transfer-quote-v1')

    def require_owner():
        if admin()['phone']!=owner:abort(403)

    @app.get('/api/admin/invitations')
    def invitations():
        require_owner()
        # Keep the qualifying receipt even if the student buys another course later.
        items=rows("""SELECT i.rowid id,h.name host,g.name guest,substr(i.host,-4) host_suffix,
            substr(i.guest,-4) guest_suffix,i.paid,l.accepted,l.rewarded,l.coins,l.days,l.course,
            l.applied,l.expires,t.id receipt,t.state,t.product,t.amount,t.created,t.reviewed,
            CASE WHEN t.id IS NOT NULL THEN t.payer=i.guest END own_payment,
            CASE WHEN i.paid=1 AND l.rewarded IS NULL THEN a.message END old_notice
            FROM friend_invites i JOIN users g ON g.phone=i.guest
            LEFT JOIN users h ON h.phone=i.host
            LEFT JOIN invite_history l ON l.guest=i.guest
            LEFT JOIN transfers t ON t.id=coalesce(l.receipt,(
                SELECT x.id FROM transfers x WHERE x.target=i.guest AND x.is_test=0
                AND x.product<>'premium' AND x.amount>0 AND x.days>0
                ORDER BY CASE WHEN x.state='approved' AND x.payer=x.target THEN 0
                    WHEN x.state='approved' THEN 1 WHEN x.state='pending' THEN 2 ELSE 3 END,
                    CASE WHEN x.state='approved' THEN x.id ELSE -x.id END LIMIT 1))
            LEFT JOIN alerts a ON a.phone=i.host AND a.tag='invite-'||t.id
            ORDER BY i.rowid DESC""")
        for item in items:
            for key in ('course','product'):
                item[key]=programs.get(item[key],item[key])
        return jsonify(items=items)

    def sandbox(u):
        return u['phone'] in ('qa-reel-f72af2a-1','qa-reel-f72af2a-2') and u['mentor']=='QA-f72af2a'

    def student():
        u=current()
        if u['role']!='user':abort(403)
        if session.get('admin') or u['phone'].startswith('qa-'):
            if session.get('admin')!=owner or not sandbox(u):abort(403)
        return u

    def default_prices():
        return {k:dict(amount=MONTHLY[k],days=30) for k in programs if k in MONTHLY}

    @app.get('/api/course-prices')
    def course_prices():
        # Do not read bank details or user records on the public route.
        rates=default_prices()
        saved=row("SELECT prices FROM transfer_settings WHERE id=1")
        if saved:
            for k,v in json.loads(saved['prices']).items():
                if k in rates:
                    rates[k]=dict(amount=v['amount'],days=v['days'])
        return jsonify(prices=rates)

    def settings():
        saved=row('SELECT * FROM transfer_settings WHERE id=1')
        if not saved:return dict(card='',recipient='',prices=default_prices(),revision=0)
        return dict(card=vault.decrypt(saved['card']).decode(),recipient=saved['recipient'],
                    prices=json.loads(saved['prices']),revision=saved['revision'])

    def checkout(u):
        cfg=settings()
        if sandbox(u):
            prices=default_prices()
            prices.update(cfg['prices'])
            return dict(card='',recipient='',prices=prices)
        return cfg

    def products(cfg):
        return dict(cfg['prices'],premium=dict(amount=benefits.PRICE,days=7))

    @app.route('/api/admin/transfers/settings',methods=['GET','POST'])
    def transfer_settings():
        require_owner()
        if request.method=='POST':
            d=body()
            card=re.sub(r'[ -]','',str(d.get('card','')))
            name=str(d.get('recipient','')).strip()
            prices=d.get('prices')
            if not re.fullmatch('[0-9]{16}',card) or not 2<=len(name)<=65:
                return jsonify(error='16 xonali karta raqami va qabul qiluvchi ismini kiriting.'),400
            if not isinstance(prices,dict):abort(400)
            clean={}
            for k,v in prices.items():
                if k not in programs or not isinstance(v,dict):abort(400)
                amount,days=v.get('amount'),v.get('days')
                if type(amount)!=int or not 1<=amount<=1000000000 or type(days)!=int or not 1<=days<=3650:
                    return jsonify(error='Har bir tanlangan kurs uchun narx va kunni kiriting.'),400
                clean[k]=dict(amount=amount,days=days)
            revision=d.get('revision')
            if type(revision)!=int:abort(400)
            args=(vault.encrypt(card.encode()),name,json.dumps(clean))
            if not revision:
                cur=run("INSERT OR IGNORE INTO transfer_settings VALUES(1,?,?,?,1)",*args)
            else:
                cur=run("""UPDATE transfer_settings SET card=?,recipient=?,prices=?,revision=revision+1
                           WHERE id=1 AND revision=?""",*args,revision)
            if not cur.rowcount:return jsonify(error='Sozlamalar o‘zgargan. Qayta oching.'),409
        return jsonify(**settings(),programs=programs)

    @app.post('/api/payments/test-expire')
    def expire_test_courses():
        u=student()
        if session.get('admin')!=owner or not sandbox(u):abort(403)
        phone=u['phone']
        con=db()
        con.execute('BEGIN IMMEDIATE')
        try:
            # Use normal expiry checks. Never accept a target account from the browser.
            account=row(ACCOUNT,phone)
            if not account or not sandbox(account) or account['role']!='user':abort(403)
            end=now()-1
            if not deadlines(account):
                con.execute("INSERT INTO course_access(phone,course) VALUES(?,'python')",(phone,))
            con.execute("UPDATE users SET access_end=? WHERE phone=?",(end,phone))
            con.execute("UPDATE course_terms SET expires=? WHERE phone=? AND expires>?",(end,phone,end))
            con.commit()
        except Exception:
            con.rollback()
            raise
        return jsonify(ok=True)

    @app.get('/api/payments')
    def payments():
        u=student()
        cfg=checkout(u)
        history=rows("""SELECT id,is_test,product,amount,days,created,state,reason,reviewed,expires,
          CASE WHEN payer=? THEN target ELSE NULL END target FROM transfers
          WHERE payer=? OR target=? ORDER BY id DESC LIMIT 50""",u['phone'],u['phone'],u['phone'])
        return jsonify(is_test=sandbox(u),ready=sandbox(u) or bool(cfg['card']),phone=u['phone'],prices=products(cfg),programs=programs,
                       deadlines=deadlines(u),premium=benefits.expiry(row,u['phone']),history=history)

    @app.post('/api/payments/quote')
    def transfer_quote():
        u=student()
        d=body()
        digits=re.sub(r'[ +()-]','',str(d.get('phone','')))
        if sandbox(u):
            p=d.get('phone')
            if p not in ('qa-reel-f72af2a-1','qa-reel-f72af2a-2'):abort(400)
        else:
            if len(digits)==9:digits='998'+digits
            if not re.fullmatch('[0-9]{8,15}',digits):return jsonify(error='Telefon raqamini tekshiring.'),400
            p='+'+digits
        choice=d.get('product')
        cfg=checkout(u)
        if (not sandbox(u) and not cfg['card']) or not isinstance(choice,str) or choice not in products(cfg):abort(400)
        other=row(ACCOUNT,p)
        if sandbox(u) and (not other or not sandbox(other)):
            return jsonify(error='Avval admin panelida ikkinchi sinov hisobini ham oching.'),400
        if not other or other['blocked'] or other['role']!='user':
            return jsonify(error='Bu raqam uchun to‘lov qilib bo‘lmaydi. Raqamni tekshiring.'),400
        if choice=='premium':
            if expired(other,now()):return jsonify(error='Avval kurs muddatini uzaytiring. Premium kursni ochmaydi.'),409
        elif deadlines(other).get(choice,False) is None:
            return jsonify(error='Bu kurs allaqachon muddatsiz ochiq.'),409
        terms=products(cfg)[choice]
        offer=dict(is_test=sandbox(u),payer=u['phone'],target=p,product=choice,last4=cfg['card'][-4:],**terms)
        return jsonify(**offer,card=cfg['card'],recipient=cfg['recipient'],token=ticket.dumps(offer))

    @app.post('/api/payments/receipt')
    def submit_transfer():
        u=student()
        if (request.content_length or 0)>3400000:abort(413)
        try:offer=ticket.loads(request.form.get('token',''),max_age=86400)
        except BadSignature:return jsonify(error='To‘lov ma’lumotlarini qayta oching.'),400
        if offer['payer']!=u['phone'] or offer.get('is_test',False)!=sandbox(u):abort(403)
        raw=receipt()
        digest='test-'+secrets.token_hex(20) if sandbox(u) else hashlib.sha256(raw).hexdigest()
        t=now()
        inserted=run("""INSERT OR IGNORE INTO transfers(payer,target,product,amount,days,last4,created,digest,picture,is_test)
          SELECT ?,?,?,?,?,?,?,?,?,? WHERE EXISTS(SELECT 1 FROM users WHERE phone=? AND role='user' AND blocked=0)
          AND (SELECT COUNT(*) FROM transfers WHERE payer=? AND created>?)<10""",
          u['phone'],offer['target'],offer['product'],offer['amount'],offer['days'],offer['last4'],t,digest,
          vault.encrypt(raw),int(sandbox(u)),offer['target'],u['phone'],t-3600)
        if not inserted.rowcount:
            return jsonify(error='Chek takrorlangan, ariza tekshiruvda yoki limitga yetdingiz. Tarixni tekshiring.'),409
        return jsonify(ok=True)

    @app.get('/api/admin/transfers/<int:ident>/receipt')
    def view_receipt(ident):
        require_owner()
        item=row('SELECT picture FROM transfers WHERE id=?',ident)
        if not item or not item['picture']:abort(404)
        return Response(vault.decrypt(item['picture']),mimetype='image/jpeg',headers={'Cache-Control':'private, no-store'})

    @app.get('/api/admin/transfers')
    def transfer_list():
        require_owner()
        status=request.args.get('state','pending')
        if status not in ('pending','approved','rejected','all'):abort(400)
        before=request.args.get('before',0,type=int)
        records=rows("""SELECT t.id,t.is_test,t.payer,t.target,t.created,t.state,t.product,t.amount,t.days,t.last4,
          t.reviewed,t.reason,t.expires,u.name, t.picture IS NOT NULL has_receipt FROM transfers t
          LEFT JOIN users u ON u.phone=t.target WHERE (?='all' OR t.state=?) AND (?=0 OR t.id<?)
          ORDER BY t.id DESC LIMIT 31""",status,status,before,before)
        day=datetime.now(tz).replace(hour=0,minute=0,second=0,microsecond=0)
        stats=rows("""SELECT product,count(*) n,sum(amount) total,
           sum(CASE WHEN reviewed>=? THEN amount ELSE 0 END) today,
           sum(CASE WHEN reviewed>=? THEN amount ELSE 0 END) month FROM transfers
           WHERE state='approved' AND is_test=0 GROUP BY product ORDER BY total DESC""",
           int(day.timestamp()),int(day.replace(day=1).timestamp()))
        return jsonify(items=records[:30],more=len(records)>30,stats=stats,programs=programs)

    @app.post('/api/admin/transfers/<int:ident>')
    def review_transfer(ident):
        require_owner()
        d=body()
        state=d.get('state')
        reason=str(d.get('reason','')).strip() if state=='rejected' else ''
        if state not in ('approved','rejected') or len(reason)>240 or (state=='rejected' and not reason):abort(400)
        if state=='approved' and d.get('verified') is not True:abort(400)
        con=db()
        con.execute('BEGIN IMMEDIATE')
        done=False
        try:
            item=row("SELECT * FROM transfers WHERE id=? AND state='pending'",ident)
            if not item:return jsonify(error='Bu chek avval ko‘rib chiqilgan.'),409
            p=item['target']
            course=item['product']
            t=now()
            end=None
            if state=='approved':
                user=row(ACCOUNT,p)
                if not user or sandbox(user)!=bool(item['is_test']) or user['blocked'] or user['role']!='user' or d.get('target')!=p:
                    return jsonify(error='Hisob o‘zgargan yoki bloklangan. Arizani qayta tekshiring.'),409
                if course=='premium':
                    benefits.grant(con,p,t)
                    end=benefits.expiry(row,p)
                    con.execute("""INSERT INTO pass_orders(ref,phone,source,created,state,paid)
                        VALUES(?,?,?,?,'paid',?)""",('receipt-'+str(ident),p,'test' if item['is_test'] else 'receipt',item['created'],t))
                else:
                    ends=deadlines(user)
                    if course not in programs or ends.get(course,False) is None:
                        return jsonify(error='Kurs muddatsiz ochiq yoki topilmadi.'),409
                    end=max(t,ends.get(course) or 0,user.get('access_start') or 0)+DAY*item['days']
                    if not item['is_test'] and item['amount']>0:
                        credit=row("SELECT days FROM invite_credit WHERE phone=?",p)
                        if credit:
                            end+=DAY*credit['days']
                            con.execute("""UPDATE invite_history SET course=?,applied=?,expires=?
                                WHERE rewarded IS NOT NULL AND applied IS NULL AND guest IN
                                (SELECT guest FROM friend_invites WHERE host=?)""",(course,t,end,p))
                            con.execute("DELETE FROM invite_credit WHERE phone=?",(p,))
                        reward_invitation(con,row,item,t,programs)
                    con.execute("INSERT OR IGNORE INTO course_access(phone,course) VALUES(?,?)",(p,course))
                    con.execute("""INSERT INTO course_terms(phone,course,expires) VALUES(?,?,?)
                        ON CONFLICT(phone,course) DO UPDATE SET expires=excluded.expires""",(p,course,end))
            con.execute("""UPDATE transfers SET state=?,reviewed=?,reason=?,expires=? WHERE id=?""",
                        (state,t,reason,end,ident))
            title=programs.get(course,'Premium')
            for contact in {item['payer'],p}-{None}:
                message=('Sinov · ' if item['is_test'] else '')+title+' · '+('To‘lov tasdiqlandi' if state=='approved' else 'Chek rad etildi: '+reason)
                con.execute("INSERT OR IGNORE INTO alerts(phone,message,created,tag) VALUES(?,?,?,?)",
                            (contact,message,t,'receipt-'+str(ident)))
            con.commit()
            done=True
            return jsonify(ok=True,expires=end)
        finally:
            if not done:con.rollback()

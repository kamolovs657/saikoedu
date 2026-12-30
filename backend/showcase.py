import market
from medal_lab import catalog as collection, PHOENIX
import json, time
from benefits import expiry
import re
from io import BytesIO
from flask import request, session, jsonify, abort, Response
from PIL import Image, ImageOps

SCHEMA = """
CREATE TABLE IF NOT EXISTS profile_work(
 id INTEGER PRIMARY KEY AUTOINCREMENT,phone TEXT NOT NULL REFERENCES users(phone) ON UPDATE CASCADE ON DELETE CASCADE,
 title TEXT NOT NULL,link TEXT NOT NULL,picture BLOB);
CREATE INDEX IF NOT EXISTS works_phone ON profile_work(phone);
CREATE TABLE IF NOT EXISTS showcase (
 phone TEXT PRIMARY KEY REFERENCES users(phone) ON UPDATE CASCADE ON DELETE CASCADE,
 details TEXT NOT NULL, frame BLOB, portrait BLOB, revision INTEGER NOT NULL DEFAULT 1);
"""
DEFAULT = dict(color='#92caff', banner=0, ring=0, title='', bio='', specialty='', goal='')


def convert(file, frame):
    try:
        with Image.open(file.stream) as src:
            if src.format not in ('PNG','JPEG','WEBP') or src.width*src.height > 12000000:
                abort(400)
            img = ImageOps.fit(ImageOps.exif_transpose(src).convert('RGBA'), (320,320))
            if frame:
                # Feather near-white JPEG edges, preserve existing alpha.
                img.putdata([(r,g,b, min(a, max(0, (242-min(r,g,b))*9)))
                             for r,g,b,a in img.getdata()])
                if not img.getbbox():
                    abort(400)
            out = BytesIO()
            img.save(out, 'WEBP', quality=88)
            return out.getvalue()
    except (ValueError, OSError, Image.DecompressionBombError):
        abort(400)


def register(app, current, row, run, owner, rows):
    def target(key):
        actor = current()
        if key == 'self':
            qa=(session.get('admin')==owner and actor['phone'] in ('qa-reel-f72af2a-1','qa-reel-f72af2a-2')
                and actor.get('mentor')=='QA-f72af2a' and actor['role']=='user')
            if (session.get('admin') and not qa) or (actor['role']!='user' and actor['phone']!=owner):
                abort(403)
            return actor['phone']
        if key == 'creator':
            if not row("SELECT 1 FROM users WHERE phone=? AND role='admin' AND blocked=0", owner):
                abort(404)
            return owner
        if not key.startswith('@'):
            abort(404)
        person = row("""SELECT p.phone FROM portfolios p JOIN users u ON p.phone=u.phone
                     WHERE p.handle=? AND p.visible=1 AND u.blocked=0 AND u.role='user'""",key[1:])
        if not person:
            abort(404)
        return person['phone']

    @app.get('/api/showcase/<key>/certificate/<int:cid>')
    def profile_certificate(key,cid):
        data=row("SELECT picture FROM profile_work WHERE id=? AND phone=?",cid,target(key))
        if not data or not data['picture']:abort(404)
        return Response(data['picture'],mimetype='image/webp')

    @app.post('/api/profile-work')
    def profile_work():
        p=target('self')
        if request.form.get('remove'):
            run('DELETE FROM profile_work WHERE phone=? AND id=?',p,request.form.get('remove',type=int))
            return jsonify(ok=True)
        title=request.form.get('title','').strip()
        link=request.form.get('link','').strip()
        picture=None
        if not 1<=len(title)<=75:abort(400)
        if link:
            if len(link)>500 or not re.fullmatch(r'https://[a-zA-Z0-9.-]+(?:[/?#][^\s]*)?',link):abort(400)
        else:
            if 'file' not in request.files or (request.content_length or 0)>3200000:abort(400)
            try:
                with Image.open(request.files['file'].stream) as img:
                    if img.format not in ('JPEG','PNG','WEBP') or img.width*img.height>12000000:abort(400)
                    img.thumbnail((1600,1600))
                    out=BytesIO()
                    ImageOps.exif_transpose(img).save(out,'WEBP',quality=85)
                    picture=out.getvalue()
                    if len(picture)>900000:abort(413)
            except (ValueError,OSError,Image.DecompressionBombError):abort(400)
        cap=30 if p==owner or expiry(row,p)>time.time() else 3
        if not run("""INSERT INTO profile_work(phone,title,link,picture) SELECT ?,?,?,?
           WHERE (SELECT count(*) FROM profile_work WHERE phone=?)<?""",p,title,link,picture,p,cap).rowcount:
            return jsonify(error='Joy tugadi. Avval biror ishni olib tashlang.'),409
        return jsonify(ok=True)

    @app.get('/api/showcase/<key>/<kind>')
    def showcase_image(key, kind):
        if kind in ('avatar','cover') and target(key)==owner:
            item=row(f'SELECT {kind} AS picture FROM admin_cards WHERE phone=?',owner)
            if not item or not item['picture']:abort(404)
            return Response(item['picture'],mimetype='image/webp')
        if kind not in ('frame','portrait'):
            abort(404)
        item = row(f'SELECT {kind} AS picture FROM showcase WHERE phone=?', target(key))
        if not item or not item['picture']:
            abort(404)
        return Response(item['picture'], mimetype='image/webp')

    @app.route('/api/showcase/<key>', methods=['GET','POST'])
    def showcase(key):
        phone = target(key)
        creator = phone == owner and bool(row("SELECT 1 FROM users WHERE phone=? AND role='admin' AND blocked=0",owner))
        if request.method == 'POST' and key != 'self':
            abort(403)
        premium=creator or expiry(row,phone)>time.time()
        balance=row(f"""SELECT COALESCE(SUM(delta),0) total, {market.ACTIVE} worn
            FROM points WHERE phone=?""",phone,phone)
        balance['look']=market.creator_look(rows,phone) if creator else market.look(balance['worn'])
        identity={}
        if creator:
            card=row('SELECT details,revision,avatar IS NOT NULL avatar,cover IS NOT NULL cover FROM admin_cards WHERE phone=?',owner)
            if card:
                details=json.loads(card.pop('details'))
                identity={**card,**{k:details.get(k,'') for k in ('name','handle','bio','skills','github','website','theme','frame','tone')}}
        catalog=collection(rows,phone,creator)
        unlocked=[m['id'] for m in catalog if m['unlocked']]
        tier=min(5,max((m['level'] for m in catalog if m['unlocked']),default=0))
        saved=row("""SELECT details,revision,frame IS NOT NULL frame,portrait IS NOT NULL portrait
                     FROM showcase WHERE phone=?""",phone) or {'revision':0}
        previous=json.loads(saved.pop('details','{}'))
        if request.method == 'POST':
            if (request.content_length or 0)>7000000:
                abort(413)
            form = request.form
            data = {k:form.get(k,'').strip() for k in ('color','title','bio')}
            if not re.fullmatch('#[0-9a-fA-F]{6}',data['color']) or len(data['title'])>28 or len(data['bio'])>200:
                abort(400)
            if not creator and ('yaratuvchi' in data['title'].casefold() or data['bio']):
                abort(400)
            for key_name,limit in [('specialty',48),('goal',110)]:
                value=form.get(key_name,'').strip()
                if len(value)>limit:abort(400)
                data[key_name]=value
            effect=form.get('effect','gold')
            if effect not in ('gold','aurora','ocean','still'):abort(400)
            if not premium and effect!='gold':abort(403)
            data['effect']=effect if premium else previous.get('effect','gold')
            for k,limit in [('banner',10),('ring',6)]:
                data[k]=form.get(k,type=int)
                if data[k] not in range(limit):
                    abort(400)
            ids=form.getlist('pins')
            if len(ids)>6 or len(set(ids))!=len(ids) or any(i not in map(str,unlocked) for i in ids):
                abort(400)
            data['pins']=list(map(int,ids))
            data['edition']=2
            changes={}
            for kind in ('frame','portrait'):
                if kind in request.files or form.get('clear_'+kind):
                    if kind=='portrait' and not creator:
                        abort(403)
                    changes[kind]=convert(request.files[kind],kind=='frame') if kind in request.files else None
            rev=form.get('revision',type=int)
            if rev==0:
                result=run('INSERT OR IGNORE INTO showcase(phone,details,frame,portrait) VALUES(?,?,?,?)',
                           phone,json.dumps(data),changes.get('frame'),changes.get('portrait'))
            else:
                fields=['details=?','revision=revision+1']+[k+'=?' for k in changes]
                result=run('UPDATE showcase SET '+','.join(fields)+' WHERE phone=? AND revision=?',
                           json.dumps(data),*changes.values(),phone,rev)
            if not result.rowcount:
                return jsonify(error='Profil o‘zgargan. Sahifani yangilang.'),409
            return response(data,rev+1,changes,saved,creator,balance,identity,unlocked,catalog,tier,key,phone,premium)
        data={**DEFAULT,**previous}
        return response(data,saved['revision'],{},saved,creator,balance,identity,unlocked,catalog,tier,key,phone,premium)

    def response(data,revision,changes,saved,creator,balance,identity,unlocked,catalog,tier,key,phone,premium):
        if not creator:
            data['birth_date']=row('SELECT birth_date FROM users WHERE phone=?',phone)['birth_date']
        if not premium:data['effect']='gold'
        saved['revision']=revision
        for kind,blob in changes.items():
            saved[kind]=bool(blob)
        # Old automatic medals have different meanings. Preserve custom profile settings.
        initial=sorted(unlocked,key=lambda i:(catalog[i]['level'],i),reverse=True)
        pins=data.get('pins',[]) if data.pop('edition',0)==2 else initial
        data['pins']=([PHOENIX] if creator else [])+[i for i in pins if i in unlocked and i!=PHOENIX]
        data['pins']=data['pins'][:6]
        public={m['id']:m for m in catalog if key=='self' or creator or m['id'] in data['pins']}
        work=rows("SELECT id,title,link FROM profile_work WHERE phone=? ORDER BY id DESC",phone)
        return jsonify(**data,**saved,work=work,premium=premium,reputation=sum(m['reputation'] for m in catalog if m['unlocked']),creator=creator,coins=balance['total'],equipped=balance['look'],ornament=balance['look'].get('ornament'),identity=identity,
                       catalog=public,tier=tier,total=len(unlocked),
                       unlocked=unlocked if key=='self' or creator else data['pins'])

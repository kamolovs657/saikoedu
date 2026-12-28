import studio
"""Member profiles. Never expose the private administrator card."""
import json
import re
from io import BytesIO
from flask import request, session, jsonify, abort, Response
from PIL import Image, ImageOps

SCHEMA = """
CREATE TABLE IF NOT EXISTS showcase (
 phone TEXT PRIMARY KEY REFERENCES users(phone) ON UPDATE CASCADE ON DELETE CASCADE,
 details TEXT NOT NULL, frame BLOB, portrait BLOB, revision INTEGER NOT NULL DEFAULT 1);
"""
GOALS = (1, 25, 50, 100, 250, 500, 750, 1000, 1500, 2500, 5000, 10000)
DEFAULT = dict(color='#92caff', banner=0, ring=0, title='', bio='')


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
            if session.get('admin') or actor['role'] != 'user' and actor['phone'] != owner:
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

    @app.get('/api/showcase/<key>/<kind>')
    def showcase_image(key, kind):
        if kind not in ('frame','portrait'):
            abort(404)
        item = row(f'SELECT {kind} AS picture FROM showcase WHERE phone=?', target(key))
        if not item or not item['picture']:
            abort(404)
        return Response(item['picture'], mimetype='image/webp')

    @app.route('/api/showcase/<key>', methods=['GET','POST'])
    def showcase(key):
        phone = target(key)
        creator = phone == owner
        if request.method == 'POST' and key != 'self':
            abort(403)
        # One aggregate per card, never one query per medal or leaderboard row.
        columns = ','.join(f'COUNT(CASE WHEN earned>={g} THEN 1 END) n{i}' for i,g in enumerate(GOALS))
        counts = row(f"""WITH scores AS (
            SELECT u.phone,COALESCE(SUM(CASE WHEN delta>0 THEN delta ELSE 0 END),0) earned
            FROM users u LEFT JOIN points p ON p.phone=u.phone WHERE u.role='user' AND u.blocked=0
            GROUP BY u.phone)
            SELECT COUNT(*) total, MAX(CASE WHEN phone=? THEN earned END) mine,
            (SELECT COALESCE(SUM(delta),0) FROM points WHERE phone=?) balance,
            {columns} FROM scores""",phone,phone)
        earned = counts['mine'] or 0
        unlocked = [i for i,g in enumerate(GOALS) if creator or earned>=g]
        saved=row("""SELECT details,revision,frame IS NOT NULL frame,portrait IS NOT NULL portrait
                     FROM showcase WHERE phone=?""",phone) or {'revision':0}
        previous=json.loads(saved.pop('details','{}'))
        catalog=[]
        if key=='self' or any(i>=len(GOALS) for i in previous.get('pins',[])):
            catalog=studio.medals(rows,phone,creator=creator)
        tier=max(unlocked,default=0)//2
        unlocked.extend(i for i,m in enumerate(catalog,len(GOALS)) if m['value']>=m['goal'])
        if request.method == 'POST':
            if (request.content_length or 0)>7000000:
                abort(413)
            form = request.form
            data = {k:form.get(k,'').strip() for k in ('color','title','bio')}
            if not re.fullmatch('#[0-9a-fA-F]{6}',data['color']) or len(data['title'])>28 or len(data['bio'])>200:
                abort(400)
            if not creator and ('yaratuvchi' in data['title'].casefold() or data['bio']):
                abort(400)
            for k,limit in [('banner',10),('ring',6)]:
                data[k]=form.get(k,type=int)
                if data[k] not in range(limit):
                    abort(400)
            ids=form.getlist('pins')
            if len(ids)>6 or len(set(ids))!=len(ids) or any(i not in map(str,unlocked) for i in ids):
                abort(400)
            data['pins']=list(map(int,ids))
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
            return response(data,rev+1,changes,saved,creator,counts,earned,unlocked,catalog,tier,key)
        data={**DEFAULT,**previous}
        return response(data,saved['revision'],{},saved,creator,counts,earned,unlocked,catalog,tier,key)

    def response(data,revision,changes,saved,creator,counts,earned,unlocked,catalog,tier,key):
        saved['revision']=revision
        for kind,blob in changes.items():
            saved[kind]=bool(blob)
        data['pins']=[i for i in data.get('pins',[i for i in unlocked[::-1] if i<len(GOALS)][:6]) if i in unlocked]
        return jsonify(**data,**saved,creator=creator,coins=counts['balance'],earned=earned,
                       catalog={i:{k:m[k] for k in ('name','condition','goal','percent','rarity')}
                                for i,m in enumerate(catalog,len(GOALS)) if key=='self' or i in data['pins']},
                       tier=tier, unlocked=unlocked if key=='self' else data['pins'],goals=GOALS,
                       rates=[round(counts[f'n{i}']*100/counts['total'],2) if counts['total'] else None
                              for i in range(len(GOALS))])

"""Admin-only identity. Independent from login, student profiles and grading."""
from io import BytesIO
import json
import market
import re
from urllib.parse import urlsplit

from flask import Response, abort, jsonify, request
from PIL import Image, ImageOps

SCHEMA = """
CREATE TABLE IF NOT EXISTS admin_cards(
 phone TEXT PRIMARY KEY REFERENCES users(phone) ON DELETE CASCADE ON UPDATE CASCADE,
 details TEXT NOT NULL, avatar BLOB, cover BLOB, revision INTEGER NOT NULL DEFAULT 1);
"""
DEFAULTS = dict(name='', handle='', bio='', skills='', github='', website='',
                theme='gold', frame='orbit', tone='match')


def read_details(form):
    result = {}
    for field, limit in dict(name=50, handle=30, bio=360, skills=140, github=300, website=300).items():
        value = form.get(field, '').strip()
        if len(value)>limit or (field=='name' and not value):
            abort(400)
        if field=='handle' and value and not re.fullmatch('[a-zA-Z0-9_]{3,30}',value):
            abort(400)
        if field in ('github','website') and value:
            try:
                url=urlsplit(value)
                if (url.scheme!='https' or not url.hostname or url.username is not None
                    or re.search(r'[\s\\]', value) or (field=='github' and url.hostname not in ('github.com','www.github.com'))):
                    abort(400)
                _=url.port
            except ValueError:
                abort(400)
        result[field]=value
    for key,options in [('theme',('gold','ice','jade','violet')),
                        ('frame',('orbit','double','quiet')),
                        ('tone',('match','white','sky','pink','mint'))]:
        value=form.get(key,DEFAULTS[key])
        if value not in options:abort(400)
        result[key]=value
    return json.dumps(result,ensure_ascii=False)


def picture(upload,kind):
    data=upload.stream.read(3*1024*1024+1)
    if len(data)>3*1024*1024:abort(413)
    try:
        with Image.open(BytesIO(data),formats=('PNG','JPEG','WEBP')) as source:
            if source.width*source.height>16000000:abort(400)
            size=(480,480) if kind=='avatar' else (1440,480)
            image=ImageOps.fit(ImageOps.exif_transpose(source).convert('RGB'),size,method=Image.Resampling.LANCZOS)
            image.info.clear()
            out=BytesIO()
            image.save(out,format='WEBP',quality=86)
            return out.getvalue()
    except (ValueError,OSError,Image.DecompressionBombError):
        abort(400)


def register(app,admin,row,run,owner=None,rows=None):
    @app.get('/api/admin/card/<kind>')
    def admin_picture(kind):
        phone=admin()['phone']
        if kind not in ('avatar','cover'):abort(404)
        item=row(f'SELECT {kind} AS image FROM admin_cards WHERE phone=?',phone)
        if not item or not item['image']:abort(404)
        return Response(item['image'],mimetype='image/webp',headers={'Cache-Control':'private, no-store'})

    @app.route('/api/admin/card',methods=['GET','POST'])
    def admin_card():
        actor=admin()
        phone=actor['phone']
        if request.method=='POST':
            if (request.content_length or 0)>4*1024*1024:abort(413)
            form=request.form
            details=read_details(form)
            revision=form.get('revision',type=int)
            if revision is None or revision<0:abort(400)
            changes={}
            for kind in ('avatar','cover'):
                if kind in request.files:
                    changes[kind]=picture(request.files[kind],kind)
                elif form.get('clear_'+kind)=='1':
                    changes[kind]=None
            if revision==0:
                cursor=run('INSERT OR IGNORE INTO admin_cards(phone,details,avatar,cover) VALUES(?,?,?,?)',
                           phone,details,changes.get('avatar'),changes.get('cover'))
            else:
                updates=['details=?','revision=revision+1']+[k+'=?' for k in changes]
                cursor=run('UPDATE admin_cards SET '+','.join(updates)+' WHERE phone=? AND revision=?',
                           details,*changes.values(),phone,revision)
            if not cursor.rowcount:
                return jsonify(error='Profil boshqa oynada yangilandi. Sahifani yangilab qayta urinib ko‘ring.'),409
        card=row('SELECT details,revision,avatar IS NOT NULL avatar,cover IS NOT NULL cover FROM admin_cards WHERE phone=?',phone)
        equipped = market.creator_look(rows,phone) if phone==owner else {}
        if not card:
            return jsonify(equipped=equipped,**{**DEFAULTS,'name':actor.get('name') or 'Admin'},revision=0,avatar=False,cover=False)
        return jsonify(equipped=equipped,**json.loads(card.pop('details')),**card)

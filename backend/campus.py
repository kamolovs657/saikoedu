"""Opt-in portfolios, cohort feed and private learner tools."""
import re
import market
from flask import request,session,abort,jsonify

SCHEMA="""
CREATE TABLE IF NOT EXISTS portfolios(
 phone TEXT PRIMARY KEY REFERENCES users(phone) ON UPDATE CASCADE ON DELETE CASCADE,
 handle TEXT UNIQUE NOT NULL, nickname TEXT, bio TEXT, skills TEXT, github TEXT, site TEXT, visible INTEGER DEFAULT 0);
CREATE TABLE IF NOT EXISTS profile_options(
 phone TEXT PRIMARY KEY REFERENCES portfolios(phone) ON UPDATE CASCADE ON DELETE CASCADE,
 study INTEGER DEFAULT 0, languages TEXT DEFAULT '', avatar BLOB, cover BLOB);
CREATE TABLE IF NOT EXISTS entries(
 id INTEGER PRIMARY KEY AUTOINCREMENT, author TEXT REFERENCES portfolios(phone) ON UPDATE CASCADE ON DELETE CASCADE,
 parent INTEGER REFERENCES entries(id) ON DELETE CASCADE, title TEXT, content TEXT, code TEXT, repo TEXT, demo TEXT, created INTEGER);
CREATE TABLE IF NOT EXISTS entry_details(
 entry INTEGER PRIMARY KEY REFERENCES entries(id) ON DELETE CASCADE,
 category TEXT, stack TEXT, picture BLOB);
CREATE INDEX IF NOT EXISTS entry_author ON entries(author,created);
CREATE TABLE IF NOT EXISTS reactions(
 actor TEXT REFERENCES users(phone) ON UPDATE CASCADE ON DELETE CASCADE,
 entry INTEGER REFERENCES entries(id) ON DELETE CASCADE, kind TEXT, PRIMARY KEY(actor,entry,kind));
CREATE TABLE IF NOT EXISTS follows(
 actor TEXT REFERENCES users(phone) ON UPDATE CASCADE ON DELETE CASCADE,
 target TEXT REFERENCES portfolios(phone) ON UPDATE CASCADE ON DELETE CASCADE,PRIMARY KEY(actor,target));
CREATE TABLE IF NOT EXISTS notebook(
 phone TEXT REFERENCES users(phone) ON UPDATE CASCADE ON DELETE CASCADE,
 topic TEXT, memo TEXT, revision INTEGER, PRIMARY KEY(phone,topic));
CREATE TABLE IF NOT EXISTS note_stars(
 phone TEXT,topic TEXT,PRIMARY KEY(phone,topic),FOREIGN KEY(phone,topic) REFERENCES notebook(phone,topic) ON UPDATE CASCADE ON DELETE CASCADE);
CREATE TABLE IF NOT EXISTS mistakes(
 phone TEXT REFERENCES users(phone) ON UPDATE CASCADE ON DELETE CASCADE,
 topic TEXT, questions TEXT, PRIMARY KEY(phone,topic));
CREATE TABLE IF NOT EXISTS mentoring(
 id INTEGER PRIMARY KEY AUTOINCREMENT, student TEXT REFERENCES users(phone) ON UPDATE CASCADE ON DELETE CASCADE,
 teacher INTEGER, content TEXT, created INTEGER, seen INTEGER DEFAULT 0);
CREATE TABLE IF NOT EXISTS chat_files(id INTEGER PRIMARY KEY REFERENCES mentoring(id) ON DELETE CASCADE,filename TEXT,content BLOB);
CREATE INDEX IF NOT EXISTS inbox_student ON mentoring(student,id);
"""
import reels
import studio
import channel
import admin_card
SCHEMA+=admin_card.SCHEMA
SCHEMA+=channel.SCHEMA
SCHEMA+=reels.SCHEMA+studio.SCHEMA

def register(app,current,require_admin,body,run,rows,row,now,db,notify,level_xp,programs,owner=None):
    def learner():
        u=current()
        if u['role']!='user' or (session.get('admin') and not (u['phone'] in ('qa-reel-f72af2a-1','qa-reel-f72af2a-2') and u['mentor']=='QA-f72af2a')):abort(403)
        return u['phone']
    reels.register(app,learner,require_admin,body,run,rows,row,now,db)
    studio.register(app,learner,require_admin,body,run,rows,row,now,db)
    channel.register(app,learner,require_admin,body,run,rows,row,now,db)
    admin_card.register(app,require_admin,row,run,owner,rows)
    def field(d,key,size=2000):
        val=d.get(key,'')
        if not isinstance(val,str) or len(val)>size:abort(400)
        return val.strip()
    def link(d,key):
        url=field(d,key,400)
        if url and not re.fullmatch(r'https://[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}(/[^\s]*)?',url):abort(400)
        if key in ('github','repo') and url and not url.startswith('https://github.com/'):abort(400)
        return url
    def feed(p,handle='',query='',mode='all',offset=0):
        # Never return internal keys or private profile fields.
        result=rows("""SELECT e.id,e.title,e.content,length(e.code)>0 code,length(e.code)>0 extended,e.repo,e.demo,e.created,p.handle,p.nickname,d.category,d.stack,d.picture IS NOT NULL picture,
          (e.author=?) mine,(SELECT count(*) FROM reactions WHERE entry=e.id AND kind='like') likes,
          EXISTS(SELECT 1 FROM reactions WHERE actor=? AND entry=e.id AND kind='like') liked,
          EXISTS(SELECT 1 FROM reactions WHERE actor=? AND entry=e.id AND kind='save') saved,
          EXISTS(SELECT 1 FROM follows WHERE actor=? AND target=e.author) following
          FROM entries e LEFT JOIN entry_details d ON e.id=d.entry JOIN portfolios p ON e.author=p.phone JOIN users u ON u.phone=p.phone
          WHERE p.visible=1 AND u.blocked=0 AND e.parent IS NULL AND (?='' OR p.handle=?)
          AND instr(lower(e.title||' '||e.content||' '||p.handle||' '||p.nickname),lower(?))>0
          AND (?!='mine' OR e.author=?) AND (?!='saved' OR saved=1)
          AND (?!='show' OR length(e.code)>0 OR length(e.repo)>0 OR length(e.demo)>0 OR d.picture IS NOT NULL OR length(d.category)>0 OR length(d.stack)>0)
          ORDER BY CASE WHEN ?='show' THEN likes ELSE 0 END DESC,e.id DESC LIMIT 40 OFFSET ?""",p,p,p,p,handle,handle,query,mode,p,mode,mode,mode,offset)
        if result and p:
            ids=','.join(str(r['id']) for r in result)
            replies=rows("""SELECT e.id,e.parent,p.nickname,e.content,e.author=? mine FROM entries e
                JOIN portfolios p ON p.phone=e.author JOIN users u ON u.phone=p.phone
                WHERE p.visible=1 AND u.blocked=0 AND e.parent IN ("""+ids+") ORDER BY e.id DESC LIMIT 200",p)
            for r in result:r['replies']=[a for a in replies if a['parent']==r['id']][::-1]
        return result
    @app.get('/api/gallery/<int:eid>')
    def gallery_project(eid):
        item=row("""SELECT e.id,e.title,e.content,e.code,e.repo,e.demo,e.created,p.handle,p.nickname,
            d.category,d.stack,d.picture IS NOT NULL picture
            FROM entries e JOIN portfolios p ON e.author=p.phone JOIN users u ON p.phone=u.phone
            LEFT JOIN entry_details d ON d.entry=e.id
            WHERE e.id=? AND e.parent IS NULL AND p.visible=1 AND u.blocked=0""",eid)
        if not item:abort(404)
        return jsonify(item=item)

    @app.get('/api/project-image/<int:eid>')
    def picture(eid):
        from flask import Response
        r=row("""SELECT d.picture FROM entry_details d JOIN entries e ON e.id=d.entry
            JOIN portfolios p ON p.phone=e.author JOIN users u ON p.phone=u.phone
            WHERE d.entry=? AND p.visible=1 AND u.blocked=0""",eid)
        if not r or not r['picture']:abort(404)
        return Response(r['picture'],mimetype='image/webp')
    @app.get('/api/portfolio/<handle>/image/<kind>')
    def profile_image(handle,kind):
        from flask import send_file
        from io import BytesIO
        if kind not in ('cover','avatar'):abort(404)
        f=row(f"""SELECT o.{kind} image FROM portfolios p JOIN profile_options o ON o.phone=p.phone
            JOIN users u ON u.phone=p.phone WHERE p.handle=? AND p.visible=1 AND u.blocked=0""",handle)
        if not f or not f['image']:abort(404)
        response=send_file(BytesIO(f['image']),mimetype='image/webp')
        response.headers['Cache-Control']='no-store'
        return response

    @app.post('/api/profile-image')
    def upload_profile_image():
        from io import BytesIO
        from PIL import Image,ImageOps
        p=learner()
        kind=request.form.get('kind')
        if kind not in ('avatar','cover'):abort(400)
        if not row('SELECT 1 FROM portfolios WHERE phone=?',p):abort(409)
        blob=None
        if request.form.get('clear')!='1':
            f=request.files.get('image')
            if not f:abort(400)
            content=f.stream.read(3145729)
            if len(content)>3145728:return jsonify(error='Rasm 3 MB dan oshmasin.'),400
            try:
                with Image.open(BytesIO(content),formats=('PNG','WEBP','JPEG')) as im:
                    if im.width*im.height>16000000:abort(400)
                    pic=ImageOps.fit(ImageOps.exif_transpose(im).convert('RGB'),(1000,325) if kind=='cover' else (260,260))
                    out=BytesIO()
                    pic.save(out,format='WEBP',quality=83)
                    blob=out.getvalue()
            except (ValueError,OSError,Image.DecompressionBombError):abort(400)
        run(f'INSERT INTO profile_options(phone,{kind}) VALUES(?,?) ON CONFLICT(phone) DO UPDATE SET {kind}=excluded.{kind}',p,blob)
        return jsonify(ok=True)

    @app.get('/api/portfolio/<handle>')
    def public_profile(handle):
        handle=handle.lower()
        profile=row(f"""SELECT p.phone,p.handle,p.nickname,p.bio,p.skills,p.github,p.site,o.languages,o.study,
          {market.PROFILE_ACTIVE} worn,
          o.avatar IS NOT NULL avatar,o.cover IS NOT NULL cover,
          (SELECT count(*) FROM follows WHERE target=p.phone) followers,
          (SELECT count(*) FROM follows WHERE actor=p.phone) following
          FROM portfolios p JOIN users u ON u.phone=p.phone LEFT JOIN profile_options o ON o.phone=p.phone
          WHERE p.handle=? AND p.visible=1 AND u.blocked=0""",handle)
        if not profile:abort(404)
        profile['equipped']=market.look(profile.pop('worn'))
        p=profile.pop('phone')
        if profile.pop('study'):
            stats=row("""SELECT coalesce((SELECT sum(delta) FROM points WHERE phone=?),0) xp,
                (SELECT count(*) FROM topic_state WHERE phone=? AND done=1) done,
                (SELECT count(*) FROM submissions WHERE phone=? AND status='approved') works""",p,p,p)
            profile['level']=max(1,stats.pop('xp')//level_xp+1)
            profile['achievements']=stats
            profile['courses']=[programs[r['course']] for r in rows('SELECT course FROM course_access WHERE phone=?',p) if r['course'] in programs]
            profile['awards']=[dict(title=programs.get(r['course'],r['course']),serial=r['serial']) for r in rows("SELECT course,serial FROM graduation WHERE phone=? AND status='issued'",p)]
            profile['awards'].extend(rows("SELECT title,serial,completed,total FROM section_awards WHERE phone=? ORDER BY issued DESC",p))
        profile['projects']=project_count(p);profile['color']=(row('SELECT color FROM profile_paint WHERE phone=?',p) or {}).get('color')
        if profile:profile["outfit"]=studio.outfit(rows,p)
        return jsonify(profile=profile,items=feed('',handle,offset=max(0,request.args.get('offset',0,type=int))))

    def project_count(p):
        return row("""SELECT count(*) n FROM entries e LEFT JOIN entry_details d ON d.entry=e.id
            WHERE e.author=? AND e.parent IS NULL AND (length(e.code)>0 OR length(e.repo)>0 OR length(e.demo)>0 OR d.picture IS NOT NULL OR length(d.category)>0 OR length(d.stack)>0)""",p)['n']

    @app.get('/api/my-card')
    def my_card():
        p=learner()
        profile=row("""SELECT nickname,handle,bio,skills,github,site,visible,languages,study,
           avatar IS NOT NULL avatar,cover IS NOT NULL cover,
           (SELECT count(*) FROM follows WHERE target=?) followers,
           (SELECT count(*) FROM follows WHERE actor=?) following
           FROM portfolios LEFT JOIN profile_options USING(phone) WHERE phone=?""",p,p,p)
        if profile:profile['projects']=project_count(p);profile['color']=(row('SELECT color FROM profile_paint WHERE phone=?',p) or {}).get('color')
        if profile:profile["outfit"]=studio.outfit(rows,p)
        return jsonify(profile=profile)

    @app.get('/api/my-card/image/<kind>')
    def own_image(kind):
        from flask import Response
        if kind not in ('avatar','cover'):abort(404)
        r=row(f'SELECT {kind} picture FROM profile_options WHERE phone=?',learner())
        if not r or not r['picture']:abort(404)
        return Response(r['picture'],mimetype='image/webp')

    @app.get('/api/my-circle/<kind>')
    def my_circle(kind):
        p=learner()
        if kind not in ('followers','following'):abort(404)
        who,other=('actor','target') if kind=='following' else ('target','actor')
        return jsonify(items=rows(f"""SELECT p.handle,p.nickname,o.avatar IS NOT NULL avatar
            FROM follows f JOIN portfolios p ON p.phone=f.{other}
            JOIN users u ON u.phone=p.phone LEFT JOIN profile_options o ON o.phone=p.phone
            WHERE f.{who}=? AND p.visible=1 AND u.blocked=0 ORDER BY p.nickname""",p))

    @app.route('/api/connections/<handle>',methods=['GET','POST'])
    def connections(handle):
        actor=learner()
        owner=row('SELECT p.phone FROM portfolios p JOIN users u ON u.phone=p.phone WHERE handle=? AND visible=1 AND u.blocked=0',handle)
        if not owner:abort(404)
        target=owner['phone']
        if request.method=='POST':
            if actor==target:abort(400)
            if body().get('follow') is True:run('INSERT OR IGNORE INTO follows VALUES(?,?)',actor,target)
            else:run('DELETE FROM follows WHERE actor=? AND target=?',actor,target)
        return jsonify(me=actor==target,following=bool(row('SELECT 1 FROM follows WHERE actor=? AND target=?',actor,target)))
    @app.route('/api/community',methods=['GET','POST'])
    def community():
        p=learner()
        if request.method=='GET':
            query=request.args.get('q','')[:80].strip().lstrip('@')
            people=rows("SELECT handle,nickname FROM portfolios JOIN users USING(phone) WHERE visible=1 AND blocked=0 AND instr(lower(handle||'  '||nickname),lower(?))>0 ORDER BY handle LIMIT 20",query) if query else []
            return jsonify(people=people,profile=row('SELECT (SELECT color FROM profile_paint WHERE phone=portfolios.phone) color,nickname,handle,bio,skills,github,site,visible,languages,study,avatar IS NOT NULL avatar,cover IS NOT NULL cover FROM portfolios LEFT JOIN profile_options USING(phone) WHERE phone=?',p),
                           items=feed(p,query=query,mode=request.args.get('mode','all'),offset=max(0,min(request.args.get('offset',0,type=int),10000))))
        d=request.form if request.form else body()
        pic=None
        if request.form:
            if d.get('action')!='post':abort(400)
            from PIL import Image,ImageOps
            from io import BytesIO
            f=request.files.get('image')
            if f:
                raw=f.read(3145729)
                if len(raw)>3145728:return jsonify(error='Rasm 3 MB dan oshmasin.'),400
                try:
                    with Image.open(BytesIO(raw),formats=('PNG','WEBP','JPEG')) as im:
                        if im.width*im.height>16000000:abort(400)
                        img=ImageOps.exif_transpose(im).convert('RGB')
                        img.thumbnail((1280,960))
                        out=BytesIO()
                        img.save(out,format='WEBP',quality=82)
                        pic=out.getvalue()
                except (ValueError,OSError,Image.DecompressionBombError):abort(400)
        action=field(d,'action',16)
        if action=='profile':
            handle=field(d,'handle',24).lower()
            nick=field(d,'nickname',50)
            if not re.fullmatch('[a-z][a-z0-9_]{2,23}',handle) or not nick or re.search(r'\d{6}',nick+handle):abort(400)
            db().execute('BEGIN IMMEDIATE')
            if row('SELECT 1 FROM portfolios WHERE handle=? AND phone!=?',handle,p):return jsonify(error='Username band.'),409
            db().execute("""INSERT INTO portfolios VALUES(?,?,?,?,?,?,?,?) ON CONFLICT(phone) DO UPDATE SET
                nickname=excluded.nickname,bio=excluded.bio,skills=excluded.skills,github=excluded.github,site=excluded.site,visible=excluded.visible""",
                (p,handle,nick,field(d,'bio',600),field(d,'skills',180),link(d,'github'),link(d,'site'),int(d.get('visible') is True)))
            if 'color' in d:
                color=field(d,'color',7)
                if not re.fullmatch('#[a-fA-F0-9]{6}',color):abort(400)
                db().execute('INSERT OR REPLACE INTO profile_paint VALUES(?,?)',(p,color))
            run('INSERT INTO profile_options(phone,study,languages) VALUES(?,?,?) ON CONFLICT(phone) DO UPDATE SET study=excluded.study,languages=excluded.languages',
                p,int(d.get('study') is True),field(d,'languages',140))
            return jsonify(ok=True)
        eid=d.get('id')
        if action=='delete':
            run('DELETE FROM entries WHERE id=? AND author=?',eid,p)
            return jsonify(ok=True)
        db().execute('BEGIN IMMEDIATE')
        if action!='post':
            target=row("""SELECT e.author,e.parent FROM entries e JOIN portfolios p ON p.phone=e.author
                WHERE e.id=? AND p.visible=1""",eid)
            if not target:abort(404)
        if action in ('post','reply'):
            if not row('SELECT 1 FROM portfolios WHERE phone=? AND visible=1',p):
                return jsonify(error='Avval ochiq profil yarating.'),403
            if row('SELECT count(*) n FROM entries WHERE author=? AND created>?',p,now()-60)['n']>=6:abort(429)
            code=d.get('code','')
            if not isinstance(code,str) or len(code)>32768 or '\x00' in code:abort(400)
            if len(code.encode('utf-8'))>32768:return jsonify(error='Kod 32 KB dan oshmasin.'),400
            text=field(d,'content')
            if not text:abort(400)
            if action=='reply':
                if target['parent']:abort(400)
                run('INSERT INTO entries(author,parent,content,created) VALUES(?,?,?,?)',p,eid,text,now())
                if target['author']!=p:notify(target['author'],'Postingizga izoh yozildi.')
            else:
                cur=db().execute('INSERT INTO entries(author,title,content,code,repo,demo,created) VALUES(?,?,?,?,?,?,?)',
                    (p,field(d,'title',90),text,code,link(d,'repo'),link(d,'demo'),now()))
                run('INSERT INTO entry_details VALUES(?,?,?,?)',cur.lastrowid,field(d,'category',55),field(d,'stack',150),pic)
        elif action in ('save','like','report'):
            if d.get('off') and action!='report':run('DELETE FROM reactions WHERE actor=? AND entry=? AND kind=?',p,eid,action)
            else:run('INSERT OR IGNORE INTO reactions VALUES(?,?,?)',p,eid,action)
        elif action=='follow' and target['author']!=p:
            run('DELETE FROM follows WHERE actor=? AND target=?' if d.get('off') else 'INSERT OR IGNORE INTO follows VALUES(?,?)',p,target['author'])
        else:abort(400)
        return jsonify(ok=True)
    @app.route('/api/admin/reports',methods=['GET','POST'])
    def reports():
        require_admin()
        if request.method=='POST':
            d=body()
            if d.get('remove'):run('DELETE FROM entries WHERE id=?',d.get('id'))
            else:run("DELETE FROM reactions WHERE kind='report' AND entry=?",d.get('id'))
        return jsonify(items=rows("""SELECT DISTINCT e.* FROM entries e JOIN reactions r ON r.entry=e.id WHERE r.kind='report' LIMIT 100"""))
    @app.route('/api/notebook',methods=['GET','POST'])
    def notes():
        p=learner()
        if request.method=='GET':
            return jsonify(notes=rows('SELECT n.topic,n.memo,n.revision,s.topic IS NOT NULL starred FROM notebook n LEFT JOIN note_stars s USING(phone,topic) WHERE n.phone=? ORDER BY starred DESC,n.rowid DESC',p),
                mistakes=rows('SELECT topic,questions FROM mistakes WHERE phone=?',p))
        d=body()
        topic=field(d,'topic',90)
        if 'favorite' in d:
            if not row('SELECT 1 FROM notebook WHERE phone=? AND topic=?',p,topic):abort(404)
            run('INSERT OR IGNORE INTO note_stars VALUES(?,?)' if d['favorite'] is True else 'DELETE FROM note_stars WHERE phone=? AND topic=?',p,topic)
            return jsonify(ok=True)
        memo=d.get('memo')
        rev=d.get('revision')
        if not topic or type(rev)!=int or not isinstance(memo,str) or len(memo)>12000:abort(400)
        if rev==0:cur=run('INSERT OR IGNORE INTO notebook VALUES(?,?,?,1)',p,topic,memo)
        else:cur=run('UPDATE notebook SET memo=?,revision=revision+1 WHERE phone=? AND topic=? AND revision=?',memo,p,topic,rev)
        if not cur.rowcount:return jsonify(error='Boshqa oynada o‘zgargan. Matnni nusxalang va sahifani yangilang.'),409
        return jsonify(revision=rev+1)
    @app.get('/api/chat-file/<int:mid>')
    def chat_file(mid):
        from flask import send_file
        import io
        u=current()
        if session.get('admin'):abort(403)
        f=row('SELECT f.filename,f.content,m.student FROM chat_files f JOIN mentoring m ON m.id=f.id WHERE f.id=?',mid)
        if not f or (u['role']!='admin' and u['phone']!=f['student']):abort(404)
        return send_file(io.BytesIO(f['content']),mimetype='application/octet-stream',as_attachment=True,download_name=f['filename'],max_age=0)
    @app.get('/api/admin/mentor-inbox')
    @app.post('/api/mentor')
    def mentoring():
        d={'student':''} if request.method=='GET' else body()
        staff='student' in d
        if staff:
            require_admin()
            p=d['student']
            if not p:
                inbox=rows(f"""SELECT m.student,u.name,{market.BADGE},max(m.id) last_id,m.teacher=0 unanswered,
                    sum(CASE WHEN m.teacher=0 AND m.seen=0 THEN 1 ELSE 0 END) unread
                    FROM mentoring m JOIN users u ON u.phone=m.student GROUP BY m.student
                    ORDER BY unanswered DESC,last_id DESC""")
                return jsonify(items=[market.dress(i) for i in inbox])
        else:p=learner()
        profile=row(f"SELECT u.name,{market.BADGE} FROM users u WHERE u.phone=? AND u.role='user'",p)
        if not profile:abort(404)
        msg=field(d,'content',4000)
        if msg:
            if row('SELECT count(*) n FROM mentoring WHERE student=? AND created>?',p,now()-60)['n']>=40:abort(429)
            blob=d.get('file')
            if blob:
                import base64
                from werkzeug.utils import secure_filename
                name=secure_filename(field(d,'filename',160))
                if not name.lower().endswith(('.png','.jpg','.jpeg','.webp','.pdf','.txt','.md')) or not isinstance(blob,str) or len(blob)>700000:abort(400)
                try:raw=base64.b64decode(blob,validate=True)
                except ValueError:abort(400)
                if not 0<len(raw)<=512*1024:abort(400)
            mid=db().execute('INSERT INTO mentoring(student,teacher,content,created) VALUES(?,?,?,?)',(p,int(staff),msg,now())).lastrowid
            if blob:db().execute('INSERT INTO chat_files VALUES(?,?,?)',(mid,name,raw))
            db().commit()
            if staff:notify(p,'Ustozingiz yangi xabar yubordi.')
        items=rows('SELECT id,teacher,content,created,seen,(SELECT filename FROM chat_files f WHERE f.id=mentoring.id) filename FROM mentoring WHERE student=? ORDER BY id DESC LIMIT 100',p)
        if any(x['teacher']!=staff and not x['seen'] for x in items):
            run('UPDATE mentoring SET seen=1 WHERE student=? AND teacher!=? AND id<=?',p,int(staff),items[0]['id'])
        return jsonify(items=items,student=market.dress(profile))

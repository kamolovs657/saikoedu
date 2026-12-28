import json
from urllib.parse import urlsplit
from flask import jsonify, request, abort
from studio import flags

SCHEMA="""
CREATE TABLE IF NOT EXISTS bulletins(
 id INTEGER PRIMARY KEY AUTOINCREMENT, title TEXT, content TEXT, kind TEXT, media TEXT, choices TEXT, created INTEGER);
CREATE TABLE IF NOT EXISTS responses(
 post INTEGER REFERENCES bulletins(id) ON DELETE CASCADE,
 phone TEXT REFERENCES users(phone) ON UPDATE CASCADE ON DELETE CASCADE,
 reaction TEXT, choice INTEGER, PRIMARY KEY(post,phone));
CREATE TABLE IF NOT EXISTS replies(
 id INTEGER PRIMARY KEY AUTOINCREMENT, post INTEGER REFERENCES bulletins(id) ON DELETE CASCADE,
 phone TEXT REFERENCES users(phone) ON UPDATE CASCADE ON DELETE CASCADE, content TEXT, created INTEGER);
CREATE INDEX IF NOT EXISTS reply_post ON replies(post,id);
"""

def register(app,learner,admin,body,run,rows,row,now,db):
    @app.route('/api/channel',methods=['GET','POST'])
    @app.route('/api/admin/channel',methods=['GET','POST'])
    def channel():
        staff=request.path.startswith('/api/admin/')
        if staff:admin()
        p=None if staff else learner()
        if not staff and not flags(rows)['channel']:return jsonify(disabled=True,items=[])
        if request.method=='GET':
            before=request.args.get('before',0,type=int)
            one=request.args.get('post',0,type=int)
            items=rows('SELECT * FROM bulletins WHERE (?=0 OR id<?) AND (?=0 OR id=?) ORDER BY id DESC LIMIT 10',before,before,one,one)
            for item in items:
                i=item['id']
                item['choices']=json.loads(item['choices'])
                item['stats']=rows('SELECT reaction,choice,count(*) n FROM responses WHERE post=? GROUP BY reaction,choice',i)
                item['mine']=row('SELECT reaction,choice FROM responses WHERE post=? AND phone=?',i,p) or {}
                item['comments']=rows("""SELECT r.id,r.content,CASE WHEN o.visible=1 THEN o.handle END handle,
                    r.phone=? mine FROM replies r LEFT JOIN portfolios o USING(phone)
                    WHERE post=? ORDER BY r.id DESC LIMIT 50""",p,i)
            return jsonify(items=items)
        d=body()
        action=d.get('action')
        def field(k,limit,required=True):
            s=d.get(k,'')
            if not isinstance(s,str) or len(s)>limit or (required and not s.strip()):abort(400)
            return s.strip()
        if staff and action=='publish':
            kind=field('kind',12)
            title=field('title',100)
            content=field('content',3000)
            if kind not in ('post','announcement','image','video','poll'):abort(400)
            media=''
            choices=[]
            if kind in ('image','video'):
                media=field('media',1024)
                try:valid=urlsplit(media).scheme=='https' and urlsplit(media).hostname
                except ValueError:valid=False
                if not valid:abort(400)
            if kind=='poll':
                choices=[s.strip() for s in field('choices',500).splitlines() if s.strip()]
                if not 2<=len(choices)<=6 or len(set(choices))!=len(choices) or max(map(len,choices))>80:abort(400)
            db().execute('BEGIN IMMEDIATE')
            db().execute('INSERT INTO bulletins(title,content,kind,media,choices,created) VALUES(?,?,?,?,?,?)',
                         (title,content,kind,media,json.dumps(choices),now()))
            run("""INSERT INTO alerts(phone,message,created,tag) SELECT phone,?,?,? FROM users
                   WHERE role='user' AND blocked=0""",'Yangiliklar · '+title,now(),'channel-'+str(row('SELECT max(id) n FROM bulletins')['n']))
            return jsonify(ok=True)
        i=d.get('id')
        if type(i)!=int:abort(400)
        if action=='deleteComment':
            run('DELETE FROM replies WHERE id=? AND (?=1 OR phone=?)',i,int(staff),p)
            return jsonify(ok=True)
        if staff:
            if action!='delete':abort(400)
            db().execute('DELETE FROM alerts WHERE tag=?',('channel-'+str(i),))
            run('DELETE FROM bulletins WHERE id=?',i)
            return jsonify(ok=True)
        db().execute('BEGIN IMMEDIATE')
        item=row('SELECT choices FROM bulletins WHERE id=?',i)
        if not item:abort(404)
        db().execute('INSERT OR IGNORE INTO responses(post,phone) VALUES(?,?)',(i,p))
        if action=='react':
            if d.get('value') not in ('♥','👏','🔥',None):abort(400)
            db().execute('UPDATE responses SET reaction=? WHERE post=? AND phone=?',(d.get('value'),i,p))
        elif action=='vote':
            n=d.get('value')
            if type(n)!=int or not 0<=n<len(json.loads(item['choices'])):abort(400)
            db().execute('UPDATE responses SET choice=? WHERE post=? AND phone=?',(n,i,p))
        elif action=='comment':
            db().execute('INSERT INTO replies(post,phone,content,created) VALUES(?,?,?,?)',(i,p,field('content',500),now()))
        elif action!='view':abort(400)
        db().commit()
        return jsonify(ok=True)

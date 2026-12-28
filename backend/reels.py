"""Member-only clips. Each request stays below serverless body limits."""
from flask import request, jsonify, abort, Response

MB=1024**2
BLOCK=128*1024
SCHEMA="""
CREATE TABLE IF NOT EXISTS profile_paint(
 phone TEXT PRIMARY KEY REFERENCES portfolios(phone) ON DELETE CASCADE ON UPDATE CASCADE,
 color TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS reels(
 id INTEGER PRIMARY KEY AUTOINCREMENT, author TEXT NOT NULL REFERENCES portfolios(phone) ON DELETE CASCADE ON UPDATE CASCADE,
 caption TEXT NOT NULL, size INTEGER NOT NULL, mime TEXT NOT NULL, created INTEGER NOT NULL, ready INTEGER DEFAULT 0);
CREATE INDEX IF NOT EXISTS reel_owner ON reels(author,id);
CREATE TABLE IF NOT EXISTS reel_blocks(
 reel INTEGER REFERENCES reels(id) ON DELETE CASCADE, part INTEGER,data BLOB NOT NULL,PRIMARY KEY(reel,part));
CREATE TABLE IF NOT EXISTS reel_votes(
 reel INTEGER REFERENCES reels(id) ON DELETE CASCADE,
 actor TEXT REFERENCES users(phone) ON DELETE CASCADE ON UPDATE CASCADE,
 kind TEXT NOT NULL, PRIMARY KEY(reel,actor,kind));
"""
JOIN=""" FROM reels r JOIN portfolios p ON p.phone=r.author JOIN users u ON p.phone=u.phone
 WHERE r.ready=1 AND u.blocked=0 """
VISIBLE=""" AND (p.visible=1 OR r.author=?) AND NOT EXISTS
 (SELECT 1 FROM reel_votes WHERE reel=r.id AND kind='report' AND actor=?) """

def register(app,learner,require_admin,body,run,rows,row,now,db):
    @app.get('/api/reels')
    def clips():
        p=learner()
        handle=request.args.get('user','')
        before=request.args.get('before',0,type=int)
        return jsonify(items=rows("""SELECT r.id,r.caption,p.handle,p.nickname,r.author=? mine,
            (SELECT count(*) FROM reel_votes WHERE reel=r.id AND kind='like') likes,
            EXISTS(SELECT 1 FROM reel_votes WHERE reel=r.id AND kind='like' AND actor=?) liked,
            EXISTS(SELECT 1 FROM profile_options WHERE phone=p.phone AND avatar IS NOT NULL) avatar"""
            +JOIN+VISIBLE+""" AND (?='' OR p.handle=?) AND (?=0 OR r.id<?)
            ORDER BY r.id DESC LIMIT 10""",p,p,p,p,handle,handle,before,before))

    @app.post('/api/reels')
    def begin_clip():
        p=learner()
        d=body()
        size=d.get('size')
        caption=d.get('caption','')
        if type(size)!=int or not 16<=size<=32*MB or not isinstance(caption,str) or len(caption)>240:abort(400)
        db().execute('BEGIN IMMEDIATE')
        if not row('SELECT 1 FROM portfolios WHERE phone=? AND visible=1',p):
            return jsonify(error='Avval profilingizni ochiq qiling.'),403
        run_sql=db().execute
        run_sql("DELETE FROM reels WHERE ready=0 AND created<?",(now()-86400,))
        totals=row("SELECT coalesce(sum(size),0) total,coalesce(sum(CASE WHEN author=? THEN size ELSE 0 END),0) mine FROM reels",p)
        if totals['mine']+size>96*MB or totals['total']+size>512*MB:
            return jsonify(error='Video saqlash joyi to‘ldi. Eski videoni olib tashlang yoki ustozga yozing.'),409
        i=run_sql("INSERT INTO reels(author,caption,size,mime,created) VALUES(?,?,?,'',?)",(p,caption.strip(),size,now())).lastrowid
        db().commit()
        return jsonify(id=i)

    @app.post('/api/reels/<int:i>/part/<int:n>')
    def add_part(i,n):
        p=learner()
        f=request.files.get('clip')
        if not f:abort(400)
        data=f.read(MB+1)
        db().execute("BEGIN IMMEDIATE")
        clip=row("SELECT size FROM reels WHERE id=? AND author=? AND ready=0",i,p)
        if not clip:abort(404)
        if not data or len(data)!=min(MB,clip['size']-n*MB):abort(400)
        if n==0:
            mime='video/mp4' if data[4:8]==b'ftyp' else 'video/webm' if data.startswith(bytes.fromhex('1a45dfa3')) and b'webm' in data[:128] else ''
            if not mime:return jsonify(error='MP4 yoki WebM video tanlang.'),400
            db().execute('UPDATE reels SET mime=? WHERE id=?',(mime,i))
        for start in range(0,len(data),4*BLOCK):
            parts=[(i,(n*MB+k)//BLOCK,data[k:k+BLOCK]) for k in range(start,min(start+4*BLOCK,len(data)),BLOCK)]
            db().execute("INSERT OR REPLACE INTO reel_blocks VALUES "+','.join(['(?,?,?)']*len(parts)),sum(parts,()))
        db().commit()
        return jsonify(ok=True)

    @app.post('/api/reels/<int:i>')
    def edit_clip(i):
        p=learner()
        action=body().get('action')
        if action=='delete':
            run('DELETE FROM reels WHERE id=? AND author=?',i,p)
        elif action=='publish':
            cur=run("""UPDATE reels SET ready=1 WHERE id=? AND author=? AND mime!=''
                 AND size=(SELECT sum(length(data)) FROM reel_blocks WHERE reel=?)
                 AND EXISTS(SELECT 1 FROM portfolios WHERE phone=? AND visible=1)""",i,p,i,p)
            if not cur.rowcount:abort(409)
        elif action in ('like','unlike','report'):
            if not row("SELECT 1"+JOIN+VISIBLE+" AND r.id=?",p,p,i):abort(404)
            if action=='unlike':run("DELETE FROM reel_votes WHERE actor=? AND reel=? AND kind='like'",p,i)
            else:run('INSERT OR IGNORE INTO reel_votes VALUES(?,?,?)',i,p,action)
        else:abort(400)
        return jsonify(ok=True)

    @app.get('/api/reels/<int:i>/video')
    @app.get('/api/admin/reels/<int:i>/video')
    def stream_clip(i):
        if request.path.startswith('/api/admin/'):
            require_admin()
            r=row("SELECT size,mime FROM reels WHERE id=? AND ready=1 AND EXISTS(SELECT 1 FROM reel_votes WHERE reel=? AND kind='report')",i,i)
        else:
            p=learner()
            r=row('SELECT r.size,r.mime'+JOIN+VISIBLE+' AND r.id=?',p,p,i)
        if not r:abort(404)
        size=r['size']
        limits=request.range.range_for_length(size) if request.range else (0,size)
        if not limits:return Response(status=416,headers={'Content-Range':f'bytes */{size}'})
        lo,hi=limits
        hi=min(hi,lo+2*MB)
        pieces=[]
        for k in range(lo//BLOCK,(hi-1)//BLOCK+1,4):
            pieces.extend(x['data'] for x in rows("SELECT data FROM reel_blocks WHERE reel=? AND part BETWEEN ? AND ? ORDER BY part",i,k,min(k+3,(hi-1)//BLOCK)))
        data=b''.join(pieces)[lo%BLOCK:lo%BLOCK+hi-lo]
        if len(data)!=hi-lo:abort(404)
        headers={'Accept-Ranges':'bytes','Cache-Control':'private, no-store','Content-Security-Policy':"sandbox; default-src 'none'"}
        if request.range or hi<size:headers['Content-Range']=f'bytes {lo}-{hi-1}/{size}'
        return Response(data,206 if 'Content-Range' in headers else 200,headers,mimetype=r['mime'])

    @app.route('/api/admin/reels',methods=['GET','POST'])
    def flagged_clips():
        require_admin()
        if request.method=='POST':
            d=body()
            if d.get('remove') is True:
                run("DELETE FROM reels WHERE id=? AND EXISTS(SELECT 1 FROM reel_votes WHERE reel=reels.id AND kind='report')",d.get('id'))
            else:run("DELETE FROM reel_votes WHERE reel=? AND kind='report'",d.get('id'))
        return jsonify(items=rows("""SELECT r.id,p.nickname,r.caption FROM reels r JOIN portfolios p ON p.phone=r.author
            WHERE EXISTS(SELECT 1 FROM reel_votes WHERE reel=r.id AND kind='report') ORDER BY r.id DESC LIMIT 50"""))

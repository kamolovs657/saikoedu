"""Teacher tools. Only an aggregate summary can be shared with a guardian."""
from datetime import date,datetime,timedelta
import json,secrets,hashlib
from flask import request,abort,jsonify

SCHEMA="""
CREATE TABLE IF NOT EXISTS tuition(
 phone TEXT REFERENCES users(phone) ON UPDATE CASCADE ON DELETE CASCADE,month TEXT,paid INTEGER,due INTEGER,updated INTEGER,PRIMARY KEY(phone,month));
CREATE TABLE IF NOT EXISTS guardian_reports(
 digest TEXT PRIMARY KEY,phone TEXT REFERENCES users(phone) ON UPDATE CASCADE ON DELETE CASCADE UNIQUE,until INTEGER,summary TEXT);
CREATE INDEX IF NOT EXISTS points_window ON points(phone,created);
CREATE INDEX IF NOT EXISTS work_window ON submissions(phone,created);
CREATE INDEX IF NOT EXISTS post_thread ON entries(parent,id);
"""

def register(app,db,row,rows,run,now,today,TZ,learner,require_admin,body,notify,log_event,states,exams):
    def calendar():
        saved=row("SELECT v FROM service_config WHERE k='eid_dates'")
        return json.loads(saved['v']) if saved else {}
    @app.get('/api/calendar')
    def dates():
        return jsonify(dates=calendar())
    def report(days,month):
        d=datetime.now(TZ).replace(hour=0,minute=0,second=0,microsecond=0)-timedelta(days=days-1)
        start=int(d.timestamp())
        return rows("""SELECT u.phone,u.name,u.last_seen,u.blocked,t.paid,t.due,g.until,
          (SELECT COUNT(*) FROM days WHERE phone=u.phone AND day>=?) active,
          (SELECT COUNT(*) FROM reading_log WHERE phone=u.phone AND day>=?) lessons,
          (SELECT COUNT(*) FROM submissions WHERE phone=u.phone AND created>=?) works,
          (SELECT COUNT(*) FROM submissions WHERE phone=u.phone AND status='approved' AND reviewed>=?) approved,
          (SELECT COUNT(*) FROM points WHERE phone=u.phone AND created>=? AND reason LIKE 'Test: %') tests,
          COALESCE((SELECT SUM(delta) FROM points WHERE phone=u.phone AND created>=?),0) coins
          FROM users u LEFT JOIN tuition t ON u.phone=t.phone AND t.month=?
          LEFT JOIN guardian_reports g ON g.phone=u.phone WHERE u.role='user' ORDER BY u.last_seen,u.name""",
          d.date().isoformat(),d.date().isoformat(),start,start,start,start,month)
    @app.route('/api/admin/control',methods=['GET','POST'])
    def manage():
        actor=require_admin()
        d=body() if request.method=='POST' else request.args
        days=30 if str(d.get('days'))=='30' else 7
        month=d.get('month',today()[:7])
        try:date.fromisoformat(month+'-01')
        except (TypeError,ValueError):abort(400)
        if request.method=='GET':
            return jsonify(items=report(days,month),dates=calendar(),now=now(),month=month)
        op=d.get('op')
        p=d.get('phone')
        link=''
        if op=='calendar':
            out={}
            for key in ('Ro‘za','Qurbon'):
                raw=d.get(key)
                if not raw:continue
                try:dt=date.fromisoformat(raw)
                except (ValueError,TypeError):abort(400)
                if dt.isoformat()!=raw or raw in out:abort(400)
                out[raw]=key
            run("INSERT OR REPLACE INTO service_config VALUES('eid_dates',?)",json.dumps(out))
            p=actor['phone']
        else:
            if not isinstance(p,str) or not row("SELECT 1 FROM users WHERE role='user' AND phone=?",p):abort(404)
            if op=='payment':
                if any(type(d.get(k))!=int or not 0<=d[k]<=100000000 for k in ['paid','due']):abort(400)
                run("INSERT OR REPLACE INTO tuition VALUES(?,?,?,?,?)",p,month,d['paid'],d['due'],now())
            elif op=='message':
                msg=d.get('message')
                if not isinstance(msg,str) or not 1<=len(msg.strip())<=240:abort(400)
                notify(p,msg.strip())
            elif op=='share':
                if d.get('consent') is not True:abort(403)
                item=next(i for i in report(days,month) if i['phone']==p)
                data={k:item[k] for k in ['lessons','tests','coins','approved','works','active']}
                data.update(days=days,date=today())
                link=secrets.token_urlsafe(32)
                run('INSERT OR REPLACE INTO guardian_reports VALUES(?,?,?,?)',hashlib.sha256(link.encode()).hexdigest(),p,now()+86400,json.dumps(data))
            elif op=='revoke':run('DELETE FROM guardian_reports WHERE phone=?',p)
            else:abort(400)
        log_event('admin',p,op+' · '+actor['name'])
        return jsonify(link=link)
    @app.post('/api/guardian')
    def guardian():
        token=body().get('token')
        if not isinstance(token,str) or len(token)!=43:abort(404)
        rec=row('SELECT summary FROM guardian_reports WHERE digest=? AND until>?',hashlib.sha256(token.encode()).hexdigest(),now())
        if not rec:abort(404)
        return jsonify(json.loads(rec['summary']))
    @app.post('/api/review')
    def review_mistakes():
        p=learner()
        d=body()
        topic=d.get('topic')
        if not isinstance(topic,str) or topic in exams or states(p).get(topic,{}).get('status','locked')=='locked':abort(403)
        if row('SELECT 1 FROM sessions_test WHERE phone=? AND topic=?',p,topic):abort(409)
        item=row('SELECT m.questions,l.data FROM mistakes m JOIN lessons l USING(topic) WHERE m.phone=? AND m.topic=?',p,topic)
        if not item:abort(404)
        lesson=json.loads(item['data'])
        items=[]
        for n in json.loads(item['questions']):
            if not 1<=n<=len(lesson['questions']):continue
            q=lesson['questions'][n-1]
            task=dict(n=n,q=q['q'],o=q['o'])
            if d.get('n')==n:
                a=d.get('choice')
                if type(a)!=int or not 0<=a<len(q['o']):abort(400)
                task.update(correct=q['answer'],explanation=q.get('explanation') or next((x['text'][:420] for x in lesson.get('content',[]) if x.get('type')=='p' and x.get('text')),''))
            items.append(task)
        return jsonify(title=lesson['title'],items=items)

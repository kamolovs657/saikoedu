"""Timed output challenges. The server never executes student code."""
import json,secrets,random

from datetime import datetime,timedelta
from flask import abort,request,jsonify

SCHEMA="""
CREATE TABLE IF NOT EXISTS contests(
 id INTEGER PRIMARY KEY AUTOINCREMENT, title TEXT, kind TEXT, category TEXT, duration INTEGER,
 created INTEGER, closes INTEGER, paper TEXT, settled INTEGER DEFAULT 0);
CREATE TABLE IF NOT EXISTS runs_arena(
 contest INTEGER REFERENCES contests(id) ON DELETE CASCADE, phone TEXT REFERENCES users(phone) ON UPDATE CASCADE ON DELETE CASCADE,
 started INTEGER, finished INTEGER, score INTEGER, prize INTEGER DEFAULT 0, PRIMARY KEY(contest,phone));
CREATE INDEX IF NOT EXISTS arena_phone ON runs_arena(phone,contest);
"""
CATEGORIES=['HTML','CSS','JavaScript','Python','Debugging','Algorithm']
def paper(category,seed):
    r=random.Random(seed)
    a,b,c=r.randint(3,13),r.randint(2,7),r.randint(12,24)
    bank={
     'HTML':[('Havola manzilini belgilovchi atribut','href'),('Rasm uchun muqobil matn atributi','alt'),('Tartibli ro‘yxat tegi','ol'),('Jadvaldagi qator tegi','tr'),('Asosiy kontent uchun semantik teg','main'),('Yangi tabda ochuvchi target qiymati','_blank'),('Ko‘p qatorli matn maydoni tegi','textarea'),('Majburiy maydon atributi','required'),('Ovoz tegi','audio'),('Eng katta sarlavha tegi','h1')],
     'CSS':[(f'width:{a}px; padding:{b}px; box-sizing:content-box; Chegarasiz to‘liq eni necha px?',a+2*b),(f'1rem = {c}px bo‘lsa, {b}rem necha px?',c*b),('CSS Grid uchun display qiymati','grid'),('Elementlar oralig‘ini belgilovchi xossa (grid)','gap'),('Matn qalinligi uchun CSS xossasi','font-weight'),('Elementni joy saqlamasdan yashiruvchi display qiymati','none'),('Klass tanlagichi qaysi belgidan boshlanadi?','.'),('Burchakni yumaloqlash xossasi','border-radius')],
     'JavaScript':[(f'console.log({a}+{b}*2)',a+b*2),(f'console.log("{a}" + {b})',str(a)+str(b)),(f'console.log([{a},{b}].map(x=>x*2)[1])',b*2),(f'console.log({c} % {b})',c%b),(f'let x={a}; console.log(x++)',a),('console.log(typeof [])','object'),('console.log(Boolean(""))','false'),(f'console.log(Math.floor({c}/{b}))',c//b)],
     'Python':[(f'print({a} ** 2)',a*a),(f'print(len(range(0,{c},{b})))',len(range(0,c,b))),(f'print({c} // {b})',c//b),(f'print(sum(range({b})))',sum(range(b))),(f'print([{a},{b},{c}][-1])',c),(f'print("ab"*{b})','ab'*b),('print("Saiko"[::-1])','okiaS'),('print(type(3.5).__name__)','float')],
     'Debugging':[('Python: if x = 3: → tenglik uchun operator','=='),('Python: print(1/0) xatosi nomi','ZeroDivisionError'),('JS: [1,2].lenght → xossani tuzating','length'),('HTML: <img scr="a.png"> → atributni tuzating','src'),('CSS: backgroud-color → xossani tuzating','background-color'),('Python: int("abc") xatosi nomi','ValueError'),('JS: allow x=1 → qayta qiymat beriladigan blok o‘zgaruvchisi uchun kalit so‘z','let')],
     'Algorithm':[(f'1 dan {a} gacha sonlar yig‘indisi',a*(a+1)//2),(f'{c} ta elementli massiv oxirgi indeksi (0 dan)',c-1),(f'{a} × {b} katakli jadvalda nechta katak bor?',a*b),(f'0, 1, 1, 2, 3, 5, 8, ... navbatdagi son',13),(f'{c} ta son ichidan maksimumni topish uchun eng kam solishtirishlar soni',c-1),(f'{b} bit bilan nechta turli qiymat ifodalanadi?',2**b),(f'1 dan {c} gacha nechta juft son bor?',c//2)]}
    return [[q,str(a)] for q,a in r.sample(bank[category],5)]

def register(app,db,row,rows,run,now,TZ,learner,require_admin,body,notify):
    from itsdangerous import URLSafeTimedSerializer,BadData
    signed=URLSafeTimedSerializer(app.secret_key,salt="practice-v1")
    @app.route('/api/practice-battle',methods=['GET','POST'])
    def practice_battle():
        if request.method=='GET':
            import os
            # Only show enabled capabilities. No user data, credentials or costs.
            row("SELECT count(*) n FROM contests")
            return jsonify(categories=CATEGORIES,github=bool(os.getenv("GITHUB_CLIENT_ID") and os.getenv("GITHUB_CLIENT_SECRET")),
                telegram=bool(os.getenv("TELEGRAM_BOT_TOKEN")))
        d=body()
        if d.get('op')=='start' and d.get('category') in CATEGORIES:
            seed=secrets.randbits(64)
            cat=d['category']
            return jsonify(id=signed.dumps([cat,seed]),title=cat,questions=[x[0] for x in paper(cat,seed)],seconds=180)
        if not isinstance(d.get('id'),str) or len(d['id'])>400:abort(400)
        try:cat,seed=signed.loads(d['id'],max_age=180)
        except BadData:return jsonify(error='Vaqt tugadi. Mashqni qayta boshlang.'),409
        answers=d.get('answers')
        if not isinstance(answers,list) or len(answers)!=5 or any(type(a)!=str for a in answers):abort(400)
        return jsonify(score=sum(a.strip()==q[1].strip() for a,q in zip(answers,paper(cat,seed))))
    def settle(cid):
        db().execute('BEGIN IMMEDIATE')
        c=row('SELECT * FROM contests WHERE id=?',cid)
        if c and not c['settled']:
            scores=rows('SELECT * FROM runs_arena WHERE contest=? ORDER BY score DESC,(finished-started),rowid',cid)
            if c['closes']<=now() or (c['kind']=='duel' and len(scores)==2 and all(x['finished'] for x in scores)):
                db().execute('UPDATE contests SET settled=1 WHERE id=?',(cid,))
                if scores and scores[0]['score'] and (c['kind']!='duel' or len(scores)==2):
                    p=scores[0]['phone']
                    prize=5 if c['kind']=='duel' else 25
                    if c['kind']=='duel' and row('SELECT count(*) n FROM runs_arena WHERE phone=? AND prize=5 AND finished>?',p,now()-86400)['n']>=3:prize=0
                    if prize:
                        db().execute('UPDATE runs_arena SET prize=? WHERE contest=? AND phone=?',(prize,cid,p))
                        db().execute('INSERT INTO points(phone,delta,reason,created) VALUES(?,?,?,?)',(p,prize,'Coding Battle #'+str(cid),now()))
                        db().commit()
                        notify(p,f'Coding Battle #{cid} · G‘alaba! +{prize} Coin')
        db().commit()

    def rounds():
        local=datetime.fromtimestamp(now(),TZ).replace(hour=0,minute=0,second=0,microsecond=0)
        week=local-timedelta(days=local.weekday())
        month=local.replace(day=1)
        for kind,label,start,end in [('week','Haftalik',week,week+timedelta(days=7)),('month','Oylik',month,(month+timedelta(days=32)).replace(day=1))]:
            # Negative IDs identify automatic rounds and never collide with admin entries.
            key=int(start.timestamp())
            cid=-key-(kind=='month')
            cat=CATEGORIES[(start.toordinal()//7 if kind=='week' else start.month)%6]
            db().execute('INSERT OR IGNORE INTO contests(id,title,kind,category,duration,created,closes,paper) VALUES(?,?,?,?,?,?,?,?)',
               (cid,label+' · '+cat,kind,cat,180,key,int(end.timestamp()),json.dumps(paper(cat,cid))))
        db().commit()
    @app.route('/api/arena',methods=['GET','POST'])
    def arena():
        staff=request.args.get('staff')=='1'
        if staff:require_admin()
        p='' if staff else learner()
        if request.method=='GET':
            rounds()
            for dead in rows('SELECT id FROM contests WHERE settled=0 AND closes<=? LIMIT 8',now()):settle(dead['id'])
            events=rows("""SELECT c.id,c.kind,c.title,c.category,c.duration,c.closes,c.settled,r.score,r.prize,r.started,r.finished,
                (SELECT count(*) FROM runs_arena WHERE contest=c.id) players FROM contests c
                LEFT JOIN runs_arena r ON r.contest=c.id AND r.phone=? WHERE c.closes>? OR r.phone IS NOT NULL OR ?
                ORDER BY c.settled, (r.phone IS NOT NULL) DESC,c.created DESC LIMIT 50""",p,now(),int(staff))
            return jsonify(events=events,categories=CATEGORIES,clock=now())
        d=body()
        op=d.get('op')
        cid=d.get('id')
        if op=='create':
            category=d.get('category')
            if category not in CATEGORIES:abort(400)
            duration=180
            qs=paper(category,secrets.randbits(64))
            title='1 vs 1 · '+category
            end=now()+900
            if staff:
                title=str(d.get('title','')).strip()[:70]
                duration=d.get('duration')
                hours=d.get('hours')
                if not title or type(duration)!=int or not 30<=duration<=3600 or type(hours)!=int or not 1<=hours<=720:abort(400)
                end=now()+hours*3600
                if d.get('tasks'):
                    qs=d['tasks']
                    if not isinstance(qs,list) or not 1<=len(qs)<=15 or not all(isinstance(pair,list) and len(pair)==2 and all(isinstance(v,str) and 0<len(v.strip())<=600 for v in pair) for pair in qs):abort(400)
            db().execute('BEGIN IMMEDIATE')
            if not staff and row('SELECT 1 FROM runs_arena r JOIN contests c ON c.id=r.contest WHERE r.phone=? AND c.closes>? AND c.settled=0 AND r.finished IS NULL AND (r.started=0 OR r.started+c.duration>?)',p,now(),now()):
                return jsonify(error='Avval ochiq musobaqangizni tugating.'),409
            cid=db().execute('INSERT INTO contests(title,kind,category,duration,created,closes,paper) VALUES(?,?,?,?,?,?,?)',(title,'custom' if staff else 'duel',category,duration,now(),end,json.dumps(qs))).lastrowid
            if staff:
                db().execute("""INSERT OR IGNORE INTO alerts(phone,message,created,tag)
                  SELECT phone,?,?,? FROM users WHERE role='user' AND blocked=0 AND (access_end IS NULL OR access_end=0 OR access_end>?)""",
                  ('Coding Battle boshlandi · '+title,now(),'battle-'+str(cid),now()))
            if not staff:db().execute('INSERT INTO runs_arena(contest,phone,started) VALUES(?,?,0)',(cid,p))
            db().commit()
            return jsonify(id=cid)
        if type(cid)!=int:abort(400)
        if op=='board':
            return jsonify(board=rows("""SELECT CASE WHEN ? THEN u.name ELSE substr(u.name,1,1)||'.' END name,r.phone=? me,r.score,r.prize,r.finished-r.started elapsed
                FROM runs_arena r JOIN users u ON u.phone=r.phone WHERE contest=? AND r.finished IS NOT NULL
                ORDER BY r.score DESC,elapsed,r.rowid LIMIT 100""",int(staff),p,cid))
        if staff:abort(403)
        db().execute('BEGIN IMMEDIATE')
        c=row('SELECT * FROM contests WHERE id=?',cid)
        if not c or c['settled'] or c['closes']<=now():return jsonify(error='Musobaqa tugagan.'),409
        r=row('SELECT * FROM runs_arena WHERE contest=? AND phone=?',cid,p)
        if op=='cancel' and r and not r['started']:
            run('DELETE FROM contests WHERE id=?',cid)
            return jsonify(ok=True)
        if op=='start' and not r:
            if row('SELECT 1 FROM graduation WHERE phone=? AND until>?',p,now()):return jsonify(error='Avval imtihonni yakunlang.'),409
            if c['kind']=='duel' and row('SELECT count(*) n FROM runs_arena WHERE contest=?',cid)['n']!=1:abort(409)
            if row('SELECT 1 FROM runs_arena r JOIN contests c ON c.id=r.contest WHERE r.phone=? AND c.closes>? AND r.finished IS NULL AND (r.started=0 OR r.started+c.duration>?)',p,now(),now()):abort(409)
            db().execute('INSERT INTO runs_arena(contest,phone,started) VALUES(?,?,?)',(cid,p,now()))
            if c['kind']=='duel':
                other=row('SELECT phone FROM runs_arena WHERE contest=? AND started=0',cid)['phone']
                db().execute('UPDATE runs_arena SET started=? WHERE contest=?',(now(),cid))
                db().execute('UPDATE contests SET closes=? WHERE id=?',(now()+c['duration'],cid))
                db().commit()
                notify(other,'Raqib qo‘shildi. Coding Battle boshlandi!')
            db().commit()
            r=row('SELECT * FROM runs_arena WHERE contest=? AND phone=?',cid,p)
            c=row('SELECT * FROM contests WHERE id=?',cid)
        if not r or r['finished'] or not r['started']:abort(409)
        until=min(c['closes'],r['started']+c['duration'])
        qs=json.loads(c['paper'])
        if now()>=until:return jsonify(error='Vaqt tugadi.'),409
        if op=='start':return jsonify(id=cid,title=c['title'],questions=[x[0] for x in qs],seconds=until-now())
        answers=d.get('answers')
        if op!='finish' or not isinstance(answers,list) or len(answers)!=len(qs) or not all(type(a)==str for a in answers):abort(400)
        score=sum(a.strip()==q[1].strip() for a,q in zip(answers,qs))
        run('UPDATE runs_arena SET finished=?,score=? WHERE phone=? AND contest=?',now(),score,p,cid)
        if c['kind']=='duel':settle(cid)
        return jsonify(score=score)

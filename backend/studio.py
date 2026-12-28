"""Profile inventory and learning rewards. All amounts come from server records."""
from datetime import datetime, timedelta, timezone
from flask import request, jsonify, abort

SCHEMA = """
CREATE TABLE IF NOT EXISTS wardrobe(
 phone TEXT REFERENCES users(phone) ON UPDATE CASCADE ON DELETE CASCADE,
 sku TEXT, price INTEGER NOT NULL, slot TEXT, PRIMARY KEY(phone,sku), UNIQUE(phone,slot));
CREATE TABLE IF NOT EXISTS cover_clip(
 phone TEXT PRIMARY KEY REFERENCES users(phone) ON UPDATE CASCADE ON DELETE CASCADE,
 clip INTEGER REFERENCES reels(id) ON DELETE CASCADE);
CREATE TABLE IF NOT EXISTS mission_log(
 phone TEXT REFERENCES users(phone) ON UPDATE CASCADE ON DELETE CASCADE,
 mission TEXT, period INTEGER, PRIMARY KEY(phone,mission,period));
"""
ITEMS = {
 'aurora':('bg','Shimol yog‘dusi',12), 'sunset':('bg','Shafaq',15),
 'orbit':('frame','Orbita',20), 'pulse':('frame','Puls',30),
 'mint':('name','Yalpiz',5), 'peach':('name','Marjon',8),
 'binary':('pin','Kod ustasi',25), 'nova':('pin','Yangi yulduz',35)}
FEATURES = ['store','missions','medals','video','race','channel']
RARITY = 'Common Uncommon Rare Epic Mythic Legendary Secret'.split()
TRACKS = [
 ('lessons','O‘qilgan dars','Sahifa',[1,5,15,35,80,150,300]),
 ('tests','Muvaffaqiyatli test','Mantiq',[1,3,10,25,60,100,200]),
 ('works','Qabul qilingan amaliy ish','Ustaxona',[1,3,7,15,30,60,100]),
 ('days','Faol kun','Marom',[1,4,10,21,45,90,180]),
 ('perfect','10 Coin olgan test','Aniqlik',[1,2,5,12,25,50,100]),
 ('xp','Jami XP','Quvvat',[5,25,100,250,500,1000,2500]),
 ('study','Dars o‘qilgan kun','Izlanish',[1,3,7,14,28,60,120]),
 ('claims','Bajarilgan missiya','Safar',[1,4,10,20,40,80,160]),
 ('sections','Bo‘lim sertifikati','Bilim',[1,2,3,5,8,12,20])]
TITLES = ['uchquni','yo‘lboshchisi','muhandisi','me’mori','dahosi','afsonasi','sirboni']
TZ=timezone(timedelta(hours=5))

def flags(rows):
    off={x['k'] for x in rows("SELECT k FROM service_config WHERE k LIKE 'studio.%' AND v='0'")}
    return {k:'studio.'+k not in off for k in FEATURES}

def outfit(rows,p):
    f=flags(rows)
    result={}
    if f['store']:
        result={x['slot']:x['sku'] for x in rows('SELECT slot,sku FROM wardrobe WHERE phone=? AND slot IS NOT NULL',p)}
    if f['video']:
        for x in rows('SELECT clip FROM cover_clip JOIN reels ON id=clip WHERE phone=? AND author=? AND ready=1',p,p):
            result['clip']=x['clip']
    return result

def medals(rows,p,*,creator=False):
    people=rows("""WITH scores AS (
      SELECT phone,sum(delta) xp,count(distinct CASE WHEN reason LIKE 'Test: %' THEN reason END) tests,
      count(distinct CASE WHEN reason LIKE 'Test: %' AND delta=10 THEN reason END) perfect
      FROM points GROUP BY phone),
      reads AS (SELECT phone,count(distinct topic) lessons,count(distinct day) study FROM reading_log GROUP BY phone)
      SELECT u.phone,coalesce(xp,0) xp,coalesce(tests,0) tests,coalesce(perfect,0) perfect,
      coalesce(lessons,0) lessons,coalesce(study,0) study,
      (SELECT count(distinct topic) FROM submissions WHERE phone=u.phone AND status='approved') works,
      (SELECT count(*) FROM days WHERE phone=u.phone) days,
      (SELECT count(*) FROM mission_log WHERE phone=u.phone AND mission!='race') claims,
      (SELECT count(*) FROM course_awards WHERE phone=u.phone) sections,
      (SELECT count(*) FROM mission_log WHERE phone=u.phone AND mission='race') wins
      FROM users u LEFT JOIN scores USING(phone) LEFT JOIN reads USING(phone)
      WHERE role='user' AND blocked=0""")
    me=None if creator else next(x for x in people if x['phone']==p)
    def badge(key,title,goal,r,name):
        count=sum(x[key]>=goal for x in people)
        return dict(id=key+str(r),name=name,condition=title,goal=goal,value=goal if creator else me[key],
                    rarity=RARITY[r],percent=round(100*count/len(people),2) if people else None)
    return [badge(k,t,g,r,n+' '+TITLES[r]) for k,t,n,goals in TRACKS for r,g in enumerate(goals)]+[
        badge('wins','Haftalik bellashuv sovrinini olish',1,6,'Kod kubogi')]

def register(app,learner,admin,body,run,rows,row,now,db):
    @app.route('/api/admin/studio',methods=['GET','POST'])
    def studio_config():
        admin()
        if request.method=='POST':
            d=body()
            if d.get('feature') not in FEATURES or type(d.get('on'))!=bool:abort(400)
            run('INSERT OR REPLACE INTO service_config VALUES(?,?)','studio.'+d['feature'],str(int(d['on'])))
        return jsonify(flags(rows))

    def wallet(p):
        return row("""SELECT coalesce((SELECT sum(delta) FROM points WHERE phone=?),0) xp,
          coalesce((SELECT sum(price) FROM wardrobe WHERE phone=?),0) spent""",p,p)

    def tasks(p,f):
        day=datetime.fromtimestamp(now(),TZ).replace(hour=0,minute=0,second=0,microsecond=0)
        week=day-timedelta(days=day.weekday())
        result=[]
        if f['missions']:
            for key,label,start,pattern,goal,bonus in [
                ('day','Bugun · yangi dars',day,'Dars: %',1,2),
                ('week','Hafta · testdan o‘tish',week,'Test: %',3,10),
                ('month','Oy · amaliy ish',day.replace(day=1),'Amaliy ish: %',4,30)]:
                ts=int(start.timestamp())
                value=row('SELECT count(distinct reason) n FROM points WHERE phone=? AND created>=? AND reason LIKE ? AND delta>0',p,ts,pattern)['n']
                result.append(dict(id=key,label=label,start=ts,value=value,goal=goal,bonus=bonus))
        def board(start):
            return rows("""SELECT p.phone=? me,CASE WHEN o.visible=1 THEN o.handle END handle,
             sum(p.delta) score FROM points p JOIN users u USING(phone) LEFT JOIN portfolios o USING(phone)
             WHERE p.created>=? AND p.created<? AND p.reason LIKE 'Amaliy ish: %' AND p.delta>0
             AND u.blocked=0 AND u.role='user' GROUP BY p.phone ORDER BY score DESC,max(p.created),min(p.id) LIMIT 10""",p,start,start+604800)
        race={}
        if f['race']:
            ts=int(week.timestamp())
            race=dict(current=board(ts),previous=board(ts-604800))
            if race['previous'] and race['previous'][0]['me']:
                result.append(dict(id='race',label='O‘tgan hafta g‘olibi',start=ts-604800,value=1,goal=1,bonus=50))
        for task in result:
            task['claimed']=bool(row('SELECT 1 FROM mission_log WHERE phone=? AND mission=? AND period=?',p,task['id'],task['start']))
        return result,race

    @app.route('/api/studio',methods=['GET','POST'])
    def studio():
        p=learner()
        if request.method=='POST':
            d=body()
            db().execute('BEGIN IMMEDIATE')
            f=flags(rows)
            action=d.get('action')
            sku=d.get('sku')
            if action=='claim':
                task=next((t for t in tasks(p,f)[0] if t['id']==d.get('id') and t['start']==d.get('start')),None)
                if not task or task['claimed'] or task['value']<task['goal']:abort(409)
                db().execute('INSERT INTO mission_log VALUES(?,?,?)',(p,task['id'],task['start']))
                run('INSERT INTO points(phone,delta,reason,created) VALUES(?,?,?,?)',p,task['bonus'],'Missiya: '+task['label'],now())
            elif action=='cover' and f['video']:
                clip=d.get('clip')
                if clip is None:run('DELETE FROM cover_clip WHERE phone=?',p)
                elif type(clip)==int and row('SELECT 1 FROM reels WHERE author=? AND id=? AND ready=1',p,clip):
                    run('INSERT OR REPLACE INTO cover_clip VALUES(?,?)',p,clip)
                else:abort(400)
            elif action in ('buy','wear','remove') and f['store'] and isinstance(sku,str) and sku in ITEMS:
                slot,_,price=ITEMS[sku]
                owned=row('SELECT 1 FROM wardrobe WHERE phone=? AND sku=?',p,sku)
                if action=='buy':
                    w=wallet(p)
                    if owned or w['xp']-w['spent']<price:abort(409)
                    run('INSERT INTO wardrobe VALUES(?,?,?,NULL)',p,sku,price)
                elif owned:
                    db().execute('UPDATE wardrobe SET slot=NULL WHERE phone=? AND slot=?',(p,slot))
                    if action=='wear':db().execute('UPDATE wardrobe SET slot=? WHERE phone=? AND sku=?',(slot,p,sku))
                    db().commit()
                else:abort(403)
            else:abort(400)
            return jsonify(ok=True)
        f=flags(rows)
        w=wallet(p)
        missions,race=tasks(p,f)
        owned={x['sku']:x['slot'] for x in rows('SELECT sku,slot FROM wardrobe WHERE phone=?',p)}
        items=[dict(sku=k,slot=s,name=n,price=v,owned=k in owned,active=bool(owned.get(k))) for k,(s,n,v) in ITEMS.items()]
        return jsonify(flags=f,xp=w['xp'],coins=max(0,w['xp']-w['spent']),missions=missions,race=race,
            medals=medals(rows,p) if f['medals'] else [],items=items if f['store'] else [],
            clips=rows('SELECT id,caption FROM reels WHERE author=? AND ready=1 ORDER BY id DESC',p) if f['video'] else [])

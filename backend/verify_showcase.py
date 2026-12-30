import sqlite3
from io import BytesIO
from flask import Flask,session
from PIL import Image,ImageDraw
import showcase, medal_lab, benefits, studio, market
from flask import abort, request

def check():
    app=Flask(__name__)
    app.secret_key='test'
    db=sqlite3.connect(':memory:')
    db.row_factory=sqlite3.Row
    db.executescript("""
    CREATE TABLE users(phone TEXT PRIMARY KEY,role TEXT,blocked INTEGER);
    CREATE TABLE portfolios(phone TEXT,handle TEXT,visible INTEGER);
    CREATE TABLE points(phone TEXT,delta INTEGER,reason TEXT);
    CREATE TABLE reading_log(phone,topic,day);
    CREATE TABLE submissions(phone,topic,status);
    CREATE TABLE days(phone);
    CREATE TABLE mission_log(phone,mission);
    CREATE TABLE course_awards(phone);
    INSERT INTO users VALUES ('x','admin',0),('a','user',0),('b','user',0);
    ALTER TABLE users ADD COLUMN name TEXT DEFAULT "Test";
      ALTER TABLE users ADD COLUMN birth_date TEXT DEFAULT "";
    INSERT INTO portfolios VALUES ('a','alice',1),('b','bob',0);
    INSERT INTO points(phone,delta) VALUES ('a',50),('a',-10);
    CREATE TABLE admin_cards(phone TEXT,details TEXT,avatar BLOB,cover BLOB,revision INTEGER);
    INSERT INTO admin_cards VALUES('x','{"name":"Test","handle":"saiko","private":"secret"}',NULL,NULL,1);
    """+showcase.SCHEMA+medal_lab.SCHEMA+benefits.SCHEMA+studio.SCHEMA+market.SCHEMA)
    def row(q,*args):
        r=db.execute(q,args).fetchone()
        return dict(r) if r else None
    def run(q,*args):
        cur=db.execute(q,args)
        db.commit()
        return cur
    def actor():
        return row('SELECT * FROM users WHERE phone=?',session['phone'])
    showcase.register(app,actor,row,run,'x',lambda sql,*args:[dict(r) for r in db.execute(sql,args)])
    def learner():
        if actor()['role']!='user' or session.get('admin'):abort(403)
        return actor()['phone']
    def admin():
        if actor()['role']!='admin' or session.get('admin'):abort(403)
        return actor()
    medal_lab.register(app,learner,admin,lambda:request.get_json(),
                       lambda q,*a:[dict(r) for r in db.execute(q,a)],row,run,lambda:10,lambda rows:{'medals':True})
    c=app.test_client()
    def login(phone):
        with c.session_transaction() as s:s['phone']=phone
    login('a')
    url='/api/showcase/'
    profile=c.get(url+'self').json
    assert profile['coins']==40 and not profile['unlocked']
    data=dict(color='#abcdef',ring='3',banner='8',revision='0',pins=['2','0'])
    save=lambda **kw:c.post(url+'self',data={**data,**kw})
    assert save(pins=['10']).status_code==400
    assert save(pins=['76']).status_code==400
    assert save(title='Yaratuvchi').status_code==400
    assert c.post(url+'creator',data=data).status_code==403
    assert c.get(url+'@bob').status_code==404
    assert c.get('/api/admin/medals').status_code==403
    assert c.get(url+'creator').json['pins'][0]==76
    assert 'secret' not in c.get(url+'creator').text
    assert len(c.get('/api/medals').json['items'])==77
    post=lambda i,code:c.post('/api/medals/'+str(i),json=dict(code=code)).status_code
    review=lambda i,status,feedback='':c.post('/api/admin/medals/'+str(i),json=dict(status=status,feedback=feedback)).status_code
    assert post(76,'test')==403 and post(0,' ')==400
    assert post(0,'first')==200 and post(0,'duplicate')==409
    assert review(1,'approved')==403
    login('b')
    assert c.get('/api/medals/0').status_code==404
    login('x')
    assert c.get('/api/admin/medals').json['items'][0]['task']['name']=='Hello Python'
    assert c.get('/api/admin/medals/1').json['code']=='first'
    assert review(1,'returned')==400
    assert review(1,'returned','Test yozing')==200
    login('a')
    assert c.get('/api/medals').json['progress'][0]['feedback']=='Test yozing'
    assert post(0,'second')==200 and post(2,'third')==200
    login('x')
    i,j=[e['id'] for e in c.get('/api/admin/medals').json['items']]
    assert review(i,'approved')==200 and review(i,'approved')==409 and review(j,'approved')==200
    login('a')
    assert post(0,'duplicate')==409
    result=c.get(url+'self').json
    assert result['coins']==40 and result['unlocked']==[0,2] and result['catalog']['2']['percent']==50
    for n,fmt in enumerate(['JPEG','PNG']):
        pic=Image.new('RGB',(320,320),'white')
        ImageDraw.Draw(pic).ellipse((10,10,310,310),outline='red',width=15)
        b=BytesIO()
        pic.save(b,fmt)
        b.seek(0)
        assert save(frame=(b,'ring.'+fmt),revision=str(n)).status_code==200
        im=Image.open(BytesIO(c.get(url+'@alice/frame').data))
        assert im.getpixel((160,160))[3]==0 and im.getpixel((0,0))[3]==0
        assert im.getpixel((16,160))[3]>200
    assert save().status_code==409
    login('b')
    assert c.get(url+'@alice').json['pins']==[2,0]
    assert not c.get(url+'self').json['unlocked']
    db.execute("UPDATE portfolios SET visible=0 WHERE handle='alice'")
    assert c.get(url+'@alice/frame').status_code==404
    login('x')
    assert len(c.get(url+'self').json['unlocked'])==77
    assert save(pins=['11','75'],bio='Saiko').status_code==200
    login('a')
    assert c.get(url+'creator').json['pins']==[76,11,75]
    with c.session_transaction() as s:s['admin']='x'
    assert save().status_code==403
    print('Showcase checks passed')

if __name__=='__main__':
    check()

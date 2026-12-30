"""Run against isolated SQLite using synthetic users and in-memory files."""
import sqlite3
from io import BytesIO
from flask import Flask,session,abort,request,send_file
import student_rooms, market, studio, showcase, admin_card

def check():
    app=Flask(__name__)
    app.secret_key='test'
    db=sqlite3.connect(':memory:')
    db.row_factory=sqlite3.Row
    db.executescript("""
      PRAGMA foreign_keys=ON;
      CREATE TABLE users(phone TEXT PRIMARY KEY,role TEXT,blocked INTEGER);
      INSERT INTO users VALUES ('alice','user',0),('bob','user',0),('eve','user',0),('boss','admin',0),('staff','admin',0);
      CREATE TABLE portfolios(phone TEXT,nickname TEXT,handle TEXT,visible INTEGER);
      INSERT INTO portfolios VALUES ('alice','A','alice_test',1),('bob','B','private_b',0),('eve','E','eve_test',1);
      CREATE TABLE points(phone TEXT,delta INTEGER);
      CREATE TABLE medal_entries(phone TEXT,medal INTEGER,status TEXT,id INTEGER);
      ALTER TABLE users ADD COLUMN name TEXT DEFAULT '';
      ALTER TABLE users ADD COLUMN birth_date TEXT DEFAULT "";
      CREATE TABLE profile_options(phone TEXT PRIMARY KEY,avatar BLOB);
    """+student_rooms.SCHEMA+market.SCHEMA+studio.SCHEMA+showcase.SCHEMA+admin_card.SCHEMA)
    def rows(q,*args):
        return [dict(r) for r in db.execute(q,args)]
    def row(q,*args):
        return next(iter(rows(q,*args)),None)
    def run(q,*args):
        cur=db.execute(q,args)
        db.commit()
        return cur
    def current():
        return row('SELECT * FROM users WHERE phone=?',session['phone'])
    def student():
        if current()['role']!='user':abort(403)
        return session['phone']
    def admin():
        if current()['role']!='admin':abort(403)
        return current()
    class Files:
        def __init__(self):self.data={}
        def put(self,k,f):self.data[k]=f.read()
        def send(self,k,**kw):return send_file(BytesIO(self.data[k]),**kw)
        def remove(self,k):self.data.pop(k)
    files=Files()
    student_rooms.register(app,current,student,admin,row,rows,run,lambda:db,lambda:100,
                           lambda:request.get_json(),'boss',files)
    def login(name):
        client=app.test_client()
        with client.session_transaction() as s:s['phone']=name
        return client
    a,b,e,o,s=map(login,['alice','bob','eve','boss','staff'])
    root='/api/rooms'
    people=a.get(root).json['people']
    assert 'private_b' not in str(people)
    bk=next(i['key'] for i in people if not i['handle'])
    ek=next(i['key'] for i in people if i['handle'])
    def modify(c,action,**kw):return c.post(root,json=dict(action=action,**kw))
    room=dict(title='QA',people=[bk,ek])
    rid=modify(a,'create',**room).json['room']
    url=root+'/'+str(rid)
    assert modify(a,'create',**room).status_code==409
    assert b.get(root).json['items'][0]['state']=='invited'
    assert b.get(url).status_code==403
    assert a.post(url+'/send',data={'content':'wait'}).status_code==409
    assert modify(e,'decline',room=rid).status_code==200
    assert modify(e,'accept',room=rid).status_code==409
    assert modify(b,'accept',room=rid).status_code==200
    assert modify(b,'invite',room=rid,people=[ek]).status_code==403
    assert a.post(url+'/send',data={'content':'hello','file':(BytesIO(b'demo'),'test.txt')}).status_code==200
    assert b.get(url+'/file/1').data==b'demo'
    assert e.get(url+'/file/1').status_code==403
    assert s.get(url).json['messages'][0]['content']=='hello'
    assert b.post(url+'/delete/1').status_code==403
    assert o.post(url+'/send',data={'content':'official'}).status_code==200
    assert s.post(url+'/send',data={'content':'staff'}).status_code==200
    data=b.get(url).json
    assert [m['author']['role'] for m in data['messages']]==['student','owner','admin']
    assert len(data['members'])==2 and 'private_b' not in str(data)
    assert a.post(url+'/delete/1').status_code==200 and not files.data
    assert b.get(url+'/file/1').status_code==404
    def call(c,action,**kw):return c.post(url+'/call',json=dict(action=action,**kw))
    assert call(e,'join').status_code==403
    left=call(a,'join').json['peer']
    right=call(b,'join').json['peer']
    assert call(b,'poll',peer=left,after=0).status_code==403
    assert call(a,'signal',peer=left,target=right,description=dict(type='offer',sdp='test')).status_code==200
    signals=call(b,'poll',peer=right,after=0).json['signals']
    assert len(signals)==1 and signals[0]['source']==left
    assert call(a,'leave',peer=left).status_code==200
    assert not call(b,'poll',peer=right,after=0).json['signals']
    assert modify(b,'leave',room=rid).status_code==200
    assert b.get(url).status_code==403 and not row('SELECT * FROM room_calls')
    print('PASS invitations, access, uploads, roles, deletion, call signaling and leave')
if __name__=='__main__':check()

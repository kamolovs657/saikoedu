import tempfile, os, secrets, io, time
for key in ("TURSO_DATABASE_URL","TURSO_AUTH_TOKEN","RENDER","SECRET_KEY","SAIKO_REQUIRE_EXISTING_DB"):
    os.environ.pop(key,None)
os.environ["SAIKO_DB_MODE"]="local"
tmp=tempfile.TemporaryDirectory()
os.environ.update(DATA_DIR=tmp.name,OWNER_RECOVERY_KEY=secrets.token_hex(32),OWNER_PROFILE_HASH="")
import app as m
owner,student,admin=[m.app.test_client() for i in range(3)]
def post(c,path,data,code=200):
 r=c.post('/api/'+path,json=data,headers={"X-Requested-With":"saiko"})
 assert r.status_code==code,(path,r.status_code,r.data[:200])
 return r.json
pw=secrets.token_hex(12)
def login(c,n):return post(c,'login',dict(code='998',number=n,password=pw))
args=dict(number=m.OWNER,key=os.environ['OWNER_RECOVERY_KEY'],password=pw)
post(owner,'owner/reset',args)
post(owner,'owner/reset',args,409)
assert login(owner,m.OWNER[4:])['owner']
for n,role in [('911111111','admin'),('922222222','user')]:
 post(owner,'admin/students',dict(number=n,role=role,days=30,name='Ali Valiyev',password=pw))
login(student,'922222222');login(admin,'911111111')
post(admin,'admin/team/remove',dict(phone=m.OWNER),403)
post(owner,'admin/team/remove',dict(phone=m.OWNER),403)
post(owner,'admin/team/remove',dict(phone='+998911111111'))
assert admin.get('/api/admin/students').status_code==401
base='admin/student/+998922222222/'
digits=base.replace('+','')
post(student,digits+'update',dict(name='test'),403)
post(owner,digits+'update',dict(name='Ali Valiyev',number='998922222222'))
post(owner,digits+'course',dict(course='web',enabled=True))
post(owner,digits+'topic',dict(topic='WEB-HTML-001',action='skip_test'))
post(owner,base.replace('+','%252B')+'topic',dict(topic='WEB-HTML-001',action='unskip_test'))
post(owner,digits+'topic',dict(topic='WEB-INTRO-001',action='unlock'),400)
assert not any(t.startswith('WEB-INTRO-') for t in owner.get('/api/'+digits[:-1]).json['topics'])
for course in m.COURSE_SECTIONS:post(owner,base+'course',dict(course=course,enabled=True))
t='WEB-HTML-001'
def start():return post(student,'test/start',dict(topic=t))
def state():return student.get('/api/state').json['topics'][t]['tries_left']
assert state()==3
assert student.get('/api/lesson/WEB-INTRO-001').status_code==404
assert not any(t.startswith('WEB-INTRO-') for t in student.get('/api/state').json['topics'])
for query in ('%2B998922222222','+998922222222','998922222222'):
 assert owner.get('/api/admin/student-detail?phone='+query).status_code==200
from homework import brief
visible=[brief(k,a) for k,a in m.TASKS.items() if not k.startswith('WEB-INTRO-')]
assert len(visible)==1105
assert all(t['short'] and 2<=len(t['requirements'])<=3 and t['max_score']==100 and 'admin_only' not in t for t in visible)
print("1105 medium assignments, archived introduction and profile routes OK")
r=start()
post(student,'test/leave',dict(topic=t,token=r['token']))
assert state()==2
with m.app.app_context(): correct=m.lesson_answers(t)
for _ in range(2):post(student,'test',dict(topic=t,token=start()['token'],answers=[(a+1)%4 for a in correct]))
assert state()==0
post(student,'test/start',dict(topic=t),409)
post(owner,base+'topic',dict(topic=t,action='life'))
a=dict(topic=t,token=start()['token'],answers=correct)
assert post(student,'test',a)['passed']
post(student,'test',a,409)
assert state()==1
d=student.get('/api/lesson/'+t)
assert d.json['lesson']['practice'] and b'admin_only' not in d.data
assert student.get('/api/admin/answers/'+t).status_code==403
r=student.post('/api/submit',headers={'X-Requested-With':'saiko'},data={'topic':t,'file':(io.BytesIO(b'test'),'file.txt')})
assert r.status_code==200,r.data
post(owner,'admin/submissions/1/review',dict(approve=True,score=95))
assert student.get('/api/state').json['topics']['WEB-HTML-002']['status']=='open'
assert len(m.TOPICS)==1268 and len(m.TASKS)==1114 and len(m.PROJECTS)==24
print('OK',flush=True)
user=owner.get('/api/admin/students').json['students'][0]
assert user['access_end']-user['access_start']==30*86400
for kind in ['audio','video']:
 suffix='mp3' if kind=='audio' else 'mp4'
 r=owner.post('/api/admin/lesson/'+t,headers={'X-Requested-With':'saiko'},data={'kind':kind,'file':(io.BytesIO(b'demo'),'demo.'+suffix)})
 assert r.status_code==200 and student.get(r.json['lesson'][kind]).data==b'demo'
assert 'questions' not in owner.get('/api/admin/lessons').json['lessons'][t]
assert student.get('/api/lesson/GD-BASIC-001').json['lesson']['practice'][0]['lesson_id']=='GD-BASIC-01'
post(owner,base+'topic',dict(topic='CL-BASIC-010',action='unlock'))
assert len(student.get('/api/lesson/CL-BASIC-010').json['lesson']['practice'])==2
post(owner,base+'access',dict(end='2020-01-01T00:00'))
assert student.get('/api/lesson/'+t).status_code==403
assert student.get('/admin').status_code==200
print('Media, expiry, projects OK')
post(owner,base+'access',dict(end=''))
from PIL import Image
img=io.BytesIO()
Image.new('RGB',(100,120),'blue').save(img,'PNG')
def upload(c):
 return c.post('/api/'+base+'profile',headers={'X-Requested-With':'saiko'},data={'mentor':'Ustoz Ali','photo':(io.BytesIO(img.getvalue()),'a.png')})
assert upload(student).status_code==403
assert upload(owner).status_code==200
me=student.get('/api/standings').json['board'][0]
assert 'phone' not in me and me['mentor']=='Ustoz Ali' and me['xp']==13 and me['works']==1
assert student.get("/api/avatar/"+me["photo"]).status_code==200
assert m.app.test_client().get("/api/avatar/"+me["photo"]).status_code==401
for t,wrong_count,expected in [('WEB-HTML-002',0,10),('WEB-JS-001',1,9)]:
 with m.app.app_context(): correct=m.lesson_answers(t)
 for i in range(wrong_count):correct[i]=(correct[i]+1)%4
 assert post(student,'test',dict(topic=t,token=start()['token'],answers=correct))['xp']==expected
with m.connect() as c:
 for n in range(60):
  phone='+99890123'+str(1000+n)
  c.execute("INSERT INTO users(phone,password_hash,name,created) VALUES(?,?,?,?)",(phone,"disabled","Demo "+str(n),m.now()))
  c.execute("INSERT INTO points(phone,delta,reason,created) VALUES(?,?,?,?)",(phone,40,"Bonus",m.now()))
board=student.get('/api/standings').json['board']
assert len(board)==61 and board[-1]['me'] and board[-1]['rank']==61
print('Coin, photos and 61-student ranking OK')
client=m.app.test_client()
assert all(client.get(route).status_code==200 for route in ('/','/admin','/student','/login','/healthz'))
assert client.get('/api/admin/lessons').status_code==401
assert client.get('/api/media/'+'a'*32+'.mp4').status_code==401
lessons=owner.get('/api/admin/lessons').json['lessons']
assert 'WEB-INTRO-001' not in lessons
assert len(set(m.TOPICS)&set(lessons))==1268
target='/api/admin/lesson/WEB-HTML-001'
for link,expected in [('https://example.org/demo',400),('https://youtu.be/abcdefghijk',200)]:
 response=owner.post(target,data={'kind':'video','link':link},headers={'X-Requested-With':'saiko'})
 assert response.status_code==expected
assert response.json['lesson']['video'].endswith('/embed/abcdefghijk')
assert student.post(target,data={'kind':'video','remove':'1'},headers={'X-Requested-With':'saiko'}).status_code==403
print('1265 lessons and 3 exams, routes, media permissions and link validation OK')

# Anonymous HiBrowser injection and opaque errors stay inspectable.
initial=owner.get('/api/admin/overview').json['errors_24h']
bridge='Uncaught ReferenceError: WebViewJavascriptBridge is not defined'
with m.app.app_context():
 m.log_error('frontend',bridge,'https://example.org/:1:5803\nat <anonymous>:1:5803',agent='Android HiBrowser/v3')
 m.log_error('frontend','Script error.',':0:0\n')
 m.log_error('frontend',bridge,'/assets/index.js:1:123',agent='Android HiBrowser/v3')
reports=owner.get('/api/admin/errors').json['errors']
assert [r['diagnostic'] for r in reports[:3]]==[None,'Manbasi noma’lum','HiBrowser']
assert owner.get('/api/admin/overview').json['errors_24h']==initial+1
print('Diagnostic classification and badge OK')

post(student,'learning',dict(goal=6),400)
post(student,'learning',dict(goal=3))
post(student,'learning',dict(topic='WEB-INTRO-001'),403)
post(student,'learning',dict(topic='WEB-HTML-035'),403)
post(student,'learning',dict(topic=t))
for _ in range(2):post(student,'learning',dict(topic=t,read=True))
stats=student.get('/api/state').json['learning']
assert len(stats['week'])==7 and stats['goal']==3 and stats['last_topic']==t
assert stats['week'][-1]==dict(day=m.today(),read=1,test=3,work=1),stats
post(student,'certificate',dict(section='WEB-HTML'),400)
for topic in m.SECTIONS['WEB-HTML']:post(owner,base+'topic',dict(topic=topic,action='done'))
post(student,'certificate',dict(course='web'),409)
web=[t for sec in m.COURSE_SECTIONS['web'] for t in m.SECTIONS[sec]]
assert len(web)==340 and web[0]=='WEB-HTML-001'
with m.app.app_context():
 m.db().executemany("INSERT OR REPLACE INTO topic_state(phone,topic,done) VALUES(?,?,1)",[('+998922222222',topic) for topic in web[:-1]])
 m.db().commit()
post(student,'certificate',dict(course='web'),409)
post(owner,base+'topic',dict(topic=web[-1],action='done'))
post(student,'certificate',dict(course='web'),409)
final=dict(course="web",action="start")
exam=post(student,"graduation",final)
assert len(exam["questions"])==40 and all(set(q)=={"q","o"} for q in exam["questions"])
assert post(student,"graduation",final)["token"]==exam["token"]
with m.app.app_context():
 correct=[q["answer"] for q in m.json.loads(m.graduation("+998922222222","web")["paper"])]
finish=dict(course="web",action="finish",token=exam["token"],answers=correct)
assert post(student,"graduation",finish)["score"]==40
post(student,"graduation",finish,409)
post(student,'certificate',dict(course='web'),409)
project='https://example.org/demo'
post(student,"graduation",dict(course="web",action="submit",project=project))
decision=dict(course="web",action="approve",project=project,phone="+998922222222")
post(student,"admin/graduation",decision,403)
post(owner,"admin/graduation",decision)
award=post(student,"certificate",dict(course="web"))
assert award==post(student,"certificate",dict(course="web"))
link='/api/verify/'+award['serial']
public=client.get(link).json
assert public['status']=='issued' and public['name']!=award['name'] and 'phone' not in public
post(owner,'admin/graduation',{**decision,'serial':award["serial"],'action':'revoke'})
assert client.get(link).json['status']=='revoked'
post(student,'certificate',dict(course='web'),409)
post(student,'certificate',dict(course='python'),409)
post(owner,'admin/impersonate',dict(phone='+998922222222'))
post(owner,'learning',dict(goal=1),403)
post(owner,'certificate',dict(course='web'),403)
post(owner,'unimpersonate',{})
print("Learning history, goal, certificate eligibility, stable serial and admin isolation OK")

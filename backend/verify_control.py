from verify_campus import m,a,b,c,v,post
from PIL import Image
import io,json
p='+998901234567'
assert b.get('/api/admin/control').status_code==403
def act(op,**args):return post(a,'admin/control',op=op,phone=p,**args)
act('payment',paid=50000,due=100000)
assert next(i for i in a.get('/api/admin/control').json['items'] if i['phone']==p)['paid']==50000
post(a,'admin/control',403,op='share',phone=p)
token=act('share',consent=True)['link']
report=post(v,'guardian',token=token)
assert not set(report)&{'phone','name','paid','due'}
act('revoke')
post(v,'guardian',404,token=token)
act('calendar',**{'Ro‘za':'2027-04-04'})
assert v.get('/api/calendar').json['dates']=={'2027-04-04':'Ro‘za'}
act('message',message='Dars')
assert b.get('/api/hub').json['alerts'][0]['message']=='Dars'
post(a,'admin/student/998901234567/course',course='web',enabled=True)
with m.app.app_context():
 t=next(t for t,r in m.topic_statuses(p).items() if r['status']=='open' and r['has_test'])
 m.run('INSERT OR REPLACE INTO mistakes VALUES(?,?,?)',p,t,'[1]')
 m.run('INSERT INTO points(phone,delta,reason,created) VALUES(?,?,?,?)',p,8,'test',m.now()-86400*60)
assert 'correct' not in post(b,'review',topic=t)['items'][0]
assert 'correct' in post(b,'review',topic=t,n=1,choice=0)['items'][0]
post(c,'review',403,topic=t)
for _ in range(2):post(b,"learning",topic=t,read=True)
with m.app.app_context():assert m.row("SELECT count(*) n FROM points WHERE reason=?","Dars: "+t)["n"]==1
for mode,score in [('month',1),('week',1),('all',9)]:
 assert next(x['xp'] for x in b.get('/api/standings?period='+mode).json['board'] if x['me'])==score
post(b,'community',action='profile',handle='testone',nickname='Ali',visible=True)
pic=io.BytesIO()
Image.new('RGB',(64,64)).save(pic,'PNG')
r=b.post('/api/community',headers={'X-Requested-With':'saiko'},data={'action':'post','title':'Test','content':'Hello','stack':'Python','image':(io.BytesIO(pic.getvalue()),'pic.png')})
assert r.status_code==200,r.data
item=c.get('/api/community?mode=show').json['items'][0]
assert item['picture'] and item['stack']=='Python'
url='/api/project-image/'+str(item['id'])
assert v.get(url).mimetype=='image/webp'
post(c,'community',action='save',id=item['id'])
assert c.get('/api/community?mode=saved').json['items'][0]['id']==item['id']
post(b,'community',action='profile',handle='testone',nickname='Ali',visible=False)
assert v.get(url).status_code==404
print('PASS control, private parent reports, calendar, practice, rankings, project pictures, showcase')
post(b,'notebook',topic='HTML',favorite=True)
assert b.get('/api/notebook').json['notes'][0]['starred']
post(c,'notebook',404,topic='HTML',favorite=True)
assert b.get('/api/community?q=@testtwo').json['people'][0]['handle']=='testtwo'
assert not c.get('/api/community?q=testone').json['people']

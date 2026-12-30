from verify_campus import a,b,c,v,m,post
from datetime import datetime,timedelta

def studio(client=b):
    return client.get('/api/studio').json

post(b,'community',action='profile',handle='testone',nickname='Ali',visible=True)
assert v.get('/api/portfolio/TESTONE').status_code==200
assert v.get('/api/studio').status_code==401
assert b.get('/api/admin/studio').status_code==403
post(c,'studio',409,action='buy',sku='mint',expected=1000)
post(c,'studio',403,action='wear',sku='mint')
post(c,'studio',400,action='cover',clip=123)
with m.app.app_context():
    day=datetime.now(m.TZ)
    last=int((day-timedelta(days=day.weekday()+1)).timestamp())
    for t,n,label in [(m.now(),1,'Dars: CSS'),(last,10,'Amaliy ish: CSS')]:
        m.run('INSERT INTO points(phone,delta,reason,created) VALUES(?,?,?,?)','+998901234567',n,label,t)
d=studio()
assert len(d['medals'])==77 and len(set(i['name'] for i in d['medals']))==77
assert not any(i['unlocked'] for i in d['medals'])
for task in d['missions']:
    claim=dict(action='claim',id=task['id'],start=task['start'])
    post(b,'studio',409,**{**claim,'start':0})
    post(b,'studio',200 if task['id'] in ('day','race') else 409,**claim)
    post(b,'studio',409,**claim)
assert studio()['coins']==63
prices={i['sku']:i['price'] for i in d['items']}
assert len(prices)==8 and min(prices.values())==1000 and max(prices.values())==3000
with m.app.app_context():
    m.run('INSERT INTO points(phone,delta,reason,created) VALUES(?,?,?,?)','+998901234567',3000,'Bonus',m.now())
for old_quote in [{},dict(expected=5)]:
    post(b,'studio',409,action='buy',sku='mint',**old_quote)
assert studio()['coins']==3063
post(b,'studio',action='buy',sku='mint',expected=prices['mint'])
post(b,'studio',409,action='buy',sku='mint',expected=prices['mint'])
assert studio()['coins']==2063 and studio()['xp']==3063
post(b,'studio',action='wear',sku='mint')
assert v.get('/api/portfolio/testone').json['profile']['outfit']['name']=='mint'
post(a,'admin/studio',feature='store',on=False)
post(b,'studio',400,action='buy',sku='peach',expected=prices['peach'])
assert not studio()['items']
post(a,'admin/studio',feature='store',on=True)
post(b,'studio',action='buy',sku='peach',expected=prices['peach'])
post(b,'studio',action='wear',sku='peach')
assert sum(i['active'] for i in studio()['items'])==1
post(b,'studio',action='remove',sku='peach')
assert not any(i['active'] for i in studio()['items'])
print('PASS medals, mission periods, weekly award, inventory, settings, profile')
data=dict(action='publish',title='Tanlov',content='Qaysi?',kind='poll',choices='CSS\nJS')
post(b,'admin/channel',403,**data)
post(a,'admin/channel',400,**{**data,'choices':'CSS'})
post(a,'admin/channel',400,**{**data,'kind':'image','media':'http://example.com'})
post(a,'admin/channel',**data)
def story():return b.get('/api/channel').json['items'][0]
i=story()['id']
for act,value in [('view',None),('view',None),('react','♥'),('vote',0),('vote',1)]:
    post(b,'channel',action=act,id=i,value=value)
assert story()['stats']==[dict(n=1,choice=1,reaction='♥')]
post(c,'channel',400,action='vote',value=2,id=i)
post(b,'channel',action='comment',content='OK',id=i)
j=story()['comments'][0]['id']
post(c,'channel',action='deleteComment',id=j)
assert len(story()['comments'])==1
post(a,'admin/channel',action='deleteComment',id=j)
assert not story()['comments']
post(a,'admin/channel',action='delete',id=i)
assert not b.get('/api/channel').json['items']
print('PASS channel poll, reactions, unique views, comment ownership and moderation')

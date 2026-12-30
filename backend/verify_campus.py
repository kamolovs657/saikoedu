import os, tempfile, secrets
for key in ('TURSO_DATABASE_URL','TURSO_AUTH_TOKEN','RENDER','SECRET_KEY','SAIKO_REQUIRE_EXISTING_DB'):
    os.environ.pop(key,None)
tmp=tempfile.TemporaryDirectory()
pw=secrets.token_hex(12)
os.environ.update(DATA_DIR=tmp.name,SAIKO_DB_MODE='local',ADMIN_PASSWORD=pw,OWNER_PROFILE_HASH='')
import app as m
a,b,c,v=[m.app.test_client() for _ in range(4)]
def post(client,path,expected_status=200,**body):
    r=client.post('/api/'+path,json=body,headers={'X-Requested-With':'saiko'})
    assert r.status_code==expected_status,(path,r.status_code,r.data[:200])
    return r.json
post(a,'login',number=m.OWNER[4:],password=pw,code='998')
for client,n,name in [(b,'901234567','testone'),(c,'901234568','testtwo')]:
    post(a,'admin/students',number=n,password=pw,role='user',days=10,name='Sinov Hisob')
    post(client,'login',number=n,password=pw,code='998')
    post(client,'community',action='profile',handle=name,nickname=name,visible=True)
post(b,'community',action='post',title='CSS',content='test')
i=c.get('/api/community').json['items'][0]['id']
for act in ('reply','like','follow','save','report'):post(c,'community',action=act,id=i,content='Salom')
assert c.get('/api/community').json['items'][0]['liked']
assert c.get('/api/admin/reports').status_code==403
assert a.get('/api/admin/reports').json['items']
r=v.get('/api/portfolio/testone')
assert r.status_code==200 and b'901234567' not in r.data and r.json['profile']['followers']==1
post(b,'community',action='profile',handle='testone',nickname='hidden',visible=False)
assert v.get('/api/portfolio/testone').status_code==404 and not c.get('/api/community').json['items']
post(b,'notebook',topic='HTML',memo='note',revision=0)
post(b,'notebook',topic='HTML',memo='new',revision=1)
post(b,'notebook',409,topic='HTML',memo='stale',revision=1)
assert not c.get('/api/notebook').json['notes']
post(b,'mentor',content='Help')
assert not post(c,'mentor')['items']
post(c,'mentor',403,student='+998901234567')
post(a,'mentor',student='+998901234567',content='Hello')
assert len(post(b,'mentor')['items'])==2
print('PASS privacy, moderation, messaging and notebook revisions')

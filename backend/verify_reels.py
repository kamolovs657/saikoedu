from verify_campus import a,b,c,v,post
from io import BytesIO
MB=1024**2
def profile(visible):
    post(b,'community',action='profile',handle='testone',nickname='Test',color='#acbbee',visible=visible)
profile(True)
assert v.get('/api/portfolio/testone').json['profile']['color']=='#acbbee'
assert b.get('/api/community').json['profile']['color']=='#acbbee'
post(b,'reels',400,size=33*MB)
data=b'\x00\x00\x00\x20ftypisom'+bytes(2*MB)
i=post(b,'reels',size=len(data),caption='Test')['id']
path='reels/'+str(i)
url='/api/'+path+'/video'
post(b,path,409,action='publish')
for n in range(3):
    assert b.post('/api/'+path+'/part/'+str(n),data={'clip':(BytesIO(data[n*MB:n*MB+MB]),'c')},headers={'X-Requested-With':'saiko'}).status_code==200
post(b,path,action='publish')
post(c,'studio',400,action='cover',clip=i)
post(b,'studio',action='cover',clip=i)
assert b.get('/api/my-card').json['profile']['outfit']['clip']==i
assert v.get(url).status_code==401
assert c.get(url).data==data[:2*MB]
assert c.get(url,headers={'Range':'bytes=1000-1100000'}).data==data[1000:1100001]
assert c.get(url,headers={'Range':'bytes=-5'}).data==data[-5:]
assert c.get(url,headers={'Range':'bytes=99999999-'}).status_code==416
post(c,path,action='delete')
post(c,path,action='like')
assert c.get('/api/reels').json['items'][0]['likes']==1
profile(False)
assert c.get(url).status_code==404 and not c.get('/api/reels').json['items']
profile(True)
post(c,path,action='report')
assert c.get(url).status_code==404
assert a.get('/api/admin/reels').json['items'][0]['id']==i
post(a,'admin/reels',id=i,remove=True)
assert b.get(url).status_code==404
assert 'clip' not in b.get('/api/my-card').json['profile']['outfit']
print('PASS reels, privacy, range, moderation')

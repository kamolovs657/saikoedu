from verify_campus import a,b,v,m,post,pw
from io import BytesIO
from PIL import Image

url='/api/admin/card'
def send(client=a,expected=200,**fields):
    data=dict(name='Kamol',handle='saiko',revision='0',theme='gold',frame='orbit',tone='sky',github='https://github.com/saiko')
    data.update(fields)
    response=client.post(url,headers={'X-Requested-With':'saiko'},data=data)
    assert response.status_code==expected,(response.status_code,response.data[:120])
    return response.json

assert v.get(url).status_code==401 and b.get(url).status_code==403
assert a.get(url).json['revision']==0
send(b,403)
send(expected=400,github='https://notgithub.com/')
send(expected=400,website='javascript:void(0)')
send(expected=400,avatar=(BytesIO(b'not-photo'),'fake.png'))
assert a.get(url).json['revision']==0
def image():
    out=BytesIO()
    Image.new('RGB',(720,400),'blue').save(out,'PNG')
    out.seek(0)
    return out,'demo.png'
x=send(avatar=image(),cover=image())
assert x['revision']==1 and x['avatar'] and x['cover'] and 'phone' not in x
send(expected=409)
for kind,size in [('avatar',(480,480)),('cover',(1440,480))]:
    path=url+'/'+kind
    assert v.get(path).status_code==401 and b.get(path).status_code==403
    r=a.get(path)
    assert r.mimetype=='image/webp' and Image.open(BytesIO(r.data)).size==size
post(a,'admin/students',number='911111111',password=pw,role='admin',days=30,name='Other')
other=m.app.test_client()
post(other,'login',number='911111111',password=pw,code='998')
assert other.get(url).json['revision']==0 and other.get(url+'/cover').status_code==404
send(other,name='Other Admin')
assert a.get(url).json['name']=='Kamol'
x=send(revision=1,theme='jade',bio='Test',clear_avatar='1')
assert x['cover'] and not x['avatar'] and x['revision']==2 and x['theme']=='jade'
assert a.get(url+'/avatar').status_code==404
send(expected=409,revision=1)
assert a.get(url).json['bio']=='Test'
print('PASS private admin cards, permissions, revisions, upload, crop and removal')

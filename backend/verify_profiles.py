from verify_campus import a,b,c,v,m,post
from unittest.mock import patch,Mock
import os,io
import services
from PIL import Image
def profile(visible=True,study=False):
    post(b,'community',action='profile',handle='testone',nickname='Ali Test',languages='Python, JavaScript',visible=visible,study=study)
profile()
path='/api/portfolio/testone'
def read():return v.get(path).json['profile']
assert not any(k in read() for k in ('phone','level','courses','awards','achievements'))
profile(study=True)
assert read()['level']==1 and read()['languages']=='Python, JavaScript'
assert post(c,'connections/testone',follow=True)['following']
assert not post(c,'connections/testone',follow=False)['following']
for kind in ('avatar','cover'):
    data=io.BytesIO()
    Image.new('RGB',(100,100)).save(data,'PNG')
    r=b.post('/api/profile-image',headers={'X-Requested-With':'saiko'},data={'kind':kind,'image':(io.BytesIO(data.getvalue()),'test.png')})
    assert r.status_code==200 and v.get(path+'/image/'+kind).status_code==200
profile(False)
assert v.get(path).status_code==404 and v.get(path+'/image/avatar').status_code==404
assert c.get('/api/connections/testone').status_code==404
other=next(x for x in c.get('/api/standings').json['board'] if not x['me'])
assert other['handle'] is None and not any(k in other for k in ('phone','photo','tests','mentor','done','works'))
assert 'ai' not in b.get('/api/hub').json
print('PASS private and public profiles, images and following')

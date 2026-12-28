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
with patch.dict(os.environ,CLOUDFLARE_ACCOUNT_ID='a'*32,CLOUDFLARE_API_TOKEN='mock',OPENAI_API_KEY='no-fallback'):
    assert b.get('/api/hub').json['provider']=='Cloudflare Workers AI'
    response=Mock(status_code=200)
    response.json.return_value={'choices':[{'message':{'content':'Salom'}}],'usage':{'total_tokens':45}}
    with patch.object(services.requests,'post',return_value=response) as f:
        assert post(b,'tutor',question='HTML nima?')['answer']=='Salom'
        assert f.call_args.args[0].startswith('https://api.cloudflare.com/') and f.call_count==1
        response.status_code=429
        post(c,'tutor',429,question='CSS?')
        assert f.call_count==2
print('PASS private and public profile, images, following, mocked Cloudflare and rate limits')

"""Local integration suite, no provider secrets or live requests."""
from verify_campus import a,b,c,v,post,m
import os,json,base64
from unittest.mock import patch,Mock
import services
for key in ('TELEGRAM_BOT_TOKEN','GITHUB_CLIENT_ID','GITHUB_CLIENT_SECRET'):os.environ.pop(key,None)
assert v.get('/api/hub').status_code==401
for url in ('/api/arena','/api/practice-battle','/api/arena?staff=1'):
 assert b.get(url).status_code==a.get(url).status_code==404
assert v.get('/battle').status_code==302
assert b.get('/api/hub').json['alerts']
assert len(b.get('/api/hub').json['publicKey'])==87
post(b,'hub',400,op='web',subscription={'endpoint':'https://example.org'})
post(b,'mentor',content='Check',file=base64.b64encode(b'sample').decode(),filename='test.txt')
i=post(b,'mentor')['items'][0]['id']
assert c.get(f'/api/chat-file/{i}').status_code==404
assert a.get(f'/api/chat-file/{i}').data==b'sample'
assert b.get(f'/api/chat-file/{i}').data==b'sample'
assert not any(rule.rule=='/api/tutor' for rule in m.app.url_map.iter_rules())
post(b,'github',503,op='connect')
with patch.dict(os.environ,GITHUB_CLIENT_ID='demo',GITHUB_CLIENT_SECRET='demo'):

 def response(data):
    r=Mock(status_code=200)
    r.json.return_value=data
    return r
 assert 'code_challenge=' in post(b,'github',op='connect')['url']
 with b.session_transaction() as sess:state=sess['gh'][0]
 with patch.object(services.requests,'post',return_value=response({'access_token':'temporary'})),patch.object(services.requests,'get',return_value=response({'login':'octocat','id':123})):
    assert b.get('/api/github/return?code=1&state='+state).status_code==302
    assert b.get('/api/hub').json['login']=='octocat'
    assert b.get('/api/github/return?code=1&state='+state).status_code==400
print('PASS retired routes, private attachments, alerts, mocked OAuth')

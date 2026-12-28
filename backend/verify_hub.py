"""Local integration suite, no provider secrets or live requests."""
from verify_campus import a,b,c,v,post,m
import os,json,base64
from unittest.mock import patch,Mock
import services
for key in ('OPENAI_API_KEY','TELEGRAM_BOT_TOKEN','GITHUB_CLIENT_ID','GITHUB_CLIENT_SECRET'):os.environ.pop(key,None)
assert v.get('/api/hub').status_code==401
assert b.get('/api/arena?staff=1').status_code==403
assert a.get('/api/arena').status_code==403
assert b.get('/api/hub').json['alerts']
assert len(b.get('/api/hub').json['publicKey'])==87
post(b,'hub',400,op='web',subscription={'endpoint':'https://example.org'})
post(b,'mentor',content='Check',file=base64.b64encode(b'sample').decode(),filename='test.txt')
i=post(b,'mentor')['items'][0]['id']
assert c.get(f'/api/chat-file/{i}').status_code==404
assert a.get(f'/api/chat-file/{i}').data==b'sample'
assert b.get(f'/api/chat-file/{i}').data==b'sample'
post(b,'tutor',503,question='Hello')
post(b,'github',503,op='connect')
with patch.dict(os.environ,OPENAI_API_KEY='test',GITHUB_CLIENT_ID='demo',GITHUB_CLIENT_SECRET='demo'):
 post(a,'admin/services',daily=1,global_limit=2)
 events=b.get('/api/arena').json['events']
 assert len(events)==2
 cid=post(b,'arena',op='create',category='Python')['id']
 post(c,'arena',op='start',id=cid)
 result=post(b,'arena',op='start',id=cid)
 assert 'answers' not in result and len(result['questions'])==5
 post(b,'tutor',409,question='help')
 with m.app.app_context():
    answers=[item[1] for item in json.loads(m.row('SELECT paper FROM contests WHERE id=?',cid)['paper'])]
 assert post(b,'arena',op='finish',id=cid,answers=answers)['score']==5
 post(c,'arena',op='finish',id=cid,answers=['x']*5)
 post(b,'arena',409,op='finish',id=cid,answers=answers)
 assert post(c,'arena',op='board',id=cid)['board'][0]['prize']==5
 with m.app.app_context():
    assert m.row('SELECT count(*) n FROM points WHERE reason=?','Coding Battle #'+str(cid))['n']==1
 rid=post(a,'arena?staff=1',op='create',title='Test',category='HTML',hours=2,duration=30,tasks=[['tag','main']])['id']
 post(c,'arena',op='start',id=rid)
 with m.app.app_context():m.run('UPDATE runs_arena SET started=started-31 WHERE contest=?',rid)
 post(c,'arena',409,op='finish',id=rid,answers=['main'])
 def response(data):
    r=Mock(status_code=200)
    r.json.return_value=data
    return r
 with patch.object(services.requests,'post',return_value=response({'output':[{'content':[{'type':'output_text','text':'test'}]}],'usage':{'total_tokens':21}})):
    assert post(b,'tutor',question='python')['answer']=='test'
    post(b,'tutor',429,question='python')
 assert a.get('/api/admin/services').json['tokens']==21
 assert 'code_challenge=' in post(b,'github',op='connect')['url']
 with b.session_transaction() as sess:state=sess['gh'][0]
 with patch.object(services.requests,'post',return_value=response({'access_token':'temporary'})),patch.object(services.requests,'get',return_value=response({'login':'octocat','id':123})):
    assert b.get('/api/github/return?code=1&state='+state).status_code==302
    assert b.get('/api/hub').json['login']=='octocat'
    assert b.get('/api/github/return?code=1&state='+state).status_code==400
print('PASS duels, scores, reward replay, timing, private attachments, alerts, mocked AI + OAuth and limits')

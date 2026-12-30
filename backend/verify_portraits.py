"""Integration tests against verify_campus's temporary database."""
from verify_campus import a, b, c, v, m, post

phone='+998901234567'
with m.app.app_context():
    m.run('INSERT INTO points(phone,delta,reason,created) VALUES(?,?,?,?)',phone,20000,'Dars: sinov',m.now())

def get(client,path):
    r=client.get('/api/'+path)
    assert r.status_code==200,(path,r.status_code,r.data[:200])
    return r.json

items=get(b,'market')['items']
assert sum(i['slot']=='banner' and i['motion'] for i in items)==14
for item in ['f1','a1','b6']:
    post(b,'market',action='buy',item=item,expected=next(i['price'] for i in items if i['id']==item))
    post(b,'market',action='wear',item=item)
for item in ['f5','a7','b7']:
    post(a,'market',action='wear',item=item)

# A hidden portfolio can use shop art without publishing anything else.
private={'equipped':dict(frame='f1',avatar='a1')}
owner=dict(frame='f5',avatar='a7')
assert get(a,'admin/card')['equipped']==dict(owner,banner='b7')
people=get(c,'people')
assert people['creator']['equipped']==owner
one=people['items'][0]
assert one['badge']==private and phone not in str(one) and 'testone' not in str(one)
key=one['key']
assert get(c,'rooms/member/'+key)['badge']==private
assert get(c,'rooms')['people'][0]['badge']==private
peer='people/'+key+'/messages'
assert post(c,peer,content='Salom')['peer']==private
two=get(b,'people')['items'][0]['key']
assert get(b,'people/'+two+'/messages')['mine']==private
board=get(c,'standings?period=week')['board']
assert board[0]['badge']==private and 'phone' not in board[0] and 'photo' not in board[0]
assert get(a,'admin/overview')['board'][0]['badge']==private
assert next(i for i in get(a,'admin/students')['students'] if i['phone']==phone)['badge']==private
assert get(a,'admin/student-detail?phone='+phone[1:])['student']['badge']==private
assert post(a,'mentor',student='')['items'][0]['badge']==private
assert post(a,'mentor',student=phone)['student']['badge']==private
assert post(b,'mentor')['student']['badge']==private
rid=post(b,'rooms',action='create',title='Study',people=[two])['room']
post(c,'rooms',action='accept',room=rid)
path='rooms/'+str(rid)
for client in [a,b]:
    response=client.post('/api/'+path+'/send',data={'content':'Salom'},headers={'X-Requested-With':'saiko'})
    assert response.status_code==200
assert get(c,'rooms')['items'][0]['badge']==private
group=get(c,path)
assert group['messages'][0]['author']['badge']['equipped']==owner
assert group['messages'][1]['author']['badge']==private
assert next(i for i in group['members'] if i['key']==key)['badge']==private
assert phone not in str(group) and 'testone' not in str(group)
# Existing messages should follow every new choice including removal.
post(b,'market',action='remove',item='f1')
assert get(c,path)['messages'][1]['author']['badge']==dict(equipped=dict(avatar='a1'))
post(b,'community',action='profile',handle='testone',nickname='Saidbek',visible=True)
post(b,'market',action='remove',item='a1')
badge=get(c,peer)['peer']
assert badge['handle']=='testone' and not badge['equipped']
assert get(v,'portfolio/testone')['profile']['equipped']==dict(banner='b6')
print('PASS 14 animated banners, ranking, admin, private and group chats, mentor, removal, privacy')

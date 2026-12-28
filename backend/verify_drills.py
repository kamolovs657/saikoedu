import drills
from verify_campus import m,a,b,c,post
for t in drills.source():
    items=drills.make(t)
    assert len(items)==len({q['q'] for q in items})==10,t
    assert all(len(set(i['o']))==4 and i['answer'] in range(4) and i['explanation'] for i in items),t
post(a,'admin/student/998901234567/course',course='python',enabled=True)
t='PY-BASIC-001'
assert b.get('/api/lesson/'+t).json['lesson']['has_drill']
post(c,'drill',403,topic=t)
q=post(b,'drill',topic=t)['items']
assert len(q)==10 and not any('answer' in x for x in q)
post(b,'drill',400,topic=t,answers=[0])
assert post(b,'drill',topic=t,answers=[x['answer'] for x in drills.make(t)])['score']==10
print('PASS',len(drills.source()),'self-checks, access, scoring')

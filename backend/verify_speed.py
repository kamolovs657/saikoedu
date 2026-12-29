from verify_campus import a,b,c,v,post,m
import json,sys
post(a,'admin/student/998901234567/course',course='web',enabled=True)
sql=[]
original=m.connect
def instrument():
    db=original()
    db.set_trace_callback(sql.append)
    return db
m.connect=instrument
def measured(path):
    sql.clear()
    r=b.get('/api/'+path)
    assert r.status_code==200,r.data[:250]
    print(path,len(sql),'SQL statements',len(r.data),'bytes')
    return r.json
user=measured('me')
state=measured('state?live=1')
assert 'web' in state['courses']
if '--baseline' not in sys.argv:
    initial=measured('me?start=1&live=1')
    assert initial.pop('initialState')==state and initial==user
    assert 'initialState' not in a.get('/api/me?start=1').json
    assert v.get('/api/me?start=1').status_code==401
    assert c.get('/api/me?start=1').json['initialState']['courses']==[]
    assert not any('901234568' in str(row) for row in state['board'])

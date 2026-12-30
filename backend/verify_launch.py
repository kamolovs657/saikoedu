"""Compare the actual student catalog against a temporary school, including old topics."""
import json, subprocess
from pathlib import Path
from verify_campus import a,b,m,post

catalog = json.loads(subprocess.check_output([
    'node','--input-type=module','-e',
    "import {STUDENT_COURSES as c} from './src/catalog.js';console.log(JSON.stringify(c))"
], cwd=Path(__file__).resolve().parents[1]/'frontend'))
seen=set()
missing=[]
videos=set()
for course in catalog:
    name=course['id']
    ids=[t['id'] for s in course['sections'] for t in s['topics']]
    assert set(ids)==set(m.program_ids(name)),name
    for key in ids:
        assert key not in seen
        seen.add(key)
        data=a.get('/api/lesson/'+key).json['lesson']
        assert any(p.get('text','').strip() for p in data['content'] if p['type']!='heading'),key
        if not key.endswith('-FINAL'):
            if data['video']:
                assert data['video'] not in videos,key
                videos.add(data['video'])
            else:
                missing.append(key)
    if name in ('linux','docker','devops','flutter','ai'):
        assert len(ids)==20 and len(m.paper(name))==40
        assert b.get('/api/lesson/'+ids[0]).status_code==403
        post(a,'admin/student/+998901234567/course',course=name,enabled=True)
        assert b.get('/api/lesson/'+ids[0]).json['lesson']['practice']
        assert all(k in m.TASKS for k in ids)
print('PASS',len(catalog),'courses',len(seen),'topics including finals')

assert not missing, f'{len(missing)} missing videos. First topics: {missing[:5]}'

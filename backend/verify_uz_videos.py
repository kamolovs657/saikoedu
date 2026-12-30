"""Rehearse importing into an existing school database without external requests."""
import json, re, sqlite3
from pathlib import Path
import lesson_videos as videos
import course_extension

base=Path(__file__).parent
seed=json.loads((base/'lesson_seed.json').read_text())
seed.update(course_extension.lessons)
links=json.loads((base/'uz_videos.json').read_text())
links.update(json.loads((base/'new_guides.json').read_text()))
updates=json.loads((base/'topic_videos.json').read_text())
extras=json.loads((base/"extra_matches.json").read_text())
assert len({new for old,new in updates.values()})==len(updates)
assert all(t in links and re.fullmatch(r'[a-zA-Z0-9_-]{11}',new) for t,(_,new) in updates.items())
assert set(links)<=seed.keys()
assert all(re.fullmatch(r'[\w-]{11}',v,re.ASCII) and type(s)==int and s>=0 for v,s in links.values())
assert not any(t.endswith('-FINAL') for t in links)
db=sqlite3.connect(':memory:')
db.executescript("""
CREATE TABLE lessons(topic TEXT PRIMARY KEY, data TEXT NOT NULL);
CREATE TABLE service_config(k TEXT PRIMARY KEY,v TEXT);
CREATE INDEX lesson_video ON lessons(json_extract(data,'$.video'));
CREATE INDEX lesson_audio ON lessons(json_extract(data,'$.audio'));
""")
old='WEB-TS-001'
seed[old]['video']='/api/media/old.mp4'
db.executemany('INSERT INTO lessons VALUES(?,?)',[(t,json.dumps(d)) for t,d in seed.items()])
db.commit()
videos.install_legacy(db)
for t,d in db.execute("SELECT topic,data FROM lessons"):
    cur=videos.annotate(json.loads(d))
    if t.startswith('AI-'):
        assert cur['video']==videos.EMBED+json.loads((base/'ai_videos.json').read_text())[t]
        cur['video']=seed[t]['video']
    if t in links and t!=old:
        code,start=links[t]
        expected=code
        for mapping in [updates,extras]:
            if t in mapping and mapping[t][0]==expected:
                expected=mapping[t][1]
        if expected!=code:
            assert 'video_start' not in cur and cur['video']==videos.EMBED+expected
        else:
            assert cur.pop('video_start')==start and cur['video']==videos.EMBED+code
        cur['video']=seed[t]['video']
    assert cur==seed[t],t
db.execute("UPDATE lessons SET data=json_set(data,'$.video','') WHERE topic='WEB-TS-002'")
db.commit()
videos.install_legacy(db)
assert not db.execute("SELECT json_extract(data,'$.video') FROM lessons WHERE topic='WEB-TS-002'").fetchone()[0]
print('PASS import, existing video, chapter offsets, unchanged content and later removal')

plan=json.loads((base/"unique_sources.json").read_text())
additions=json.loads((base/'topic_additions.json').read_text())
assert all(t in plan and not plan[t][1] for t in additions)
ids=[v for old,v in plan.values() if v]+list(additions.values())
assert len(ids)==len(set(ids)) and all(re.fullmatch('[a-zA-Z0-9_-]{11}',v) for v in ids)
assert len([k for k in plan if k.startswith("SMM-") and plan[k][1]])==20
db.executemany("UPDATE lessons SET data=json_set(data,'$.video',?) WHERE topic=?",
               [(videos.EMBED+before,t) for t,(before,after) in plan.items() if t!=old])
db.commit()
videos.install(db)
original=db.execute("SELECT v FROM service_config WHERE k=?",(videos.UNIQUE_BATCH,)).fetchone()
assert original and json.loads(original[0])
for t,url in db.execute("SELECT topic,json_extract(data,'$.video') FROM lessons"):
    if t==old:
        assert url==seed[t]["video"]
    elif t in plan:
        expected=additions.get(t,plan[t][1])
        assert url==(videos.EMBED+expected if expected else ''),t
db.execute("UPDATE lessons SET data=json_set(data,'$.video','') WHERE topic='SMM-1-001'")
db.commit()
videos.install(db)
assert not db.execute("SELECT json_extract(data,'$.video') FROM lessons WHERE topic='SMM-1-001'").fetchone()[0]
print("PASS unique links, backup, uploads and later removals")
topic="WEB-CSS-002"
url=videos.EMBED+plan[topic][1]
db.execute("INSERT INTO lessons VALUES('retired',?)",(json.dumps(dict(video=url)),))
db.execute("UPDATE lessons SET data=json_set(data,'$.video','') WHERE topic=?",(topic,))
db.execute("UPDATE service_config SET v=? WHERE k=?",(json.dumps({topic:[url,None]}),videos.UNIQUE_BATCH))
db.commit()
videos.install(db,set(plan))
assert db.execute("SELECT json_extract(data,'$.video') FROM lessons WHERE topic=?",(topic,)).fetchone()[0]==url
print('PASS retired rows do not block active lessons')
first,second,third=list(additions)[:3]
db.execute("DELETE FROM service_config WHERE k='youtube_topic_additions_01'")
db.execute("UPDATE lessons SET data=json_set(data,'$.video','/api/media/local.mp4') WHERE topic=?",(first,))
db.execute("UPDATE lessons SET data=json_set(data,'$.video','') WHERE topic=?",(second,))
db.execute("UPDATE lessons SET data=json_set(data,'$.video',?) WHERE topic=?",(videos.EMBED+additions[second],third))
db.commit()
videos.install(db,set(plan))
for t,expected in [(first,'/api/media/local.mp4'),(second,''),(third,videos.EMBED+additions[second])]:
    assert db.execute("SELECT json_extract(data,'$.video') FROM lessons WHERE topic=?",(t,)).fetchone()[0]==expected
print("PASS additional links respect uploads and duplicate ownership")

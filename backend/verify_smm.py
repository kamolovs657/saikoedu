"""Test with temporary accounts and a local database."""
from verify_campus import a,b,c,v,m,pw,post

dob="2008-02-29"
new=post(a,"admin/students",number="901234569",password=pw,name="Sinov",birth_date=dob)
assert a.get("/api/admin/student/"+new["phone"]).json["student"]["birth_date"]==dob
base="admin/student/+998901234567/"
post(c,base+"update",403,name="Sinov",birth_date=dob)
for invalid in ["2023-02-29","2999-12-31","01.01.2000",None]:
    post(a,base+"update",400,name="Sinov",birth_date=invalid)
post(a,base+"update",name="Sinov",birth_date=dob)
post(a,base+"update",name="Test")
key=next(i["key"] for i in c.get("/api/people").json["items"] if i["name"]=="Test")
assert c.get("/api/rooms/member/"+key).json["birth_date"]==dob
post(b,"community",action="profile",handle="testone",nickname="testone",visible=True)
assert c.get("/api/showcase/@testone").json["birth_date"]==dob
assert v.get("/api/showcase/@testone").status_code==401
assert dob.encode() not in v.get("/api/portfolio/testone").data
post(a,base+"update",name="Test",birth_date="")
assert not c.get("/api/showcase/@testone").json["birth_date"]
topics=m.program_ids("smm")
assert len(topics)==20 and len(m.paper("smm"))==40
assert b.get("/api/lesson/"+topics[0]).status_code==403
post(a,base+"course",course="smm",enabled=True)
assert b.get("/api/lesson/"+topics[0]).json["lesson"]["practice"]
for t in topics:
    assert a.get("/api/lesson/"+t).json["lesson"]["content"]
print("PASS birth dates, access, SMM lessons and final exam")

lessons=a.get('/api/admin/lessons').json['lessons']
links=[d["video"] for d in lessons.values() if d.get("video")]
print("Catalog:",len(lessons),len(links),len(set(links)))
assert len(links)==len(set(links))
# Unlock subsequent topics only in the disposable test database.
with m.app.app_context():
    for t in topics:
        m.run("INSERT INTO topic_state(phone,topic,unlocked) VALUES(?,?,1) ON CONFLICT(phone,topic) DO UPDATE SET unlocked=1", "+998901234567",t)
assert all(b.get("/api/lesson/"+t).json["lesson"]["video"]==lessons[t]["video"] for t in topics)
link=lessons[topics[0]]["video"]
result=a.post('/api/admin/lesson/'+topics[1],data={'kind':'video','link':'https://youtu.be/'+link[-11:]},headers={'X-Requested-With':'saiko'})
assert result.status_code==409,result.status_code
empty=next(k for k,d in lessons.items() if not d.get('video') and not k.endswith('-FINAL'))
assert post(a,'admin/youtube-import',links={empty:link})['added']==0
print("PASS student videos, duplicate guard and restore")

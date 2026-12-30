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

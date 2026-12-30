"""Exercise v10 features in a temporary database. Never access production."""
import os, tempfile, secrets, io, json, zipfile
from pathlib import Path
from contextlib import closing

for key in ("TURSO_DATABASE_URL","TURSO_AUTH_TOKEN","RENDER","SECRET_KEY","SAIKO_REQUIRE_EXISTING_DB"):
    os.environ.pop(key,None)
os.environ["SAIKO_DB_MODE"]="local"
with tempfile.TemporaryDirectory() as tmp:
    os.environ.update(DATA_DIR=tmp, ADMIN_PASSWORD=secrets.token_hex(16), HTTPS="0")
    os.environ.pop("SAIKO_REQUIRE_EXISTING_DB",None)
    import app as m
    owner, student, outsider = [m.app.test_client() for _ in range(3)]
    H={"X-Requested-With":"saiko"}
    def post(c,path,data,code=200):
        r=c.post("/api/"+path,json=data,headers=H)
        assert r.status_code==code,(path,r.status_code,r.data[:300])
        return r.json
    pw=os.environ["ADMIN_PASSWORD"]
    post(owner,"login",dict(code="998",number=m.OWNER[4:],password=pw))
    phones=["922222222","933333333"]
    post(owner,"admin/students",dict(number=phones[0],role="user",days=30,name="Sinov",password=pw))
    post(owner,"admin/students",dict(number=phones[1],role="admin",name="Admin sinov",password=pw))
    for c,n in [(student,phones[0]),(outsider,phones[1])]:
        post(c,"login",dict(code="998",number=n,password=pw))
    base="admin/student/+998"+phones[0]+"/"
    section_ids={"blender":"BLENDER-3D","cyber":"CYBER-SEC","kali":"KALI-LINUX"}
    for k,sec in section_ids.items():
        post(owner,base+"course",dict(course=k,enabled=True))
        topics=m.SECTIONS[sec];first=topics[0];final=topics[-1]
        state=student.get("/api/state").json
        assert state["topics"][first]["status"]=="open" and final not in state["topics"]
        assert student.get("/api/lesson/"+topics[1]).status_code==403
        assert len(student.get("/api/lesson/"+first).json["lesson"]["questions"])==10
        post(owner,base+"topic",dict(topic=topics[1],action="skip_test"),409)
        post(student,base+"topic",dict(topic=first,action="skip_test"),403)
        attempt=post(student,"test/start",dict(topic=first))
        post(owner,base+"topic",dict(topic=first,action="skip_test"))
        s=student.get("/api/state").json
        assert s["topics"][first]["test_skipped"] and s["topics"][first]["tries_left"]==3
        assert s["topics"][first]["best"]==0 and s["xp"]==0
        with closing(m.connect()) as c:
            assert c.execute("select passed,done from topic_state where topic=?",(first,)).fetchone()[:]==(0,0)
            assert not c.execute("select 1 from sessions_test where topic=?",(first,)).fetchone()
        post(student,"test/start",dict(topic=first),409)
        post(owner,base+"topic",dict(topic=first,action="unskip_test"))
        assert student.get("/api/state").json["topics"][first]["status"]=="open"
        post(owner,base+"topic",dict(topic=first,action="skip_test"))
        r=student.post("/api/submit",headers=H,data={"topic":first,"file":(io.BytesIO(b"demo"),"work.txt")})
        assert r.status_code==200,r.data
        post(owner,base+"topic",dict(topic=first,action="unskip_test"),409)
        post(owner,base+"topic",dict(topic=final,action="unlock"))
        assert len(student.get("/api/lesson/"+final).json["lesson"]["questions"])==40
        exam=post(student,"test/start",dict(topic=final))
        assert 1798 <= exam["expires_at"]-m.now()<=1800
        with m.app.app_context(): answers=m.lesson_answers(final)
        assert len(answers)==40
        with closing(m.connect()) as c:
            c.execute("UPDATE sessions_test SET started=? WHERE topic=?", (m.now()-1801,final));c.commit()
        post(student,"test",dict(topic=final,token=exam["token"],answers=answers),409)
        # Reset state for subsequent iterations; still no scores from waiving or timeout.
        exam=post(student,"test/start",dict(topic=final))
        post(owner,base+"topic",dict(topic=final,action="skip_test"))
        assert student.get("/api/state").json["topics"][final]["status"]=="done"
        print(sec,"lesson test, waiver, undo, permissions, 40-question/30-minute final OK")
    links={"BLENDER-3D-001":"https://www.youtube-nocookie.com/embed/abcdefghijk","CYBER-SEC-001":"https://www.youtube-nocookie.com/embed/12345678901"}
    # Simulate two missing links in this temporary school before recovery.
    for topic in links:
        resp=owner.post("/api/admin/lesson/"+topic,data=dict(kind="video",remove="1"),headers={"X-Requested-With":"saiko"})
        assert resp.status_code==200
    post(student,"admin/youtube-import",{"links":links},403)
    post(outsider,"admin/youtube-import",{"links":links},403)
    assert post(owner,"admin/youtube-import",{"links":links})["added"]==2
    assert post(owner,"admin/youtube-import",{"links":{"BLENDER-3D-001":"https://www.youtube-nocookie.com/embed/00000000000"}})["existing"]==1
    assert owner.get("/api/admin/lessons").json["lessons"]["BLENDER-3D-001"]["video"]==links["BLENDER-3D-001"]
    post(owner,"admin/youtube-import",{"links":{"BLENDER-3D-001":"https://example.com/video"}},400)
    print("YouTube recovery imports missing links only, owner-only, validates URLs OK")
    assert outsider.get("/api/admin/backup").status_code==403
    assert student.get("/api/admin/backup").status_code==403
    r=owner.get("/api/admin/backup")
    assert r.status_code==200,r.data[:100]
    with zipfile.ZipFile(io.BytesIO(r.data)) as z:
        assert z.testzip() is None and "saiko.db" in z.namelist() and "secret.key" not in z.namelist()
        assert len([n for n in z.namelist() if n.startswith("uploads/")])==3
    from backup_data import create_backup,restore
    with tempfile.TemporaryDirectory() as d:
        archive=Path(d)/"backup.zip"; restored=Path(d)/"restore"
        create_backup(Path(tmp),archive)
        restore(archive,restored)
        assert (restored/"secret.key").read_bytes()==(Path(tmp)/"secret.key").read_bytes()
        assert len(list((restored/"uploads").iterdir()))==3
        try:restore(archive,restored)
        except FileExistsError:pass
        else:raise AssertionError("Restored over an existing database")
    print("Owner-only backup, separate full restore and overwrite prevention OK")

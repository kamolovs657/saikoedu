"""Offline reproducible Turso-mode integration test.

Uses the actual libsql Python driver with an isolated temporary backing file standing in
for the remote endpoint. No production environment or credentials are ever used.
Two different worker processes and two different local DATA_DIRs exercise durability.
A live Turso acceptance check must still be performed by the service owner.
"""
import io
import json
import os
import secrets
import sqlite3
import subprocess
import sys
import tempfile
import zipfile
from pathlib import Path

TEST_PHONE="901234567"
TEST_FULL="+998"+TEST_PHONE
TOPIC="BLENDER-3D-001"
LINK="https://www.youtube-nocookie.com/embed/abcdefghijk"
WORK=b"test-work\0"*35000
AUDIO=b"test-audio\0"*35000
H={"X-Requested-With":"saiko"}

def child(phase,root):
    import libsql
    import db_adapter as a
    root=Path(root)
    # Explicit test transport override; application code never accepts a local Turso URL.
    cloud=root/("wrong-empty-cloud.db" if phase=="wrongdb" else "isolated-cloud.db")
    if phase=="fail":
        def fail(url,token):raise a.RemoteDatabaseError("Synthetic network failure")
        a.remote_connect=fail
    else:
        a.remote_connect=lambda url,token: a.LibsqlConnection(libsql.connect(str(cloud)))
    local=root/("local-"+phase)
    os.environ.update(SAIKO_DB_MODE="turso",TURSO_DATABASE_URL="libsql://synthetic-test.turso.io",
                      TURSO_AUTH_TOKEN="synthetic-token",SECRET_KEY="a"*64,
                      ADMIN_PASSWORD=("Testing-admin-pw1" if phase=="create" else "Different-admin-pw2"),
                      DATA_DIR=str(local),HTTPS="0",SAIKO_REQUIRE_EXISTING_DB=("0" if phase=="create" else "1"))
    if phase=="missing":
        os.environ.pop("TURSO_AUTH_TOKEN")
    if phase in ("fail","missing","wrongdb"):
        try:import app
        except (RuntimeError,a.RemoteDatabaseError):
            assert not (local/"saiko.db").exists()
            print(phase,": startup stopped, no fallback")
            return
        raise AssertionError("Startup should fail closed")
    import app as m
    owner,student=m.app.test_client(),m.app.test_client()
    def post(client,url,data,code=200):
        response=client.post("/api/"+url,json=data,headers=H)
        assert response.status_code==code,(url,response.status_code,response.json)
        return response.json
    def login(client,n):
        return post(client,"login",dict(code="998",number=n,password="Testing-admin-pw1"))
    assert login(owner,m.OWNER[4:])["owner"]
    assert owner.get("/healthz").json=={"status":"ok","release":"saiko-v10.3","database":"turso"}
    base="admin/student/"+TEST_FULL+"/"
    if phase=="create":
        post(owner,"admin/students",dict(number=TEST_PHONE,name="Durability test",password="Testing-admin-pw1",days=30,role="user"))
        post(owner,base+"course",dict(course="blender",enabled=True))
        login(student,TEST_PHONE)
        post(owner,base+"topic",dict(topic=TOPIC,action="skip_test"))
        r=student.post("/api/submit",data={"topic":TOPIC,"file":(io.BytesIO(WORK),"work.txt")},headers=H)
        assert r.status_code==200,r.json
        post(owner,"admin/submissions/1/review",dict(approve=True,score=90))
        post(owner,"admin/points",dict(phone=TEST_FULL,delta=1000))
        r=owner.post("/api/admin/lesson/"+TOPIC,data={"kind":"video","link":"https://youtu.be/abcdefghijk"},headers=H)
        assert r.status_code==200 and r.json["lesson"]["video"]==LINK
        reject=owner.post("/api/admin/lesson/"+TOPIC,data={"kind":"video","file":(io.BytesIO(b"x"*(20*1024*1024+1)),"huge.mp4")},headers=H)
        assert reject.status_code==413 and owner.get("/api/admin/lessons").json["lessons"][TOPIC]["video"]==LINK
        r=owner.post("/api/admin/lesson/"+TOPIC,data={"kind":"audio","file":(io.BytesIO(AUDIO),"a.mp3")},headers=H)
        assert r.status_code==200,r.json
        from PIL import Image
        photo=io.BytesIO();Image.new("RGB",(80,100),"blue").save(photo,"PNG");photo.seek(0)
        r=owner.post("/api/"+base+"profile",data={"mentor":"Ustoz","photo":(photo,"picture.png")},headers=H)
        assert r.status_code==200,r.json
        (root/"cookie").write_text(owner.get_cookie("session").value)
    else:
        # Secret key + database identity survive a second process even with an empty DATA_DIR.
        existing=m.app.test_client()
        existing.set_cookie("session",(root/"cookie").read_text())
        assert existing.get("/api/me").json["owner"]
        # A changed bootstrap password must NOT reset the live owner password.
        post(m.app.test_client(),"login",dict(code="998",number=m.OWNER[4:],password="Different-admin-pw2"),401)
        login(student,TEST_PHONE)
    if phase=="create":
        post(student,"studio",dict(action="buy",sku="mint",expected=1000))
        post(student,"studio",dict(action="wear",sku="mint"))
        post(owner,"admin/channel",dict(action="publish",kind="post",title="Sinov",content="Mahalliy"))
    studio=student.get("/api/studio").json
    assert studio["coins"]==9 and studio["xp"]==1009 and len(studio["medals"])==77
    assert any(x["active"] and x["sku"]=="mint" for x in studio["items"])
    assert student.get("/api/channel").json["items"][0]["title"]=="Sinov"
    state=student.get("/api/state").json
    assert state["topics"][TOPIC]["status"]=="done" and state["xp"]==1009
    assert state["courses"]==["blender"]
    detail=owner.get("/api/"+base[:-1]).json
    assert detail["student"]["name"]=="Durability test"
    lesson=student.get("/api/lesson/"+TOPIC).json["lesson"]
    assert lesson["video"]==LINK
    assert student.get(lesson["audio"]).data==AUDIO
    r=student.get(lesson["audio"],headers={"Range":"bytes=7-20"})
    assert r.status_code==206 and r.data==AUDIO[7:21],r.status_code
    assert student.get("/api/file/1").data==WORK
    assert student.get("/api/avatar/"+state["profile"]["photo"]).status_code==200
    anon=m.app.test_client()
    assert anon.get(lesson["audio"]).status_code==401
    assert anon.get("/api/file/1").status_code==401
    assert student.get("/api/admin/backup").status_code==403
    assert not (local/"saiko.db").exists() and not (local/"uploads").exists()
    assert owner.get("/api/admin/health").json["database"]=="turso"
    if phase=="restart":
        r=owner.get("/api/admin/backup")
        assert r.status_code==200,(r.status_code,r.data[:180])
        with zipfile.ZipFile(io.BytesIO(r.data)) as z:
            assert z.testzip() is None and "saiko.db" in z.namelist()
            assert "secret.key" not in z.namelist()
            assert len([n for n in z.namelist() if n.startswith("uploads/")])==3
            (root/"backup.db").write_bytes(z.read("saiko.db"))
            with sqlite3.connect(root/"backup.db") as conn:
                assert conn.execute("PRAGMA integrity_check").fetchone()[0]=="ok"
                assert conn.execute("SELECT name FROM users WHERE phone=?",(TEST_FULL,)).fetchone()[0]=="Durability test"
                assert json.loads(conn.execute("SELECT data FROM lessons WHERE topic=?",(TOPIC,)).fetchone()[0])["video"]==LINK
        print("Backup SQLite snapshot, password, YouTube URL, test progress, points, audio, homework, avatar and permissions preserved.")
    print(phase,": persistent mode passed")

if __name__=="__main__":
    if len(sys.argv)==3:child(sys.argv[1],sys.argv[2])
    else:
        with tempfile.TemporaryDirectory(prefix="saiko-v103-test-") as d:
            for phase in ("create","restart","fail","missing","wrongdb"):
                subprocess.run([sys.executable,__file__,phase,d],check=True)
        print("V10.3 OFFLINE LIBSQL DRIVER INTEGRATION: PASS (live Turso not tested)")

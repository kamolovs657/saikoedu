"""Offline test. Never use a real URL or credentials."""
import hashlib
import os
import secrets
import sys
import tempfile
import libsql
import db_adapter

def check(root, mb):
    key=secrets.token_hex(16)
    db_adapter.remote_connect=lambda url,token: db_adapter.LibsqlConnection(libsql.connect(root+'/isolated.db'))
    os.environ.update(DATA_DIR=root,SAIKO_DB_MODE="turso",TURSO_DATABASE_URL="libsql://test.turso.io",
        TURSO_AUTH_TOKEN="offline",SAIKO_REQUIRE_EXISTING_DB="0",SECRET_KEY=secrets.token_hex(32),HTTPS="0",
        ADMIN_PASSWORD=key)
    import app
    student=app.app.test_client()
    admin=app.app.test_client()
    anon=app.app.test_client()
    headers={"X-Requested-With":"saiko"}
    def post(path,data,client=admin,status=200,extra=None):
        r=client.post('/api/'+path,json=data,headers={**headers,**(extra or {})})
        assert r.status_code==status,(path,r.status_code,r.json)
        return r.json
    def login(c,n):
        post("login",dict(code="998",number=n,password=key),c)
    login(admin,app.OWNER[4:])
    phone="901234567"
    post("admin/students",dict(number=phone,name="Media Test",password=key,days=30,role="user"))
    access="admin/student/+998"+phone+"/course"
    post(access,dict(course="blender",enabled=True))
    login(student,phone)
    topic="BLENDER-3D-001"
    old=admin.post('/api/admin/lesson/'+topic,data={"kind":"video","link":"https://youtu.be/abcdefghijk"},headers=headers).json["lesson"]["video"]
    args=dict(kind="video",ext="mp4",size=mb*1048576,topic=topic,previous=old)
    start="admin/media/start"
    post(start,args,student,403)
    post(start,{**args,"size":200*1048576+1},status=400)
    session=post(start,args)
    auth={"X-Upload-Token":session["token"]}
    finish="admin/media/finish"
    post(finish,{"sha256":"0"*64},status=409,extra=auth)
    assert student.get('/api/lesson/'+topic).json['lesson']['video']==old
    block=b'\x00\x00\x00\x18ftyp'+secrets.token_bytes(1048576-8)
    digest=hashlib.sha256()
    def send(i,data):
        return admin.post('/api/admin/media/part/'+str(i),data=data,content_type='application/octet-stream',
                 headers={**headers,**auth,'X-Part-SHA256':hashlib.sha256(data).hexdigest()})
    assert send(0,block).status_code==200
    for i in range(mb):
        r=send(i,block)
        assert r.status_code==200,r.json
        digest.update(block)
    end={"sha256":digest.hexdigest()}
    url=post(finish,end,extra=auth)['lesson']['video']
    assert post(finish,end,extra=auth)['lesson']['video']==url
    assert send(0,block).status_code==409
    assert student.get('/api/lesson/'+topic).json['lesson']['video']==url
    assert anon.get(url).status_code==401
    assert student.head(url).content_length==args['size']
    for region,expected in [('1048574-1048579',block[-2:]+block[:4]),('-29',block[-29:]),('0-',block*2)]:
        part=student.get(url,headers={'Range':'bytes='+region})
        assert part.status_code==206 and part.data==expected
    assert student.get(url,headers={'Range':'bytes=999999999-'}).status_code==416
    post(access,dict(course='blender',enabled=False))
    assert student.get(url).status_code==403
    print(mb,'MiB test passed: permissions, limits, interrupted publication, retries, playback ranges, revocation')

if __name__=='__main__':
    with tempfile.TemporaryDirectory() as root:
        check(root,200 if '--full' in sys.argv else 21)

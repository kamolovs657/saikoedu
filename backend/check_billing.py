"""Offline manual payment acceptance checks, using isolated fixtures."""
from io import BytesIO
import os
import secrets
import tempfile
from PIL import Image

def check():
    with tempfile.TemporaryDirectory() as folder:
        pw=secrets.token_hex(12)
        os.environ.update(DATA_DIR=folder,SAIKO_DB_MODE='local',ADMIN_PASSWORD=pw)
        import app as a
        from billing import DAY,MONTHLY
        import json
        from pathlib import Path
        public=json.loads((Path(__file__).resolve().parents[1]/"frontend/src/coursePrices.json").read_text())
        assert public==MONTHLY and set(public)==set(a.PROGRAMS)
        alice,bob,staff='+998000000001','+998000000002','+998000000003'
        start=a.now()
        with a.app.app_context():
            for p in (alice,bob,staff):
                a.run("INSERT INTO users(phone,role,password_hash,name,created,access_end) VALUES(?,?,?,?,?,?)",
                      p,'admin' if p==staff else 'user',a.generate_password_hash(pw),p[-1],start,start-100 if p==bob else start+DAY)
                if p!=staff:
                    for c in ('web','python'):
                        a.run("INSERT INTO course_access VALUES(?,?)",p,c)
        def client(p):
            c=a.app.test_client()
            c.environ_base['HTTP_X_REQUESTED_WITH']='saiko'
            assert c.post('/api/login',json=dict(number=p[1:],code='998',password=pw)).status_code==200
            return c
        admin,user,peer,assistant=map(client,[a.OWNER,alice,bob,staff])
        def state(c):return c.get('/api/state').get_json()
        assert state(peer)['expired']
        assert user.get('/api/payments').json['ready']==False
        settings='/api/admin/transfers/settings'
        expected={k:dict(amount=n,days=30) for k,n in public.items()}
        assert admin.get(settings).json['prices']==expected
        assert a.app.test_client().get('/api/course-prices').json=={'prices':expected}
        data=dict(revision=0,card='0'*16,recipient='Demo',prices={'python':dict(amount=130000,days=30),'web':dict(amount=90000,days=15)})
        assert user.get(settings).status_code==403
        assert assistant.post(settings,json=data).status_code==403
        qa='/api/admin/qa-reel-check'
        assert admin.post(qa,json={'action':'1'}).status_code==200
        demo=admin.get('/api/payments').json
        assert demo['ready'] and demo['is_test']
        assert admin.post('/api/unimpersonate').status_code==200
        assert admin.post(settings,json=data).json['revision']==1
        assert admin.post(settings,json=data).status_code==409
        assert admin.get(settings).json['prices']==data['prices']
        assert peer.get('/api/payments').json['ready']
        assert a.app.test_client().get('/api/course-prices').json=={'prices':dict(expected,**data['prices'])}
        def quote(c,product,phone):
            return c.post('/api/payments/quote',json=dict(phone=phone,product=product,amount=1,days=10000))
        assert quote(peer,'premium',bob).status_code==409
        assert quote(user,'web',a.OWNER).status_code==400
        offer=quote(peer,'python',bob[-9:]).json
        assert offer['amount']==130000 and offer['days']==30
        def receipt(c,q,n):
            buf=BytesIO()
            Image.new('RGB',(300,200),(n,n,n)).save(buf,'PNG')
            buf.seek(0)
            return c.post('/api/payments/receipt',data={'token':q['token'],'receipt':(buf,'image.png')})
        assert receipt(user,offer,1).status_code==403
        assert receipt(peer,offer,1).status_code==200
        assert receipt(peer,offer,20).status_code==409
        assert state(peer)['expired']
        assert admin.get('/api/admin/overview').json['receipts']['n']==1
        path='/api/admin/transfers'
        def pending():return admin.get(path).json['items'][0]
        def accept(i,p):return admin.post(path+'/'+str(i),json=dict(state='approved',target=p,verified=True))
        i=pending()['id']
        img=path+'/'+str(i)+'/receipt'
        assert admin.get(img).mimetype=='image/jpeg'
        for c in (assistant,user,peer):
            assert c.get(img).status_code==403
            assert c.get(path).status_code==403
        assert accept(i,alice).status_code==409
        assert accept(i,bob).status_code==200
        assert accept(i,bob).status_code==409
        terms=state(peer)
        assert terms['courses']==['python'] and terms['deadlines']['python']>=start+30*DAY
        with a.app.app_context():
            assert a.assigned_courses(bob)==['python']
            assert a.topic_statuses(bob)[a.SECTIONS['WEB-HTML'][0]]['status']=='locked'
        q=quote(user,'premium',bob).json
        assert receipt(user,q,1).status_code==409
        assert receipt(user,q,30).status_code==200
        i=pending()['id']
        assert admin.post(path+'/'+str(i),json=dict(state='rejected',reason='Wrong amount')).status_code==200
        assert user.get('/api/payments').json['history'][0]['reason']=='Wrong amount'
        assert peer.get('/api/premium').json['expires']==0
        assert receipt(user,q,50).status_code==200
        assert accept(pending()['id'],bob).status_code==200
        assert peer.get('/api/premium').json['expires']>=start+7*DAY
        assert user.get('/api/premium').json['expires']==0
        q=quote(peer,'web',alice).json
        assert receipt(peer,q,90).status_code==200
        assert accept(pending()['id'],alice).status_code==200
        assert state(user)['deadlines']==dict(web=start+16*DAY,python=start+DAY)
        stats=admin.get(path).json['stats']
        assert sum(r['total'] for r in stats)==230000
        assert sum(r['today'] for r in stats)==230000
        assert len(admin.get(path+'?state=all').json['items'])==4
        assert admin.post('/api/admin/impersonate',json={'phone':alice}).status_code==200
        assert admin.get('/api/payments').status_code==403
        assert admin.post('/api/unimpersonate').status_code==200
        lock='/api/payments/test-expire'
        for c in (user,admin,assistant):
            assert c.post(lock,json={}).status_code==403
        p=demo['phone']
        assert quote(user,'premium',p).status_code==400
        for plan in ('premium','python'):
            assert admin.post(qa,json={'action':'1'}).status_code==200
            assert quote(admin,plan,alice).status_code==400
            if plan=='python':
                assert admin.post(lock,json={}).status_code==200
                assert state(admin)['expired'] and state(admin)['courses']==[]
                assert quote(admin,'premium',p).status_code==409
            test=quote(admin,plan,p).json
            assert test['is_test'] and not test['card'] and not test['recipient']
            assert receipt(admin,test,1).status_code==200
            assert receipt(admin,test,1).status_code==409
            if plan=='python':assert state(admin)['expired']
            assert admin.get('/api/payments').json['history'][0]['is_test']
            assert admin.post('/api/unimpersonate').status_code==200
            assert pending()['is_test'] and admin.get('/api/admin/overview').json['receipts']['n']==1
            assert accept(pending()['id'],p).status_code==200
            assert admin.get(path).json['stats']==stats
        assert admin.post(qa,json={'action':'1'}).status_code==200
        assert state(admin)['premium_end']>=start+7*DAY
        assert state(admin)['deadlines']['python']>=start+30*DAY
        assert state(admin)['courses']==['python']
        with a.app.app_context():
            a.run("INSERT INTO course_access VALUES(?,'web')",p)
        assert admin.post(lock,json={}).status_code==200
        assert state(admin)['expired']
        assert state(user)['deadlines']==dict(web=start+16*DAY,python=start+DAY)
        assert receipt(admin,quote(admin,'web',p).json,2).status_code==200
        assert admin.post('/api/unimpersonate').status_code==200
        assert accept(pending()['id'],p).status_code==200
        assert admin.post(qa,json={'action':'1'}).status_code==200
        assert state(admin)['courses']==['web']
        assert state(admin)['premium_end']>=start+7*DAY
        assert admin.post('/api/unimpersonate').status_code==200
        assert admin.post(qa,json={'action':'clean'}).status_code==200
        assert admin.get(path).json['stats']==stats
        print('Billing checks passed')
if __name__=='__main__':check()

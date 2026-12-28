"""Run directly from backend. Uses only a temporary SQLite database."""
import hashlib, os, secrets, tempfile, uuid
from urllib.parse import parse_qs, urlsplit

def check():
    with tempfile.TemporaryDirectory() as folder:
        pw=secrets.token_hex(12)
        os.environ.update(DATA_DIR=folder,SAIKO_DB_MODE='local',ADMIN_PASSWORD=pw,
            CLICK_SERVICE_ID='123',CLICK_MERCHANT_ID='456',CLICK_SECRET_KEY='fixture')
        import app as a
        alice,bob='+998000000001','+998000000002'
        with a.app.app_context():
            for phone,name in [(alice,'Alice'),(bob,'Bob'),('qa-reel-f72af2a-1','QA')]:
                a.run('INSERT INTO users(phone,name,password_hash,created) VALUES(?,?,?,?)',
                    phone,name,a.generate_password_hash(pw),a.now())
        def client(p):
            c=a.app.test_client()
            c.environ_base['HTTP_X_REQUESTED_WITH']='saiko'
            assert c.post('/api/login',json=dict(number=p[1:],code='998',password=pw)).status_code==200
            return c
        admin,user,peer=map(client,[a.OWNER,alice,bob])
        assert admin.get('/api/admin/student-detail?phone=qa-reel-f72af2a-1').status_code==200
        assert admin.get('/api/admin/student-detail?phone='+alice[1:]).status_code==200
        assert admin.get('/api/showcase/creator').json['premium']
        assert user.get('/api/admin/gifts').status_code==403
        people=user.get('/api/people').json['items']
        assert len(people)==1 and bob not in str(people)
        path='/api/people/'+people[0]['key']+'/messages'
        assert user.post(path,json=dict(content='Salom')).json['items'][0]['mine']
        target=peer.get('/api/people').json['items'][0]
        assert target['received'] and not peer.get('/api/people/'+target['key']+'/messages').json['items'][0]['mine']
        assert user.post('/api/people/creator/messages',json=dict(content='test')).status_code==404
        for period in ('all','week','month'):
            board=user.get('/api/standings?period='+period).json['board']
            assert {s['name'] for s in board}=={'Alice','Bob'}
            assert all('phone' not in s for s in board)
        preview=client(a.OWNER)
        assert preview.post('/api/admin/impersonate',json={'phone':alice}).status_code==200
        assert preview.get('/api/rooms/member/'+people[0]['key']).json['name']=='Bob'
        assert preview.get(path).status_code==403
        assert preview.get('/api/rooms').status_code==403
        assert preview.get('/api/my-card').status_code==403
        style=dict(color='#92caff',ring='1',banner='2',effect='aurora',revision='0')
        assert user.post('/api/showcase/self',data=style).status_code==403
        assert user.post('/api/showcase/self',data=dict(style,effect='gold')).status_code==200
        def upload():
            return user.post('/api/profile-work',data={'title':'Demo','link':'https://example.org'})
        for i in range(3):assert upload().status_code==200
        assert upload().status_code==409
        def gift(**kw):return admin.post('/api/admin/gifts',json=dict(phone=alice,**kw))
        assert gift(kind='medal',medal=76).status_code==400
        assert gift(kind='medal',medal=4).status_code==200
        assert gift(kind='medal',medal=4).status_code==409
        assert user.get('/api/showcase/self').json['reputation']==50
        ref=str(uuid.uuid4())
        first=gift(kind='premium',requestId=ref).json['expires']
        assert gift(kind='premium',requestId=ref).json['expires']==first
        assert upload().status_code==200
        assert user.post('/api/showcase/self',data=dict(style,revision='1')).status_code==200
        assert user.get('/api/showcase/self').json['effect']=='aurora'
        def order():
            return parse_qs(urlsplit(user.post('/api/premium/order',json={}).json['url']).query)['transaction_param'][0]
        client_click=a.app.test_client()
        def call(order_id,tid='111',pre='',amount='10000.00',error='0',key='fixture'):
            action=str(int(bool(pre)))
            sign=hashlib.md5((tid+'123'+key+order_id+str(pre)+amount+action+'time').encode()).hexdigest()
            return client_click.post('/api/click',data=dict(click_trans_id=tid,service_id='123',sign_time='time',
                merchant_trans_id=order_id,merchant_prepare_id=pre,amount=amount,error=error,action=action,sign_string=sign)).json
        oid=order()
        assert call(oid,key='invalid')['error']==-1
        assert call(oid,amount='10')['error']==-2
        pre=call(oid)['merchant_prepare_id']
        assert call(oid)['merchant_prepare_id']==pre
        assert call(oid,pre=pre+1)['error']==-6
        assert call(oid,pre=pre)['error']==0
        assert call(oid,pre=pre)['error']==-4
        oid=order()
        pre=call(oid,'112')['merchant_prepare_id']
        assert call(oid,'112',pre,error='-1')['error']==-9
        assert call(oid,'112',pre)['error']==-9
        assert user.get('/api/premium').json['expires']==first+604800
        print('Benefits checks passed')
if __name__=='__main__':check()

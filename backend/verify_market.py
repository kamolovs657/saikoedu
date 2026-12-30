"""Run on verify_campus's throwaway SQLite instance, never the live database."""
from concurrent.futures import ThreadPoolExecutor
from verify_campus import a, b, c, v, m, post

def shop(client, action, item, expected=200):
    return post(client,'market',expected,action=action,item=item,price=0,phone=m.OWNER,creator=True)

def wallet(client):
    return client.get('/api/market').json

post(b,'community',action='profile',handle='testone',nickname='Demo',visible=True)
assert v.get('/api/market').status_code == 401
catalog=wallet(b)['items']
assert len(catalog)==len({i['id'] for i in catalog})==108
assert len({i['name'] for i in catalog})==108
assert len([i for i in catalog if i['fresh']])==54
for slot,total,live in [('avatar',32,24),('frame',48,30),('banner',22,14)]:
    items=[i for i in catalog if i['slot']==slot]
    assert len(items)==total and sum(i['motion'] for i in items)==live
prices={i['id']:i['price'] for i in catalog}
assert min(i['price'] for i in catalog if i['slot']=='avatar')==40
assert max(i['price'] for i in catalog if i['slot']=='avatar')==240
assert not wallet(b)['creator'] and wallet(a)['creator']
shop(b,'wear','f1',403)
shop(b,'buy','a2',409)
shop(b,'buy','unknown',400)
shop(b,'buy',[],400)
shop(a,'buy','a2',400)
for key in ['f2','f21','a5','b2','wave']:
    shop(a,'wear',key)
assert b.get('/api/showcase/creator').json['equipped']==dict(frame='f21',avatar='a5',banner='b2',ornament='wave')
assert not wallet(a)['spent']
shop(a,'remove','a5')
assert 'avatar' not in wallet(a)['equipped']
funds=140+prices['a1']-25
with m.app.app_context():
    for phone,amount in [('+998901234567',funds),('+998901234568',10)]:
        m.run('INSERT INTO points(phone,delta,reason,created) VALUES(?,?,?,?)',phone,amount,'Dars: sinov',m.now())
assert b.post('/api/market',json=dict(action='buy',item='a1',expected=25),headers={'X-Requested-With':'saiko'}).status_code==409
assert wallet(b)['balance']==funds
post(b,'studio',action='buy',sku='mint')
assert wallet(b)['balance']==funds-5
for key in ['wave','f1','a1','b1','f21']:
    shop(b,'buy',key)
    shop(b,'wear',key)
    shop(b,'buy',key,409)
assert wallet(b)['balance']==15 and b.get('/api/studio').json['coins']==15
post(b,'studio',409,action='buy',sku='orbit')
shop(b,'buy','a3',409)
shop(c,'wear','f21',403)
shop(b,'remove','f1')
look=dict(frame='f21',avatar='a1',banner='b1',ornament='wave')
assert b.get('/api/showcase/self').json['equipped']==look
assert b.get('/api/showcase/self').json['coins']==funds
assert c.get('/api/showcase/@testone').json['equipped']==look
public=v.get('/api/portfolio/testone').json['profile']
assert public['equipped']==look and not {'phone','balance','spent','history','owned'} & public.keys()
shop(b,'remove','f21')
del look['frame']
assert wallet(b)['equipped']==look
shop(b,'wear','f1')
assert wallet(b)['balance']==15
post(b,'community',action='profile',handle='testone',nickname='Demo',visible=False)
assert v.get('/api/portfolio/testone').status_code==404 and c.get('/api/showcase/@testone').status_code==404

def buy(key):
    client=m.app.test_client()
    client.set_cookie('session',c.get_cookie('session').value)
    return client.post('/api/market',json=dict(action='buy',item=key),headers={'X-Requested-With':'saiko'}).status_code

with ThreadPoolExecutor(max_workers=4) as pool:
    assert sorted(pool.map(buy,['f15','a2','b8','b8'])) == [200,409,409,409]
assert wallet(c)['balance']==0
print('PASS market permissions, prices, balance, ownership, slots, creator, privacy and concurrent orders')

# Old sales remain billed at the stored cost, including after removing and re-equipping.
with m.app.app_context():
    m.run('INSERT INTO market_items(phone,item,cost,created) VALUES(?,?,?,?)','+998901234568','a1',25,m.now())
    m.run('INSERT INTO points(phone,delta,reason,created) VALUES(?,?,?,?)','+998901234568',1000,'Dars: sinov',m.now())
assert shop(c,'wear','a1')['balance']==975
assert shop(c,'remove','a1')['balance']==975
shop(c,'buy','a1',409)
for item in ['a32','f46','b21','b17']:
    shop(c,'buy',item)
    shop(c,'wear',item)
assert wallet(c)['balance']==975-sum(prices[i] for i in ['a32','f46','b21','b17'])
assert wallet(c)['equipped']==dict(avatar='a32',frame='f46',banner='b17')
print('PASS expanded catalog, retained prices for earlier purchases and new profile artwork')

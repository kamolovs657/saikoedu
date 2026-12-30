"""Run on verify_campus's throwaway SQLite instance, never the live database."""
from concurrent.futures import ThreadPoolExecutor
from verify_campus import a, b, c, v, m, post

def shop(client, action, item, expected=200):
    return post(client,'market',expected,action=action,item=item,expected=prices.get(item) if isinstance(item,str) else None,price=0,phone=m.OWNER,creator=True)

def wallet(client):
    return client.get('/api/market').json

post(b,'community',action='profile',handle='testone',nickname='Demo',visible=True)
assert v.get('/api/market').status_code == 401
catalog=wallet(b)['items']
assert len(catalog)==len({i['id'] for i in catalog})==168
assert len({i['name'] for i in catalog})==168
assert len([i for i in catalog if i['fresh']])==66
for slot,total,live in [('avatar',32,24),('frame',108,90),('banner',22,14)]:
    items=[i for i in catalog if i['slot']==slot]
    assert len(items)==total and sum(i['motion'] for i in items)==live
prices={i['id']:i['price'] for i in catalog}
for slot,limits in [('avatar',(2000,10000)),('frame',(1500,7500)),('banner',(2500,12000)),('ornament',(1000,3500))]:
    costs=[i['price'] for i in catalog if i['slot']==slot]
    assert (min(costs),max(costs))==limits
classic={i['sku']:i['price'] for i in b.get('/api/studio').json['items']}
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
basket=['wave','f1','a1','b1','f21']
funds=classic['mint']+sum(prices[k] for k in basket)+15
with m.app.app_context():
    for phone,amount in [('+998901234567',funds),('+998901234568',prices['f15'])]:
        m.run('INSERT INTO points(phone,delta,reason,created) VALUES(?,?,?,?)',phone,amount,'Dars: sinov',m.now())
for old_quote in [{},dict(expected=95),dict(expected=25)]:
    post(b,'market',409,action='buy',item='a1',**old_quote)
assert wallet(b)['balance']==funds
post(b,'studio',action='buy',sku='mint',expected=classic['mint'])
assert wallet(b)['balance']==funds-classic['mint']
for key in basket:
    shop(b,'buy',key)
    shop(b,'wear',key)
    shop(b,'buy',key,409)
assert wallet(b)['balance']==15 and b.get('/api/studio').json['coins']==15
post(b,'studio',409,action='buy',sku='orbit',expected=classic['orbit'])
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
    return client.post('/api/market',json=dict(action='buy',item=key,expected=prices[key]),headers={'X-Requested-With':'saiko'}).status_code

with ThreadPoolExecutor(max_workers=4) as pool:
    assert sorted(pool.map(buy,['f15','f15','f21','f22'])) == [200,409,409,409]
remaining=wallet(c)['balance']
assert remaining in {prices['f15']-prices[k] for k in ('f15','f21','f22')}
print('PASS market permissions, prices, balance, ownership, slots, creator, privacy and concurrent orders')

# Old sales remain billed at the stored cost, including after removing and re-equipping.
with m.app.app_context():
    m.run('INSERT INTO market_items(phone,item,cost,created) VALUES(?,?,?,?)','+998901234568','a1',25,m.now())
    m.run('INSERT INTO wardrobe VALUES(?,?,?,NULL)','+998901234568','peach',8)
    m.run('INSERT INTO points(phone,delta,reason,created) VALUES(?,?,?,?)','+998901234568',40000,'Dars: sinov',m.now())
before=remaining+40000-25-8
post(c,'studio',action='wear',sku='peach')
assert c.get('/api/studio').json['coins']==before
assert shop(c,'wear','a1')['balance']==before
assert shop(c,'remove','a1')['balance']==before
shop(c,'buy','a1',409)
for item in ['a32','f46','b21','b17']:
    shop(c,'buy',item)
    shop(c,'wear',item)
assert wallet(c)['balance']==before-sum(prices[i] for i in ['a32','f46','b21','b17'])
assert wallet(c)['equipped']==dict(avatar='a32',frame='f46',banner='b17')
print('PASS expanded catalog, retained prices for earlier purchases and new profile artwork')

"""Cosmetics use earned points without reducing academic progress."""
from flask import jsonify, request, abort

ITEMS = {
    'wave': ('Moviy to‘lqin', 5),
    'leaf': ('Zumrad bog‘', 12),
    'nova': ('Binafsha tuman', 25),
    'sun': ('Oltin ufq', 40),
    'ice': ('Muz kristali', 65),
    'ruby': ('Yoqut yulduzi', 100),
}
SCHEMA = """
CREATE TABLE IF NOT EXISTS market_items(
 phone TEXT NOT NULL REFERENCES users(phone) ON DELETE CASCADE ON UPDATE CASCADE,
 item TEXT NOT NULL, cost INTEGER NOT NULL CHECK(cost>0), created INTEGER NOT NULL,
 active INTEGER NOT NULL DEFAULT 0, PRIMARY KEY(phone,item));
"""
BALANCE = """(SELECT COALESCE(SUM(delta),0) FROM points WHERE phone=?)
             -(SELECT COALESCE(SUM(cost),0) FROM market_items WHERE phone=?)"""


def register(app, learner, body, row, rows, run, now):
    @app.route('/api/market', methods=['GET','POST'])
    def market():
        p = learner()
        if request.method == 'POST':
            data = body()
            action, key = data.get('action'), data.get('item')
            if not isinstance(key, str) or key not in ITEMS:
                abort(400)
            cost = ITEMS[key][1]
            if action == 'buy':
                # One conditional write serializes simultaneous purchases.
                result = run(f"""INSERT OR IGNORE INTO market_items(phone,item,cost,created)
                    SELECT ?,?,?,? WHERE {BALANCE} >= ?""", p,key,cost,now(),p,p,cost)
                if not result.rowcount:
                    return jsonify(error='Coin yetarli emas yoki bezak oldin olingan. Hamyonni yangilang.'),409
            elif action in ('wear','remove'):
                result = run("""UPDATE market_items SET active=(item=?)
                    WHERE phone=? AND EXISTS(SELECT 1 FROM market_items WHERE phone=? AND item=?)""",
                    key if action=='wear' else '',p,p,key)
                if not result.rowcount:
                    abort(403)
            else:
                abort(400)
        wallet = row("""SELECT COALESCE(SUM(delta),0) earned,
            (SELECT json_group_object(item,active) FROM market_items WHERE phone=?) owned,
            (SELECT COALESCE(SUM(cost),0) FROM market_items WHERE phone=?) spent
            FROM points WHERE phone=?""",p,p,p)
        import json
        owned = json.loads(wallet.pop('owned') or '{}')
        history = rows("""SELECT delta,CASE WHEN reason LIKE 'Test: %' OR reason LIKE 'Amaliy ish: %' OR reason LIKE 'Dars: %' THEN reason ELSE 'SAIKO Coin' END reason,created,NULL item FROM points WHERE phone=?
            UNION ALL SELECT -cost,'Market',created,item FROM market_items WHERE phone=?
            ORDER BY created DESC LIMIT 16""",p,p)
        for entry in history:
            if entry['item'] in ITEMS:
                entry['reason'] = 'Market · '+ITEMS[entry['item']][0]
        return jsonify(**wallet, balance=wallet['earned']-wallet['spent'], history=history,
            items=[dict(id=k,name=v[0],price=v[1],owned=k in owned,active=bool(owned.get(k)))
                   for k,v in ITEMS.items()])

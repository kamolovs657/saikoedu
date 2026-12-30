"""Cosmetics share a balance with Studio, without reducing academic points."""
import json
from flask import abort, jsonify, request

# Stable IDs. Price and slot are resolved here, never from the submitted form.
ITEMS = {
    'wave': ('Moviy to‘lqin', 5, 'ornament', False),
    'leaf': ('Zumrad bog‘', 12, 'ornament', False),
    'nova': ('Binafsha tuman', 25, 'ornament', False),
    'sun': ('Oltin ufq', 40, 'ornament', False),
    'ice': ('Muz kristali', 65, 'ornament', False),
    'ruby': ('Yoqut yulduzi', 100, 'ornament', False),
}
def collection(slot, prefix, entries):
    for number, (name, cost, motion) in enumerate(entries, 1):
        ITEMS[prefix+str(number)] = (name, cost, slot, bool(motion))

collection('frame', 'f', [
    ('Muz bo‘risi', 40, 1), ('Yoqut toj', 75, 1), ('Zumrad ajdar', 65, 1), ('Sakura', 30, 1),
    ('Olov qanoti', 85, 1), ('Hilol', 45, 1), ('Farishta', 55, 1), ('Tun hukmdori', 60, 1),
    ('Kiber qalqon', 35, 1), ('Vaqt soati', 22, 0), ('Dengiz gavhari', 32, 1), ('Kapalak', 12, 0),
    ('Chaqmoq', 42, 1), ('Fir’avn', 24, 0), ('Oltin kuz', 10, 0), ('Neon mushuk', 28, 1),
    ('Pulsar', 15, 1), ('Kvant', 18, 1), ('Quyosh nuri', 25, 1), ('Sayyora', 20, 1),
    ('Zangori', 5, 0), ('Atirgul', 8, 0), ('Yashil yoy', 7, 0), ('Kumush', 9, 0),
    ('Muz tig‘lari', 105, 1), ('Iblis niqobi', 145, 1), ('Tulki tumori', 115, 1), ('Oltin burgut', 65, 0),
    ('Plazma dvigateli', 110, 1), ('Binafsha katana', 130, 1), ('Oy qo‘rg‘oni', 75, 0), ('Kapitan langari', 55, 0),
    ('Qor kiyigi', 70, 0), ('Gilos guli', 95, 1), ('O‘rmon kamoni', 60, 0), ('Neon ritmi', 125, 1),
    ('Feniks olovi', 180, 1), ('Bo‘ri panjasi', 135, 1), ('Samoviy olmos', 80, 0), ('Lava shoxlari', 160, 1),
    ('Magnit maydon', 80, 1), ('Rasadxona', 95, 1), ('Safir qirrasi', 42, 0), ('Oltin dafna', 48, 0),
    ('Kometa izi', 90, 1), ('Zangori impuls', 75, 1), ('Yulduzli gul', 38, 0), ('Oniks qalqoni', 50, 0),
])
collection('avatar', 'a', [
    ('Qutb tulkisi', 95, 1), ('Uchuvchi', 55, 0), ('Oltin ritsar', 110, 1), ('Ajdar', 150, 1),
    ('Soya', 115, 1), ('Tungi boyqush', 90, 1), ('Samuray', 140, 1), ('Robi', 40, 0),
    ('Sehrgar', 105, 1), ('Sher', 145, 1), ('G‘avvos', 85, 1), ('Musiqachi', 75, 1),
    ('Arvoh', 125, 1), ('Ixtirochi', 45, 0), ('Qor barsi', 100, 1), ('Kamonchi', 60, 0),
    ('Ayla · Muz tig‘i', 180, 1), ('Ren · Qizil niqob', 210, 1), ('Yuna · Oy tulkisi', 200, 1), ('Sahro shahzodasi', 110, 0),
    ('Mira · Osmon', 160, 1), ('Rai · Yashin', 220, 1), ('Luna · Hilol', 170, 1), ('Kaito · Qaroqchi', 90, 0),
    ('Sora · Qirov', 165, 1), ('Hana · Sakura', 185, 1), ('Taro · O‘rmon', 100, 0), ('Nika · Neon', 175, 1),
    ('Rina · Feniks', 235, 1), ('Akio · Bo‘ri', 190, 1), ('Astra · Yulduz', 115, 0), ('Kuro · Vulqon', 240, 1),
])
collection('banner', 'b', [
    ('Qutb yog‘dusi', 45, 1), ('Neon shahar', 55, 1), ('Ipak yo‘li', 50, 1), ('Sakura oqshomi', 40, 1),
    ('Koinot', 15, 1), ('Sirli o‘rmon', 12, 1), ('Qizil oy', 20, 1), ('Moviy orollar', 10, 1),
    ('Ayla · Muz bo‘roni', 210, 1), ('Ren · Qora qarg‘alar', 220, 1),
    ('Nika · Neon tun', 195, 1), ('Taro · Sehrli vodiy', 185, 1),
    ('Ayla · To‘lqin tig‘i', 80, 0), ('Ren · Qizil quyosh', 90, 0),
    ('Yuna · To‘qqiz dum', 95, 0), ('Sahro lochini', 70, 0),
    ('Mira · Havo floti', 85, 0), ('Olov ajdari', 100, 0),
    ('Luna · Yulduzli okean', 90, 0), ('Hana · Bahor zarbasi', 85, 0),
    ('Muz va olov', 270, 1), ('Neon va tabiat', 260, 1),
])

# Stable IDs keep existing purchases and the original paid amount intact.
NEW = {f'{prefix}{n}' for prefix, first, last in [('f',25,48),('a',17,32),('b',9,22)]
       for n in range(first,last+1)}

SCHEMA = """
CREATE TABLE IF NOT EXISTS market_items(
 phone TEXT NOT NULL REFERENCES users(phone) ON DELETE CASCADE ON UPDATE CASCADE,
 item TEXT NOT NULL, cost INTEGER NOT NULL CHECK(cost>0), created INTEGER NOT NULL,
 active INTEGER NOT NULL DEFAULT 0, PRIMARY KEY(phone,item));
"""
SPENT = """(SELECT COALESCE(SUM(cost),0) FROM market_items WHERE phone=?)
          + (SELECT COALESCE(SUM(price),0) FROM wardrobe WHERE phone=?)"""
BALANCE = f"""(SELECT COALESCE(SUM(delta),0) FROM points WHERE phone=?) - ({SPENT})"""
ACTIVE = """(SELECT json_group_array(item) FROM market_items WHERE phone=? AND active=1)"""


PROFILE_ACTIVE = ACTIVE.replace("phone=?","phone=p.phone")


def look(raw):
    """Only equipped item identifiers belong on a public profile."""
    return {ITEMS[k][2]: k for k in json.loads(raw or '[]') if k in ITEMS}


# Correlate by user on the existing list queries. The badge never contains
# a phone, private photo key, inventory or a student's transaction history.
# A closed portfolio can still wear catalog art in the member directory.
BADGE = """json_object(
 'worn',json((SELECT json_group_array(item) FROM market_items WHERE phone=u.phone AND active=1)),
 'profile',json((SELECT json_object('handle',p.handle,'image',o.avatar IS NOT NULL,
      'frame',s.frame IS NOT NULL,'revision',s.revision,
      'ring',json_extract(s.details,'$.ring'),'color',json_extract(s.details,'$.color'),
      'still',json_extract(s.details,'$.effect')='still')
    FROM portfolios p LEFT JOIN profile_options o ON o.phone=p.phone
    LEFT JOIN showcase s ON s.phone=p.phone
    WHERE p.phone=u.phone AND p.visible=1 AND u.blocked=0))
 ) AS badge_json"""


def badge(record):
    data = json.loads(record.get('badge_json') or '{}')
    worn = data.get('worn') or []
    profile = data.get('profile') or {}
    equipped = {ITEMS[k][2]:k for k in worn if k in ITEMS and ITEMS[k][2] in ('frame','avatar')}
    return dict(equipped=equipped, **profile)


def dress(record):
    record['badge'] = badge(record)
    record.pop('badge_json', None)
    return record


def creator_badge(row, owner):
    # The public creator profile is distinct from other staff's private cards.
    card = row("""SELECT c.avatar IS NOT NULL image, c.revision, s.frame IS NOT NULL frame,
        s.portrait IS NOT NULL portrait, s.revision art_revision,
        json_extract(s.details,'$.effect')='still' AS still,
        (SELECT json_group_array(substr(sku,9)) FROM wardrobe
         WHERE phone=u.phone AND slot IN ('creator.avatar','creator.frame')) worn
        FROM users u LEFT JOIN admin_cards c ON c.phone=u.phone
        LEFT JOIN showcase s ON s.phone=u.phone
        WHERE u.phone=? AND u.role='admin' AND u.blocked=0""",owner)
    if not card:
        return {}
    return dict(creator=True, equipped=look(card.pop('worn')), **card)


def creator_look(rows, phone):
    return {ITEMS[r['sku']][2]: r['sku'] for r in rows(
        "SELECT substr(sku,9) sku FROM wardrobe WHERE phone=? AND slot LIKE 'creator.%'",phone)
        if r['sku'] in ITEMS}


def set_creator(run, phone, action, key, slot):
    # A creator has the full showcase. Keep its settings separate from sales.
    key = 'creator.'+key
    if action == 'wear':
        run("""INSERT INTO wardrobe(phone,sku,price,slot) VALUES(?,?,0,?)
            ON CONFLICT(phone,slot) DO UPDATE SET sku=excluded.sku""", phone,key,'creator.'+slot)
    elif action == 'remove':
        run('DELETE FROM wardrobe WHERE phone=? AND sku=? AND slot=?',phone,key,'creator.'+slot)
    else:
        abort(400)


def register(app, account, body, row, rows, run, now):
    @app.route('/api/market', methods=['GET','POST'])
    def market():
        p, creator = account()
        if request.method == 'POST':
            data = body()
            action, key = data.get('action'), data.get('item')
            if not isinstance(key, str) or key not in ITEMS:
                abort(400)
            _, cost, slot, _ = ITEMS[key]
            if creator:
                set_creator(run,p,action,key,slot)
            elif action == 'buy':
                if data.get('expected',cost) != cost:
                    return jsonify(error='Narx o‘zgardi. Do‘konni yangilang.'),409
                # One conditional insert also serializes concurrent purchases.
                result = run(f"""INSERT OR IGNORE INTO market_items(phone,item,cost,created)
                    SELECT ?,?,?,? WHERE {BALANCE} >= ?""", p,key,cost,now(),p,p,p,cost)
                if not result.rowcount:
                    return jsonify(error='Coin yetarli emas yoki bezak oldin olingan. Hamyonni yangilang.'),409
            elif action == 'wear':
                peers = [k for k,v in ITEMS.items() if v[2] == slot]
                result = run("""UPDATE market_items SET active=(item=?)
                    WHERE phone=? AND item IN (SELECT value FROM json_each(?))
                    AND EXISTS(SELECT 1 FROM market_items WHERE phone=? AND item=?)""",
                    key,p,json.dumps(peers),p,key)
                if not result.rowcount:
                    abort(403)
            elif action == 'remove':
                if not run('UPDATE market_items SET active=0 WHERE phone=? AND item=?',p,key).rowcount:
                    abort(403)
            else:
                abort(400)
        wallet = row(f"""SELECT COALESCE(SUM(delta),0) earned,
            (SELECT json_group_object(item,active) FROM market_items WHERE phone=?) owned,
            {SPENT} spent FROM points WHERE phone=?""",p,p,p,p)
        owned = json.loads(wallet.pop('owned') or '{}')
        if creator:
            active = creator_look(rows,p)
            owned = {k: k in active.values() for k in ITEMS}
        history = rows("""SELECT delta,CASE WHEN reason LIKE 'Test: %' OR reason LIKE 'Amaliy ish: %' OR reason LIKE 'Dars: %' THEN reason ELSE 'SAIKO Coin' END reason,created,NULL item FROM points WHERE phone=?
            UNION ALL SELECT -cost,'Market',created,item FROM market_items WHERE phone=?
            ORDER BY created DESC LIMIT 16""",p,p)
        for entry in history:
            if entry['item'] in ITEMS:
                entry['reason'] = 'Market · '+ITEMS[entry['item']][0]
        return jsonify(**wallet, balance=max(0,wallet['earned']-wallet['spent']), history=history,
            creator=creator, equipped={ITEMS[k][2]:k for k,v in owned.items() if v and k in ITEMS},
            items=[dict(id=k,name=v[0],price=v[1],slot=v[2],motion=v[3],fresh=k in NEW,owned=k in owned,active=bool(owned.get(k)))
                   for k,v in ITEMS.items()])

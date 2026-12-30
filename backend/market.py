"""Cosmetics share a balance with Studio, without reducing academic points."""
import json
from flask import abort, jsonify, request

# Stable IDs. Price and slot are resolved here, never from the submitted form.
ITEMS = {
    'wave': ('Moviy to‘lqin', 1000, 'ornament', False),
    'leaf': ('Zumrad bog‘', 1300, 'ornament', False),
    'nova': ('Binafsha tuman', 1700, 'ornament', False),
    'sun': ('Oltin ufq', 2100, 'ornament', False),
    'ice': ('Muz kristali', 2700, 'ornament', False),
    'ruby': ('Yoqut yulduzi', 3500, 'ornament', False),
}
def collection(slot, prefix, entries):
    for number, (name, cost, motion) in enumerate(entries, 1):
        ITEMS[prefix+str(number)] = (name, cost, slot, bool(motion))

collection('frame', 'f', [
    ('Muz bo‘risi', 3500, 1), ('Yoqut toj', 4400, 1), ('Zumrad ajdar', 4100, 1), ('Sakura', 3000, 1),
    ('Olov qanoti', 4750, 1), ('Hilol', 3600, 1), ('Farishta', 3900, 1), ('Tun hukmdori', 4000, 1),
    ('Kiber qalqon', 3250, 1), ('Vaqt soati', 2100, 0), ('Dengiz gavhari', 3100, 1), ('Kapalak', 1800, 0),
    ('Chaqmoq', 3550, 1), ('Fir’avn', 2200, 0), ('Oltin kuz', 1750, 0), ('Neon mushuk', 2900, 1),
    ('Pulsar', 2500, 1), ('Kvant', 2650, 1), ('Quyosh nuri', 2800, 1), ('Sayyora', 2700, 1),
    ('Zangori', 1500, 0), ('Atirgul', 1650, 0), ('Yashil yoy', 1600, 0), ('Kumush', 1700, 0),
    ('Muz tig‘lari', 5400, 1), ('Iblis niqobi', 6650, 1), ('Tulki tumori', 5800, 1), ('Oltin burgut', 3100, 0),
    ('Plazma dvigateli', 5600, 1), ('Binafsha katana', 6250, 1), ('Oy qo‘rg‘oni', 3400, 0), ('Kapitan langari', 2750, 0),
    ('Qor kiyigi', 3250, 0), ('Gilos guli', 5000, 1), ('O‘rmon kamoni', 2950, 0), ('Neon ritmi', 6100, 1),
    ('Feniks olovi', 7500, 1), ('Bo‘ri panjasi', 6400, 1), ('Samoviy olmos', 3500, 0), ('Lava shoxlari', 7000, 1),
    ('Magnit maydon', 4300, 1), ('Rasadxona', 4800, 1), ('Safir qirrasi', 2350, 0), ('Oltin dafna', 2550, 0),
    ('Kometa izi', 4600, 1), ('Zangori impuls', 4200, 1), ('Yulduzli gul', 2250, 0), ('Oniks qalqoni', 2600, 0),
])
collection('avatar', 'a', [
    ('Qutb tulkisi', 4500, 1), ('Uchuvchi', 2450, 0), ('Oltin ritsar', 5000, 1), ('Ajdar', 6500, 1),
    ('Soya', 5200, 1), ('Tungi boyqush', 4250, 1), ('Samuray', 6100, 1), ('Robi', 2000, 0),
    ('Sehrgar', 4850, 1), ('Sher', 6300, 1), ('G‘avvos', 4000, 1), ('Musiqachi', 3650, 1),
    ('Arvoh', 5550, 1), ('Ixtirochi', 2200, 0), ('Qor barsi', 4650, 1), ('Kamonchi', 2650, 0),
    ('Ayla · Muz tig‘i', 7800, 1), ('Ren · Qizil niqob', 8900, 1), ('Yuna · Oy tulkisi', 8500, 1), ('Sahro shahzodasi', 3450, 0),
    ('Mira · Osmon', 6900, 1), ('Rai · Yashin', 9300, 1), ('Luna · Hilol', 7300, 1), ('Kaito · Qaroqchi', 3050, 0),
    ('Sora · Qirov', 7100, 1), ('Hana · Sakura', 8000, 1), ('Taro · O‘rmon', 3250, 0), ('Nika · Neon', 7500, 1),
    ('Rina · Feniks', 9800, 1), ('Akio · Bo‘ri', 8250, 1), ('Astra · Yulduz', 3550, 0), ('Kuro · Vulqon', 10000, 1),
])
collection('banner', 'b', [
    ('Qutb yog‘dusi', 5400, 1), ('Neon shahar', 5900, 1), ('Ipak yo‘li', 5650, 1), ('Sakura oqshomi', 5200, 1),
    ('Koinot', 4350, 1), ('Sirli o‘rmon', 4100, 1), ('Qizil oy', 4650, 1), ('Moviy orollar', 3900, 1),
    ('Ayla · Muz bo‘roni', 9600, 1), ('Ren · Qora qarg‘alar', 10200, 1),
    ('Nika · Neon tun', 9100, 1), ('Taro · Sehrli vodiy', 8750, 1),
    ('Ayla · To‘lqin tig‘i', 2950, 0), ('Ren · Qizil quyosh', 3300, 0),
    ('Yuna · To‘qqiz dum', 3450, 0), ('Sahro lochini', 2500, 0),
    ('Mira · Havo floti', 3100, 0), ('Olov ajdari', 3650, 0),
    ('Luna · Yulduzli okean', 3350, 0), ('Hana · Bahor zarbasi', 3150, 0),
    ('Muz va olov', 12000, 1), ('Neon va tabiat', 11500, 1),
])

# Keep the original catalog IDs independent of the color variants.
MOTIFS = ('Orbita','Qirov','Shohona toj','Qanot','Alanga','Gulzor',
          'Yashin','Samuray','Galaktika','Ajdar','Texno','Kompas')
for tone, color in enumerate(('Muz','Yoqut','Zumrad','Ametist','Oltin')):
    for shape, motif in enumerate(MOTIFS):
        price = (2500, 3200, 3900, 4600, 5300, 6000)[shape // 2]
        ITEMS[f'r{shape}-{tone}'] = (f'{motif} · {color}', price, 'frame', True)

# Stable IDs keep existing purchases and the original paid amount intact.
NEW = {f'{prefix}{n}' for prefix, first, last in [('f',25,48),('a',17,32),('b',9,22)]
       for n in range(first,last+1)} | {k for k in ITEMS if k.startswith("r") and k.endswith("-0")}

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
                if data.get('expected') != cost:
                    return jsonify(error='Narx o‘zgardi. Coin yechilmadi. Sahifani yangilang.'),409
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

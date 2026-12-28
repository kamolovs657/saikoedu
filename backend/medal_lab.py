"""Stable IDs follow the published catalog. Only append new tracks."""
from flask import abort, jsonify, request

PHOENIX = 76
TIERS = ['Nihol','Uchqun','Marvarid','Zumrad','Samoviy','Abadiy','Afsonaviy']
TRACKS = {
'Python': [
('Hello Python','Ism va tug‘ilgan yilni olib salomlashuv hamda shu yilgi yoshni chiqaring. Kelajak yilini rad eting.'),
('List Pilot','Sonlar ro‘yxatidan takrorlarni tartibni saqlagan holda olib tashlang. Bo‘sh ro‘yxatni tekshiring.'),
('Word Counter','Matndagi so‘zlar sonini lug‘atda hisoblang. Registr va tinish belgilarini e’tiborsiz qoldiring.'),
('CSV Explorer','CSV baholaridan har bir fan uchun o‘rtacha ballni hisoblang. Yaroqsiz satr raqamini qaytaring.'),
('Class Builder','Kutubxona klassida kitob berish va qaytarishni yozing. Bitta nusxani ikki kishiga berishni to‘xtating.'),
('Async Conductor','Uchta asinxron vazifani birga bajaring. Bittasi vaqt chegarasidan oshsa, qolgan natijalarni saqlang.'),
('Package Architect','Xarajatlar hisobini modul va CLI ga ajrating. JSON saqlash hamda uchta avtomatik test yozing.')],
'HTML va CSS': [
('Semantic HTML','Maqola sahifasida header, nav, main, article va footer ishlating. Ichki havolalarni bog‘lang.'),
('Flex Artist','Flexbox bilan narx kartalarini tekislang. Tor ekranda bitta ustun qoldiring.'),
('Grid Mason','Grid bilan rasmlar galereyasini yarating. 360 va 1280 px uchun ustunlar sonini moslang.'),
('Focus Guide','Klaviaturada boshqariladigan ro‘yxatdan o‘tish formasini yarating. Label, focus va xato holatlarini ko‘rsating.'),
('Theme Painter','CSS o‘zgaruvchilari orqali tun va kun mavzusini yarating. Tizim rang rejimini hisobga oling.'),
('Motion Maker','Faqat CSS bilan uch bosqichli yuklanish animatsiyasi yarating. Reduced motion rejimini qo‘llang.'),
('Layout Master','Moslashuvchan boshqaruv paneli yozing. Jadval, yon menyu va uzun sarlavhalar 320 px da sig‘sin.')],
'JavaScript': [
('JS Spark','Narx va foizdan yakuniy narxni hisoblang. 0–100 chegarasidan tashqarini rad eting.'),
('Array Forge','Buyurtmalarni mijoz bo‘yicha guruhlang, jami narx bo‘yicha kamayish tartibida chiqaring.'),
('DOM Weaver','Ro‘yxatga vazifa qo‘shish, belgilash va o‘chirishni yozing. Foydalanuvchi matnini oddiy matn sifatida chiqaring.'),
('Event Loop','Start, pauza va tiklash tugmali sekundomer yozing. Qayta bosilganda ikkinchi taymer yaratilmasin.'),
('Promise Rider','Mock API dan ma’lumot oling. Yuklanish, xato, bo‘sh ro‘yxat va qayta urinishni ko‘rsating.'),
('Debounce Ninja','Qidiruvni 300 ms kechiktiring. Eski javob yangi natijani almashtirmasin.'),
('Offline Hero','Eslatmalarni IndexedDB da saqlang. Sahifa qayta ochilganda tiklang va tahrirlashni qo‘shing.')],
'React': [
('Component Seed','Props orqali ism, rasm va kasbni oluvchi karta yozing. Rasm bo‘lmasa bosh harflarni chiqaring.'),
('State Keeper','Hisoblagichga qadam tanlash, bekor qilish va nolga qaytarish tugmalarini qo‘shing.'),
('Hook Smith','useLocalStorage hook yozing. Buzilgan JSON va saqlash ruxsati yo‘qligini boshqaring.'),
('Form Guardian','React formasida email va takror parolni tekshiring. Birinchi xatoli maydonga fokus bering.'),
('Context Flow','Context orqali ikki tildagi interfeys yozing. Til almashtirilganda barcha kartalar yangilansin.'),
('Render Pilot','Ming elementli filtrlanadigan ro‘yxatda ortiqcha renderlarni kamaytiring. Natijani qanday o‘lchaganingizni izohlang.'),
('React Architect','Kanban taxtasida useReducer bilan vazifani ustunlar orasida ko‘chiring. Undo va reducer testlarini qo‘shing.')],
'Backend': [
('Route Maker','GET /courses orqali JSON qaytaring. Noma’lum kurs ID si uchun 404 yozing.'),
('API Builder','POST /notes yarating. Bo‘sh yoki juda uzun matnni rad eting, muvaffaqiyatda 201 qaytaring.'),
('Page Navigator','Mahsulotlar API siga sahifalash va saralash qo‘shing. Limitni 1–50 bilan cheklang.'),
('Cache Keeper','Ob-havo mock servisi uchun 60 soniyali kesh yozing. Muddat tugashini test qiling.'),
('Queue Master','Fon vazifalari navbatini yarating. Xato bo‘lsa uch martagacha qayta urinib yakuniy holatni saqlang.'),
('Stream Engineer','Katta logni oqim bilan o‘qing. Faylni to‘liq xotiraga olmasdan har soatdagi xatolarni sanang.'),
('Service Architect','Buyurtma yaratishda bir so‘rov ikki marta kelsa ham bitta buyurtma saqlang. Parallel so‘rov testini qo‘shing.')],
'SQL': [
('Table Creator','Kitoblar jadvalini PRIMARY KEY va musbat narx cheklovi bilan yarating. Uchta satr kiriting.'),
('Query Scout','Kurslarni narx va nom bo‘yicha tartiblang. Eng arzon beshtasini qaytaruvchi SQL yozing.'),
('Join Wizard','LEFT JOIN bilan har bir kursdagi o‘quvchilar sonini chiqaring. Bo‘sh kurslar ham ko‘rinsin.'),
('Group Analyst','Oylar bo‘yicha savdoni hisoblang. Faqat beshta yoki ko‘proq buyurtmali oylarni chiqaring.'),
('Window Rank','Har bir sinfdagi eng yuqori uch ballni DENSE_RANK bilan toping. Tenglikni test qiling.'),
('Index Tuner','Sana va muallif bo‘yicha filter uchun qo‘shma indeks yarating. EXPLAIN QUERY PLAN natijasini izohlang.'),
('Transaction Pro','Ombordagi qoldiqni kamaytirish va buyurtmani yozishni bitta tranzaksiyada bajaring. Yetishmasa ikkisini ham bekor qiling.')],
'Algoritmlar': [
('Loop Starter','1 dan n gacha 3 yoki 5 ga bo‘linadigan sonlar yig‘indisini hisoblang. 15 ikki marta qo‘shilmasin.'),
('Two Pointers','Saralangan ro‘yxatda yig‘indisi k ga teng ikki indeksni O(n) da toping. Natija bo‘lmasa bo‘sh qaytaring.'),
('Stack Sentinel','Uch turdagi qavslarning to‘g‘ri yopilishini stek bilan tekshiring. Noto‘g‘ri indeksni chiqaring.'),
('Binary Search','Saralangan massivda berilgan sonning birinchi indeksini O(log n) da toping. Takrorlarni tekshiring.'),
('Graph Walker','Katakli labirintda BFS bilan eng qisqa yo‘lni va uning uzunligini qaytaring. Yopiq yo‘lni sinang.'),
('DP Strategist','Berilgan qiymatni eng kam tangalar bilan hosil qiling. Tanlangan qiymatlarni ham qaytaring.'),
('Path Finder','Musbat og‘irlikli grafda Dijkstra yozing. Yo‘lni tiklang va ulanmagan tugunni test qiling.')],
'Ma’lumotlar': [
('Data Cleaner','Satrlardagi ortiqcha bo‘shliqlarni olib tashlang. Bo‘sh qiymatlarni alohida sanang.'),
('Median Core','Juft va toq uzunlikdagi ro‘yxat medianasini toping. Asl ro‘yxatni o‘zgartirmang.'),
('Pivot Maker','Savdo yozuvlaridan hudud va oy bo‘yicha pivot jadval yasang. Yetishmagan oylarni nol bilan to‘ldiring.'),
('Chart Coder','Haftalik davomadni kod orqali ustunli grafikda chizing. O‘q nomlari va nol qiymatlarini ko‘rsating.'),
('Anomaly Lens','IQR usuli bilan chet qiymatlarni toping. Bir xil qiymatli to‘plamni ham test qiling.'),
('Model Trainer','Sun’iy ma’lumotda chiziqli regressiya quring. Sinov qismini alohida tuting va MAE ni hisoblang.'),
('Pipeline Lead','Ikki CSV ni ID orqali birlashtiring, takror va mos kelmagan yozuvlarni hisobotga chiqaring. Jarayonni qayta ishga tushirishni test qiling.')],
'Mobil dasturlash': [
('Mobile Seed','Flutter yoki React Native da rasm va ismli profil kartasini yozing. Uzun ism ekrandan chiqmasin.'),
('Touch Pilot','Bosib sanash va uzoq bosib tiklashni yarating. Ekran o‘quvchisi uchun yorliq yozing.'),
('Screen Router','Ro‘yxatdan tafsilotlar sahifasiga ID uzating. Ortga qaytganda ro‘yxat joyini saqlang.'),
('Pocket Notes','Qaydlarni telefonda saqlang. Ilova qayta ochilganda saqlangan matnlar ko‘rinsin.'),
('Scroll Engineer','Sahifalangan cheksiz ro‘yxat yozing. Takroriy yuklash va oxirgi sahifani boshqaring.'),
('Sync Pilot','Oflayn yaratilgan qaydlarni mock server bilan sinxronlang. Uzilishdan keyin takror nusxa yaratmang.'),
('Mobile Master','Odatlar trekerida kunlik belgi, haftalik statistika va mahalliy saqlash yozing. Sana almashishini test qiling.')],
'O‘yin yaratish': [
('Pixel Maker','Canvas da klaviatura bilan boshqariladigan shakl yarating. Chegaradan chiqmasin.'),
('Collision Lab','Ikki to‘rtburchak kesishganini hisoblang. Faqat qirralar tekkanda natijani alohida test qiling.'),
('Gravity Engine','Sakrash va tortishishni delta vaqt bilan yozing. Havoda qayta sakrashga yo‘l qo‘ymang.'),
('Level Crafter','Matritsadan xarita chizing. Devor, start va yakun kataklariga turli xatti-harakat bering.'),
('Game Loop','Pauza, davom ettirish va qayta boshlashni yozing. Bir vaqtda faqat bitta animatsiya sikli ishlasin.'),
('Sprite Captain','Qahramonning turish, yurish va sakrash holatlarini avtomat orqali boshqaring. Noqonuniy o‘tishlarni bloklang.'),
('World Builder','Urug‘ qiymatidan takrorlanuvchi xarita yarating. Har bir xaritada startdan chiqishgacha yo‘l borligini test qiling.')],
'Test va sifat': [
('Test Rookie','Harorat konvertori uchun funksiya hamda nol, manfiy va kasr qiymatlariga test yozing.'),
('Edge Hunter','Sana tekshiruvchi funksiya yozing. Kabisa yili, 31-aprel va noto‘g‘ri oyni test qiling.'),
('Mock Artist','Bildirishnoma yuboruvchini mock bilan almashtiring. Muvaffaqiyat va xatoda chaqiruvlar sonini tekshiring.'),
('Fixture Lab','Izolyatsiyalangan vaqtinchalik bazada yozuv yaratish va o‘chirish testlarini yozing. Har testdan keyin tozalang.'),
('Flow Tester','Mahalliy demo ilovada vazifa qo‘shish va bajarish oqimini Playwright bilan test qiling. Qat’iy kutish ishlatmang.'),
('Release Guardian','Test va lint uchun CI konfiguratsiyasini hamda namunaviy test yozing. Test yiqilsa build bajarilmasin.')]
}
CATALOG = {}
for track, tasks in TRACKS.items():
    for level,(name,task) in enumerate(tasks):
        i=len(CATALOG)
        CATALOG[i]=dict(id=i,name=name,condition=task,track=track,level=level,rarity=TIERS[level])
assert len(CATALOG)==PHOENIX
CATALOG[PHOENIX]=dict(id=PHOENIX,name='PHOENIX',condition='Faqat SAIKO EDU yaratuvchisiga berilgan yagona medal.',track='SAIKO EDU',level=7,rarity='Yagona')

SCHEMA = """
CREATE TABLE IF NOT EXISTS medal_entries(
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 phone TEXT NOT NULL REFERENCES users(phone) ON DELETE CASCADE ON UPDATE CASCADE,
 medal INTEGER NOT NULL CHECK(medal BETWEEN 0 AND 75),
 code TEXT NOT NULL, created INTEGER NOT NULL, status TEXT NOT NULL DEFAULT 'pending'
 CHECK(status IN ('pending','approved','returned')), feedback TEXT DEFAULT '', reviewed INTEGER,
 reviewer TEXT REFERENCES users(phone) ON DELETE SET NULL ON UPDATE CASCADE);
CREATE UNIQUE INDEX IF NOT EXISTS medal_once ON medal_entries(phone,medal) WHERE status!='returned';
CREATE INDEX IF NOT EXISTS medal_queue ON medal_entries(status,id);
CREATE INDEX IF NOT EXISTS medal_history ON medal_entries(phone,medal,id);
"""

def catalog(rows,phone,creator=False):
    stats=rows("""SELECT e.medal,SUM(CASE WHEN e.phone LIKE 'qa-reel-f72af2a-%' THEN 0 ELSE 1 END) n,MAX(e.phone=?) mine,
      (SELECT count(*) FROM users WHERE role='user' AND blocked=0 AND phone NOT LIKE 'qa-reel-f72af2a-%') total
      FROM medal_entries e JOIN users u ON u.phone=e.phone
      WHERE e.status='approved' AND u.blocked=0 AND u.role='user' GROUP BY e.medal""",phone)
    stats={r['medal']:r for r in stats}
    result=[]
    for i,m in CATALOG.items():
        r=stats.get(i)
        unlocked=creator or (i!=PHOENIX and bool(r and r['mine']))
        percent=None if i==PHOENIX else round(100*r['n']/r['total'],2) if r and r['total'] else 0
        result.append(dict(m,percent=percent,unlocked=unlocked,
                           reputation=1000 if i==PHOENIX else (m['level']+1)*10,
                           constellation=['Orion','Vega','Sirius','Atlas','Nova','Titan','Astra','PHOENIX'][m['level']]))
    return result

def register(app,learner,admin,body,rows,row,run,now,enabled):
    def student():
        phone=learner()
        if not enabled(rows)['medals']:
            abort(403)
        return phone

    @app.get('/api/medals')
    def medal_list():
        phone=student()
        progress=rows("""SELECT id,medal,status,feedback FROM medal_entries WHERE id IN
                     (SELECT MAX(id) FROM medal_entries WHERE phone=? GROUP BY medal)""",phone)
        return jsonify(items=catalog(rows,phone),progress=progress)

    @app.get('/api/medals/<int:mid>')
    def medal_code(mid):
        phone=student()
        item=row("SELECT code FROM medal_entries WHERE phone=? AND medal=? ORDER BY id DESC LIMIT 1",phone,mid)
        if not item:abort(404)
        return jsonify(item)

    @app.post('/api/medals/<int:mid>')
    def submit_medal(mid):
        phone=student()
        if mid not in CATALOG or mid==PHOENIX:abort(403)
        if (request.content_length or 0)>150000:abort(413)
        code=body().get('code')
        if not isinstance(code,str) or not code.strip() or len(code)>30000 or '\x00' in code:abort(400)
        result=run("INSERT OR IGNORE INTO medal_entries(phone,medal,code,created) VALUES(?,?,?,?)",phone,mid,code,now())
        if not result.rowcount:
            return jsonify(error='Bu medal allaqachon olingan yoki tekshiruvda.'),409
        return jsonify(ok=True)

    @app.get('/api/admin/medals/catalog')
    def medal_preview():
        admin()
        return jsonify(items=catalog(rows,None),progress=[])

    @app.get('/api/admin/medals')
    def medal_queue():
        admin()
        pending=rows("""SELECT e.id,e.medal,e.created,u.name FROM medal_entries e JOIN users u ON u.phone=e.phone
                     WHERE e.status='pending' ORDER BY e.id""")
        return jsonify(items=[dict(r,task=CATALOG[r['medal']]) for r in pending])

    @app.get('/api/admin/medals/<int:entry>')
    def read_medal(entry):
        admin()
        item=row("SELECT code FROM medal_entries WHERE id=? AND status='pending'",entry)
        if not item:abort(404)
        return jsonify(item)

    @app.post('/api/admin/medals/<int:entry>')
    def review_medal(entry):
        actor=admin()
        d=body()
        status=d.get('status')
        feedback=d.get('feedback','')
        if status not in ('approved','returned') or not isinstance(feedback,str) or len(feedback)>1000:abort(400)
        if status=='returned' and not feedback.strip():
            return jsonify(error='Nimani tuzatish kerakligini yozing.'),400
        result=run("""UPDATE medal_entries SET status=?,feedback=?,reviewer=?,reviewed=?
                   WHERE id=? AND status='pending' AND medal BETWEEN 0 AND 75""",
                   status,feedback.strip(),actor['phone'],now(),entry)
        if not result.rowcount:abort(409)
        return jsonify(ok=True)

"""Section credentials are independent of full-course graduation."""
import secrets
from flask import abort, jsonify, request

SCHEMA = """
CREATE TABLE IF NOT EXISTS section_awards(
 phone TEXT NOT NULL REFERENCES users(phone) ON UPDATE CASCADE ON DELETE CASCADE,
 section TEXT NOT NULL, course TEXT NOT NULL, title TEXT NOT NULL, recipient TEXT NOT NULL,
 serial TEXT NOT NULL UNIQUE, issued TEXT NOT NULL, completed INTEGER NOT NULL,
 total INTEGER NOT NULL, PRIMARY KEY(phone, section));
"""
TITLES = {
    "WEB-HTML": "HTML — noldan mukammal darajagacha",
    "WEB-CSS": "CSS — professional web dizayn",
    "WEB-JS": "JavaScript — noldan ilg‘or darajagacha",
    "WEB-BS": "Bootstrap 5",
    "WEB-REACT": "React.js — zamonaviy web ilovalar",
    "WEB-GIT": "Git va GitHub",
    "WEB-HOST": "Hosting va Deployment",
    "WEB-PORT": "Professional portfolio va karyera",
    "WEB-TS": "TypeScript",
    "WEB-NEXT": "Next.js",
    "PY-BASIC": "Python asoslari",
    "PY-LOGIC": "Shart operatorlari va sikllar",
    "PY-DATA": "Ma’lumotlar to‘plamlari",
    "PY-FUNC": "Funksiyalar va modullar",
    "PY-OOP": "OOP — obyektga yo‘naltirilgan dasturlash",
    "PY-FILE": "Fayllar va xatolar bilan ishlash",
    "PY-API": "API va internet bilan ishlash",
    "PY-DB": "Ma’lumotlar bazasi va SQL",
    "PY-BACKEND": "Python Backend — FastAPI",
    "PY-PROJECT": "Python amaliy loyihalari",
    "PY-BOT": "Telegram bot yaratish",
    "GD-BASIC": "Grafik dizayn asoslari",
    "GD-COLOR": "Ranglar nazariyasi",
    "GD-COMP": "Kompozitsiya va vizual iyerarxiya",
    "GD-TYPE": "Tipografika",
    "GD-PS": "Adobe Photoshop",
    "GD-AI": "Adobe Illustrator",
    "GD-FIGMA": "Figma",
    "GD-UIUX": "UI/UX dizayn",
    "GD-BRAND": "Logotip va brending",
    "GD-PORT": "Dizayner portfoliosi va karyera",
    "CL-BASIC": "Kompyuter asoslari",
    "CL-WIN": "Windows operatsion tizimi",
    "CL-FILE": "Fayllar va papkalar",
    "CL-KEY": "Klaviatura va tezkor tugmalar",
    "CL-WORD": "Microsoft Word",
    "CL-EXCEL": "Microsoft Excel",
    "CL-PPT": "Microsoft PowerPoint",
    "CL-NET": "Internetdan foydalanish",
    "CL-MAIL": "Elektron pochta",
    "CL-SEC": "Axborot xavfsizligi",
    "CL-AI": "Sun’iy intellekt vositalari",
    "WEB-BACKEND": "Backend dasturlash",
    "BLENDER-3D": "Blender 3D",
    "CYBER-SEC": "Kiberxavfsizlik",
    "KALI-LINUX": "Kali Linux",
    "SMM-1": "Instagram strategiyasi va profil",
    "SMM-2": "Reels, hook va montaj",
    "SMM-3": "Tavsiyalarga chiqish va kontent reja",
    "SMM-4": "Instagram Insights va mijoz bilan ishlash",
    "LINUX-1": "Fayllar va yo‘llar",
    "LINUX-2": "Ruxsatlar va fayl tanlash",
    "LINUX-3": "Oqimlar va tahlil",
    "LINUX-4": "Bash va kunlik hisobot",
    "DOCKER-1": "Image va konteyner",
    "DOCKER-2": "Dockerfile va yig‘ish",
    "DOCKER-3": "Tarmoq va doimiy ma’lumot",
    "DOCKER-4": "Compose orqali ilova va baza",
    "DEVOPS-1": "Koddan yig‘ilmagacha",
    "DEVOPS-2": "Testlar va sifat nazorati",
    "DEVOPS-3": "GitHub Actions va sinov muhiti",
    "DEVOPS-4": "Monitoring va tiklash",
    "FLUTTER-1": "Dart va vazifa modeli",
    "FLUTTER-2": "Ekran va vidjetlar",
    "FLUTTER-3": "Holat va foydalanuvchi amallari",
    "FLUTTER-4": "Lokal saqlash va oflayn loyiha",
    "AI-1": "Sun’iy intellekt qanday ishlaydi?",
    "AI-2": "Chatbot bilan ishlash va javobni tekshirish",
    "AI-3": "Jadval, taqdimot va media",
    "AI-4": "Kod, avtomatlashtirish va yakuniy loyiha",
    "IT-ENGLISH": "IT English",
    "IT-FREELANCE": "Freelancing"
}


def record(rec, programs, public=False):
    name = rec['recipient']
    if public:
        first, last = name.split()
        name = first + ' ' + last[0] + '.'
    return dict(serial=rec['serial'], status='issued', name=name, title=rec['title'],
                date='.'.join(reversed(rec['issued'].split('-'))), section=rec['section'],
                program=programs[rec['course']], completed=rec['completed'], total=rec['total'],
                percent=round(100*rec["completed"]/rec["total"],1))


def register(app, row, rows, run, learner, admin, body, today, assigned, states, groups, sections, exams, programs):
    @app.route('/api/section-awards', methods=['GET','POST'])
    def award():
        p = learner()
        if request.method == 'GET':
            return jsonify(items=[record(r,programs) for r in rows(
                'SELECT * FROM section_awards WHERE phone=? ORDER BY issued DESC',p)])
        d = body()
        section = d.get('section')
        if not isinstance(section,str) or section not in sections:
            abort(400)
        course = next((c for c in groups if section in groups[c]), None)
        if not course or course not in assigned(p):
            abort(403)
        lookup = 'SELECT * FROM section_awards WHERE phone=? AND section=?'
        existing = row(lookup,p,section)
        if existing:
            return jsonify(record(existing,programs))
        marks = states(p,[course])
        if not sections.get(section) or any(marks.get(t,{}).get('status') != 'done' for t in sections[section]):
            return jsonify(error='Avval bo‘limni to‘liq yakunlang.'),409
        parts = []
        for key in ('first','last'):
            value = d.get(key)
            if not isinstance(value,str):
                abort(400)
            value = value.strip()
            if not (2 <= len(value) <= 40 and value[0].isalpha() and sum(ch.isalpha() for ch in value)>=2
                    and all(ch.isalpha() or ch in "'‘’ʻʼ-" for ch in value)):
                return jsonify(error='Ism va familiyani alohida, harflar bilan yozing.'),400
            parts.append(value)
        total = sum(t not in exams for t in sections[section]) or len(sections[section])
        if not total:
            abort(409)
        run("""INSERT INTO section_awards(phone,section,course,title,recipient,serial,issued,completed,total)
            VALUES(?,?,?,?,?,?,?,?,?) ON CONFLICT(phone,section) DO NOTHING""",
            p,section,course,TITLES.get(section,section),' '.join(parts),'SE-'+secrets.token_hex(10).upper(),today(),total,total)
        return jsonify(record(row(lookup,p,section),programs))

    @app.get('/api/mobile-news')
    @app.route('/api/admin/mobile-news',methods=['GET','POST'])
    def mobile_news():
        staff = request.path.startswith('/api/admin/')
        if staff:
            admin()
        if request.method == 'POST':
            d = body()
            text = d.get('message')
            if not isinstance(text,str) or len(text)>180 or not isinstance(d.get('enabled'),bool):
                abort(400)
            if d['enabled'] and not text.strip():
                abort(400)
            run("INSERT OR REPLACE INTO service_config(k,v) VALUES('app-reminder',?)",
                ('1' if d['enabled'] else '0')+text.strip())
        saved = row("SELECT v FROM service_config WHERE k='app-reminder'")
        value = saved['v'] if saved else '1Bugungi darsingizni davom ettiring. SAIKO EDU’da yangi mashqlar sizni kutmoqda.'
        enabled = value.startswith('1')
        return jsonify(enabled=enabled, message=value[1:] if staff or enabled else '')

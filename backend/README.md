# SAIKO EDU: yangilangan versiya

## Ishga tushirish
Backend (avvalgidek):   cd backend  ->  python app.py
Frontend (avvalgidek):  cd frontend ->  npm run dev

Yangi kutubxona kerak emas. Birinchi ishga tushganda backend users.json va progress.json
dagi ma'lumotlarni o'zi saiko.db (SQLite) ga ko'chiradi. Parollar o'zgarmaydi.
Eski JSON fayllar shundan keyin ishlatilmaydi (zaxira sifatida qoldiring).

## Admin panel (admin telefon raqami bilan kiring)
Bosh, O'quvchilar, Ishlar, Ballar, Kirish, Xatolar.
Chapga/o'ngga suring yoki pastdagi tugmalarni bosing.

## Yangi mavzu qo'shish
1) frontend/src/courses.js ga mavzu qo'shing
2) backend/curriculum.py dagi SECTIONS ga shu id ni yozing
3) Test bo'lsa: lessonData.js ga savollar, curriculum.py dagi ANSWERS ga to'g'ri javoblar (0 dan)

## Serverga qo'yganda
HTTPS bilan: HTTPS=1 python app.py (cookie xavfsiz bo'ladi)
saiko.db, uploads/, secret.key ni zaxiralab turing.

## Yangi versiya
- HTML 15 mavzu, har biriga namunaviy test va amaliy ish. Testdan o'tish: 80%.
- Darslar panelida matn, kod, savollar, javoblar, topshiriq va MP3/WAV ovoz fayli tahrirlanadi.
- O'quvchilar bo'limida admin yoki o'quvchi roli va o'zingiz tanlagan parol (8–128 belgi).
- Ishlar bo'limida amaliy ishlar tekshiriladi; tasdiqlansa keyingi mavzu ochiladi.
- Yangi bo'lim/mavzu ID qo'shish hozircha courses.js va curriculum.py orqali.

## Lokal ishga tushirish
1. backend ichida `pip install -r requirements.txt`, `python create_admin.py`, `python app.py`.
2. Boshqa terminalda frontend ichida `npm install`, `npm run dev`.
3. Vite ko'rsatgan manzilni oching.

## Internetga chiqarish (Docker, masalan Render)
1. GitHub repository yarating, ZIP ichidagi saikoedu papkasi tarkibini yuklang. Maxfiy fayllarni yuklamang.
2. Render da Docker Web Service yarating, GitHub repository ulang. Persistent Disk qo'shing, mount path `/data`. Disk odatda pullik tarif talab qiladi. Bitta instance ishlating.
3. Deploy qiling. HTTPS=1 va DATA_DIR=/data Dockerfile da belgilangan. Port 8000.
4. Server Shell orqali `python create_admin.py` ni ishga tushiring va o'z telefon/parolingizni kiriting. Shell mavjud bo'lgan tarif kerak.
5. Berilgan HTTPS manzilini oching. Frontend va API bitta domenda ishlaydi. Netlify shart emas.
6. /data ni muntazam zaxiralang (SQLite uchun online backup ishlating). Disk bo'lmasa deploydan keyin ma'lumot yo'qolishi mumkin.

Ovoz yozuvlarini o'zingiz tayyorlab admin paneldan yuklaysiz (25 MB gacha). Eski HTML ID lar saqlangan, lekin testlar yangi namunaviy savollarga almashtirilgan. Frontend build va hostingni amalda tekshirish kerak.

## V5 Glass dizayn
Frontend: `npm install` (react-icons yangi kutubxonasi), `npm run dev`.
Backend V3 bilan bir xil. Mavjud bazani saqlang. Ushbu paket dizayn yangilanishi; yangi kurslar, muddat nazorati va ElevenLabs generatsiyasi hali kiritilmagan. Internetga ulanish bo'lmagani uchun npm build tekshirilmagan.

## Obsidian dizayn yangilanishi
Login, admin va o'quvchi sahifalariga umumiy SVG brend belgisi va favicon qo'shildi. Footer Instagram va Telegram saikoeduuz manzillariga bog'langan. Bu dizayn patchi: kurs biriktirish, muddat, yangi testlar va ElevenLabs audio hali amalga oshirilmagan. Eski SQLite bazani saqlang.

### Uyga vazifalar filtri
Admin > O‘quvchilar: Barchasi, Uyga vazifalar, Tekshirilgan. O‘quvchini tanlab ishlarini baholang. PNG logo yangilandi.

## Yangilanish
Footer: https://t.me/saikoeduuz, https://instagram.com/saikoeduuz, https://t.me/kamolovsaiko. Oquvchi profilida Toshkent vaqti bilan boshlanish va tugash muddatini belgilang. Eski bazani zaxiralang.

## Curriculum and media update
40 courses, 750 topic entries. Only WEB-INTRO-001 has complete new lesson content; other new topics are explicitly marked drafts. Admin > Darslar allows audio/video upload and removal only. Files are stored in backend uploads (or DATA_DIR/uploads). Back up database and uploads before upgrading. New topic IDs differ from legacy IDs; old progress is not automatically mapped. Media limit: 200 MB per request. No media is required for text lessons. Final exams are not included yet.

## 100 lesson update
10 Web Intro, 35 HTML, 55 CSS theory lessons integrated. Existing quizzes, media and student records are preserved. New quizzes and assignments are pending. Back up existing database and uploads before replacing application files.

## Yangilanish
160 ta yangi nazariy dars import qilindi. Jami 260 ta nazariy dars. Backend alohida biriktiriladigan kurs, 60 ta mavzu hozircha draft. Git 10 ta dars hali draft.

## Git update
10 WEB-GIT theory lessons imported; 270 frontend theory lessons total. Backend theory pending.

## Backend update
60 WEB-BACKEND theory lessons integrated; 330 web theory lessons total. Quizzes and assignments pending.

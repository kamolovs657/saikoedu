# SAIKO EDU V9

Windows uchun tezkor start — ZIPni oching va saikoedu ichida START.bat faylini ikki marta bosing. Python 3.12 va birinchi ishga tushirishda internet kerak. Yangi bazada bosh admin hisobi avtomatik yaratiladi. Terminalni ochiq qoldiring.

Bosh sahifa http://127.0.0.1:5000/ manzilida ochiladi. Kirish tugmasi orqali +998 tanlangan bo‘lsa 942236823 va belgilagan parolingizni kiriting. Oldindan ochilgan sessiya bo‘lsa Kirish to‘g‘ridan-to‘g‘ri tegishli kabinetga olib o‘tadi. Chiqish bosh sahifaga qaytaradi. HTML faylini diskdan alohida ochmang.

## Videolar

Admin panelining Darslar bo‘limida yo‘nalish, bo‘lim, mavzuni tanlang. MP4 (H.264 va AAC tavsiya qilinadi) yoki WebM faylini tanlaganingizda yuklash boshlanadi. YouTube uchun https havolasini kiriting va Havolani saqlash tugmasini bosing. YouTube egasi boshqa saytlarda ijro etishga ruxsat bergan bo‘lishi kerak. Havola boshqa odamga ham uzatilishi mumkin. Yopiq kontentni serverga yuklang. Bir mavzuda bitta video va bitta audio bo‘ladi. Almashtirishdan oldin asl faylingizni saqlab qo‘ying. Video yuklanmaguncha yozma dars ochiladi. ZIPda tayyor videodarslar yo‘q.

Yuklash hajmi hosting chegarasidan hamda serverning 200 MB so‘rov chegarasidan past bo‘lsin. 2 GB tarifda ko‘p video uchun tashqi havolalardan foydalaning.

## Hosting

V9 birinchi ishga tushganda bosh admin uchun tayyor parol xeshini qo‘llaydi. Keyingi ishga tushirishlarda mavjud parol saqlanadi. ADMIN_PASSWORD ishlatilmaydi. GitHub repozitoriyni yopiq saqlang. Avvalgi loyihani yangilasangiz DATA_DIR ni o‘zgartirmang va bazani avval zaxiralang. Sayt.uz da Python ilova kirish nuqtasi backend papkasi ichidagi app:app. Butun loyihani ommaga ochiq papkaga joylamang. HTTPS o‘rnatilgach HTTPS=1 belgilang. Video va ma’lumotlar bazasi doimiy diskda bo‘lishi kerak.


## Kompyuterda ochish

Arxivni alohida papkaga oching. Windows PowerShell orqali Dockerfile joylashgan papkadan quyidagi buyruqlarni bajaring. Python 3.12 tavsiya etiladi. Frontend allaqachon yig‘ilgan.

```powershell
cd backend
python -m pip install -r requirements.txt
python app.py
```

Brauzerda http://127.0.0.1:5000 ochiladi. Bosh admin yangi bazada avtomatik yaratiladi.

Frontendni qayta yig‘ish uchun frontend papkasida Node 22.12+ bilan npm ci va npm run build ni bajaring. Server sinovlari backend papkasida python verify.py bilan vaqtinchalik bazada ishlaydi.

## Render va bosh admin

1. Eski bazaning zaxirasini oling. DATA_DIR ichidagi saiko.db, secret.key va uploads saqlanishi muhim. SQLite va yuklamalar doimiy disk talab qiladi. Vaqtinchalik diskda qayta joylash ma’lumotlarni yo‘qotishi mumkin.
2. GitHub repozitoriy ildiziga ZIP ichidagi fayllarni, jumladan Dockerfile ni joylang. Shaxsiy baza, kalit, .env, uploads va node_modules ni yubormang. Render Web Service uchun Dockerfile ishlatiladi. Standart DATA_DIR=/data. Avvaldan disk ishlatilsa uning to‘g‘ri manzilini saqlang.
3. Eski hisobni tiklash uchun backend/owner_setup.py orqali kalit yarating. OWNER_RECOVERY_KEY va ixtiyoriy OWNER_PROFILE_HASH ni hostingda belgilang, so‘ng /admin dagi tiklash shaklidan foydalaning.
4. SECRET_KEY uchun doimiy tasodifiy maxfiy qiymat ishlating. Oldin ochiq tarqalgan kalitni yangilang. Barcha hisoblar qayta kiradi. Manual Deploy → Deploy latest commit. Health Check Path uchun /healthz ishlaydi.
5. Telefonda saytni oching va Kirish tugmasini bosing. +998 tanlangan bo‘lsa 942236823 kiriting. Hisob turiga qarab tegishli kabinet ochiladi.
6. O‘quvchilar bo‘limida bosh admin qo‘shimcha adminlarni yaratadi, ro‘yxatini ko‘radi va o‘chiradi. Bosh adminni o‘chirib bo‘lmaydi.

## O‘quv jarayoni

- Yangi o‘quvchining muddatini kunlarda belgilang yoki bo‘sh qoldiring. Profilda Toshkent vaqti bo‘yicha sanalarni o‘zgartirish mumkin.
- Profilda Kurslar orqali yo‘nalishni biriktiring. Gorizontal kartani bosib bo‘limni oching. Har bo‘limning birinchi darsi ochiladi. Keyingisi tasdiqdan so‘ng yoki admin orqali ochiladi. Avvalgi versiyada avtomatik ochilgan testsiz darslar uchun ham shu qoida amal qiladi.
- Test boshida bitta jon band qilinadi. 80 foiz natijada qaytariladi. Testdan chiqish, sahifani qayta yuklash yoki testni topshirmaslik jon sarflaydi. Admin +1 yoki tiklash orqali qaytaradi.
- 810 darsdan 320 tasida test mavjud. CSS 1–10, Python, grafik dizayn va kompyuter savodxonligida test yo‘q. Testsiz darslarda mavjud amaliyotga to‘g‘ridan-to‘g‘ri o‘tiladi.
- Web 269, backend 60, grafik dizayn 170, kompyuter savodxonligi 150 ta amaliy ish. WEB-INTRO-001 faqat test bilan tugaydi. Python amaliyotlari berilmagan. 21 ta yakuniy loyiha tegishli bo‘lim oxirgi darsida, amaliy ish bilan bitta ZIP orqali topshiriladi va birgalikda baholanadi. Grafik dizayn loyihalari paketga kirmagan.
- Admin yechimlari faqat admin API orqali olinadi. Boshqa turdagi fayllar yoki bir nechta fayl uchun ZIP ishlating. Yuklama chegarasi 200 MB.

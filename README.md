# SAIKO EDU V10.3 — TURSO EDITION

## V10.3 — Render Free uchun doimiy Turso bazasi

Yangi deploy uchun avval **V10.3-RENDER-TURSO.md** faylini o‘qing.
Render Docker endi majburiy Turso rejimida ishlaydi: TURSO_DATABASE_URL, TURSO_AUTH_TOKEN, SECRET_KEY va birinchi baza uchun ADMIN_PASSWORD talab qilinadi. Yangi o‘quvchilar va video havolalari Render lokal diskida emas, Turso’da saqlanadi. Fayl yuklash cloud rejimida 20 MB gacha.
Mavjud lokal V10.2 ma’lumotlar bo‘lsa, ularni avtomatik o‘tkazmaydi; yangi deploydan oldin zaxira oling. Real Turso endpointi bilan qabul sinovi foydalanuvchi tomonidan bajarilishi kerak.
Quyidagi V10.2 va V9 ko‘rsatmalari tarixiy mahalliy SQLite migratsiyasi haqida; yangi Render deployida V10.3 qo‘llanmasi ustun.

## Avvalgi release’lar: lokal SQLite uchun zaxira

**V10 ZIP — saytning yangilangan kodi, jonli serverning zaxirasi emas.** Eski real baza, o‘quvchilar, video va audio fayllar ZIP ichida yo‘q. Yangilash V9 dagi yozuvlarni qayta yozmaydi, lekin hosting diskni o‘chirsa, kod oldingi ma’lumotni qaytara olmaydi. Hozirgi Render xizmatida doimiy disk va zaxira borligini tekshirmasdan yangi deploy qilmang, xizmatni o‘chirmang, tarifni yoki diskni o‘zgartirmang.

### V9 dan xavfsiz o‘tish

1. Render’da hozirgi real `DATA_DIR` manzilini tekshiring. Dockerfile dagi odatiy qiymat `/data`; bu doimiy diskga ulanganini anglatmaydi. Render Disk bo‘limida aynan o‘sha yo‘l diskning mount path ekanini aniqlang. Doimiy disk faqat pullik Web Service tariflarida mavjud; bepul xizmatning lokal fayllari qayta deploy yoki restartda yo‘qolishi mumkin. Disk qo‘shish ham yangi deployni ishga tushirishi mumkin. Rasmiy qo‘llanma: https://render.com/docs/disks va https://render.com/docs/free.
2. Amaldagi xizmatdan **deploydan oldin** butun `DATA_DIR` ni xavfsiz saqlang: `saiko.db` (SQLite backup), `uploads/` va, agar ishlatilsa, `secret.key`. Render’dagi `SECRET_KEY` kabi maxfiy Environment Variables ni alohida saqlang. Media yozuvlarini vaqtincha to‘xtating. Agar Shell va fayl uzatish uchun avtorlashtirilgan kirishingiz bo‘lsa, V10 dagi `backend/backup_data.py` skriptini eski xizmatga deploy qilmasdan uzating va quyidagi buyruqni ishlating (DATA_DIR ni aniq manzilga almashtiring):

   ```bash
   python backup_data.py backup --data-dir /data --output /tmp/SAIKO-BACKUP.zip
   ```

   Zaxirani **serverdan tashqariga** yuklab oling, arxiv ochilishini tekshiring va maxfiy saqlang. SQLite faylini ishlayotgan serverdan oddiy nusxalash o‘rniga ushbu SQLite backup mexanizmidan foydalaning.
3. Agar to‘liq zaxira olish imkoni bo‘lmasa, yangi deployni to‘xtating va hosting yordamidan foydalaning. **YouTube havolalarini qo‘shimcha tarzda saqlash** uchun eski V9 admin hisobingiz bilan o‘z saytingizda /admin ni oching. ZIP ichidagi `PREDEPLOY-YOUTUBE-LINKS.js` kodini o‘qib, Chrome DevTools → Console orqali ishga tushiring. U hozirgi YouTube havolalarini `SAIKO-YOUTUBE-LINKS.json` sifatida yuklaydi, serverda hech narsani o‘zgartirmaydi. Bu faqat havolalarni saqlaydi, o‘quvchilar, ballar, audio yoki MP4 va hujjatlarni emas. Faylni GitHubga yuklamang.
4. Eski ma’lumotni tiklash alohida, **bo‘sh** katalogda sinovdan o‘tkaziladi:
   ```bash
   python backup_data.py restore --archive SAIKO-BACKUP.zip --data-dir /path/to/empty-test-dir
   ```
   Mavjud bazaning ustidan avtomatik yozish taqiqlangan. Tekshirilgan bazani productionga ko‘chirish server to‘xtatilganida alohida boshqariladi.
5. Loyihani oching. GitHub repozitoriy ildizida `Dockerfile`, `backend/`, `frontend/` bo‘lishi kerak. Ichidagi yig‘ilgan `frontend/dist/` ham yuklansin. Shaxsiy DB, parol, zaxira ZIP, .env, uploads, node_modules va secret.key yuborilmasin.
6. Render → Environment Variables: mavjud `DATA_DIR`, HTTPS=1, mavjud `SECRET_KEY` qiymatlarini saqlang. **Yangilayotgan xizmat uchun** `SAIKO_REQUIRE_EXISTING_DB=1` qo‘ying (DB topilmasa yangi bo‘sh baza ochmaydi). Bu sozlama qo‘shish ham restartga olib kelishi mumkin — avval tashqi zaxira shart. Bosh adminning eski paroli saqlanadi. `ADMIN_PASSWORD` faqat mutlaqo yangi bazada admin yaratish uchun ishlatiladi. Yangi xizmat uchun uni kuchli maxfiy parol (8–128 belgi) qilib oldindan belgilang.
7. Zaxirani va diskni tekshirib bo‘lgach, Manual Deploy → Deploy latest commit. Health Check Path: `/healthz`. V10.2 153 yangi yozuvni (150 mavzu + 3 imtihon) **faqat mavjud bo‘lmagan ID** lar bilan qo‘shadi. Bitta oldingi SQLite nusxasi `DATA_DIR/backups/before-v10.db` ga yoziladi. Bu ichki nusxa tashqi zaxira o‘rnini bosmaydi.
8. Eski admin loginini, kamida bir necha YouTube video darslarini, talaba kurslari va progressini tekshiring. V10 admin paneli tepasidagi **Zaxira ZIP** tugmasi bosh admin orqali baza va yuklangan fayllarni yuklaydi (maxfiy session kalitini alohida saqlang). Darslar bo‘limida YouTube JSON havolalarini eksport/import qilish mumkin. Import faqat videosi bo‘sh mavzuga ishlaydi; mavjud video almashtirilmaydi. 

## Kompyuterda ishga tushirish

1. ZIPni oching, `saikoedu` ichidagi `START.bat` ni ikki marta bosing. Python 3.12 va birinchi ishga tushirishda internet kerak.
2. Faqat yangi bazada bosh admin parolini terminalda ikki marta kiriting (kamida 8 belgi); yozayotgan parol ekranda ko‘rinmaydi. Avvalgi baza mavjud bo‘lsa parol va hisoblar saqlanadi.
3. Bosh sahifa: http://127.0.0.1:5000/. Kirish tugmasini bosing. Bosh admin telefoni +998 942236823. Avvalgi bazada amaldagi parol; yangi bazada o‘zingiz belgilagan parol. Terminalni ochiq qoldiring.

Mac/Linux yoki PowerShell uchun:
```bash
cd backend
python -m pip install -r requirements.txt
python local_start.py
```

Frontend tayyor yig‘ilgan. Manba kodni o‘zgartirsangiz `frontend/` papkasida Node 22.12+ bilan `npm ci` va `npm run build` bajaring. Docker image oldindan yig‘ilgan dist bilan ishlaydi.

## V10 yangiliklari

| Kurs | Dars | Mavzu testi | Amaliy ish | Yakuniy imtihon |
|---|---:|---:|---:|---:|
| Blender 3D | 50 | 500 | 50 | 40 savol |
| Kiberxavfsizlik | 60 | 600 | 60 | 40 savol |
| Kali Linux | 40 | 400 | 40 | 40 savol |
| Jami | 150 | 1500 | 150 | 120 savol |

- Uchta qo‘shimcha yakuniy loyiha. Oxirgi mavzu amaliyoti bilan loyiha birgalikda topshiriladi; ustoz tasdiqlagach yakuniy imtihon ochiladi.
- Dars → 10 savolli test (10 daqiqa, 80%) → amaliy topshiriq → admin tasdiqlashi. Yakuniy imtihon: 40 savol, 30 daqiqa, kamida 80%.
- Admin → O‘quvchilar → o‘quvchi profili → Kurslar → yo‘nalish → ochiq darsda **Testni o‘tkazib yuborish**. Test balli yoki Coin sun’iy berilmaydi. Testda qolgan faol urinish bekor qilinadi, band qilingan jon qaytariladi. Amaliyot ochiladi. Hali ish topshirilmagan bo‘lsa test qaytarilishi mumkin. Yakunlangan va amaliyot topshirilgan mavzuni qaytarish uchun eski reset mexanizmlaridan ehtiyotkorlik bilan foydalaning.
- Kod muharriri: HTML5 boshlang‘ich shabloni, bo‘sh index.html ga `!` yozib Enter/Tab, telefonda `! HTML5` tugmasi; CSS va JS, virtual terminal, Python ishga tushirish (Pyodide internetga bog‘liq), Web natijasi. Mavjud brauzer lokal kodlari saqlanadi (brauzer ma’lumotini o‘chirmang). Bu to‘liq VS Code yoki real OS terminali emas.
- Bosh sahifada 8 yo‘nalish, qidirish, kursga yozilish, Telegram kontakt va 3 ta SAIKO EDU uchun tayyorlangan mahalliy MP4 promo video; Instagram sahifasi havolasi ham footerda saqlangan.
- Telefon ekranlari uchun karta, dock, admin tugmalari, dars/test va kod muharriri moslashtirilgan. React build tekshirilgan, ammo bu muhitda Chromium bajariluvchi fayli bo‘lmagani uchun jonli 390px ekran sinovi o‘tkazilmadi; Render’da telefonda va desktopda tekshiring.
- Admin darsga YouTube, MP4/WebM, audio qo‘shishi mumkin. Avvalgi havolalar SQLite yozuvi saqlanganda saqlanadi. YouTube egasi embedga ruxsat berishi kerak. Yangi kurslar matnli darslar bilan tayyorlangan, ularning video va audio fayllari egasi orqali keyin qo‘shiladi.

## Mazmun va sifat

Kurslar hajmi mustaqil ravishda 50/60/40 mavzu qilib tanlangan. Yangi nazariya — qisqa, atama va amaliy mashq asosidagi boshlang‘ich materiallar; testlar tushuncha tanlash va ta’rifni tekshirishga asoslangan. Murakkablik belgilari bor, lekin mutaxassis tomonidan to‘liq pedagogik baholanmagan. Yangi kiberxavfsizlik va Kali Linux darslari faqat himoyalash hamda ajratilgan ruxsatli laboratoriyalar uchun.

Eski V9 kontenti o‘zgartirilmagan. 810 faol avvalgi mavzudan 320 tasida test bor edi, qolganlar uchun eski test va amaliyot holati o‘zgarishsiz qoldi; oldingi 7 final savollar faylda saqlangan, ularning V9 alohida imtihon interfeysi mavjud emas edi. V10.2 yangi uchta yakuniy imtihonni faol qo‘shadi. Batafsil ma’lumot `QUALITY_REPORT.md` va `INTEGRATION_REPORT.json` da.

## Sinovlar

```bash
cd backend
python verify.py
python verify_v10.py
```

Ikkalasi vaqtinchalik, sun’iy sinov bazasini ishlatadi. Production bazaga ulanish shart emas.

## V10.1 — reklama videolari va kod muharriri

- Bosh sahifadagi Instagram iframe kartalari o‘rniga 3 ta SAIKO EDU uchun maxsus yaratilgan, 22 soniyalik O‘zbekcha animatsion promo MP4 videolar joylandi. Har birida matnli grafikalar, SAIKO logotipi va original instrumental fon bor; ovozli diktor qo‘shilmagan.
- Videolar: afzalliklar; platforma qanday ishlashi; 8 yo‘nalish va kurslar narxi **100 000 so‘mdan**. Narxning davri yoki har kurs uchun alohida tarif ko‘rsatilmagan, aniq tarif ustoz bilan aniqlashtiriladi.
- Video fayllari `frontend/public/promos/` va tayyor yig‘ilgan `frontend/dist/promos/` da; Instagram tashqi havolasi footerda saqlangan. Video bosilganda yuklanadi, mobil ekranda ketma-ket kartalar.
- Kod muharririda global `.tag` klassi sintaksis rangiga to‘qnashib, HTML tegini alohida qator va katta harflarda ko‘rsatish xatosi tuzatildi. Endi sintaksis tokenlari alohida nomlangan va bir xil monospace satr o‘lchami ishlatiladi. Mavjud localStorage kodi saqlanadi.
- Backend va dars ma’lumotlari ushbu tahrirda o‘zgartirilmagan. Bepul Render’dagi SQLite zaxirasi bo‘yicha yuqoridagi ogohlantirishlar aynan amal qiladi; eski bazani zaxiralamay deploy qilmang.


## V10.2 — faol katalog qisqartirildi

- 8 yo‘nalish, 44 kurs, 960 oddiy dars, 3 faol yakuniy imtihon va 799 amaliy ish. Promo videolardagi statistika moslashtirildi; narx 100 000 so‘mdan.
- Qolgan darslar, testlar va amaliy topshiriqlar V10.1 bilan aynan bir xil. Amaliy topshiriqlarni takomillashtirish keyingi versiyaga qoldirildi.
- Yangi bazaga faqat faol paketdagi materiallar qo‘shiladi. Agar oldingi V10.1 bazasi ishlatilsa, katalogdan chiqarilgan kursning avvalgi yozuvlari zaxira va tarix sifatida diskda qoladi, lekin kurs biriktirish, dars ochish, topshiriq tekshirish hamda faol progress ro‘yxatida ko‘rinmaydi. Mavjud o‘quvchilar, boshqa darslar, video havolalari, fayllar va avval olingan Coin o‘chirib yuborilmaydi.
- V10.1 dan yangilashda server va frontendni to‘xtatib, manba fayllarini yangilang; mavjud DATA_DIR, saiko.db, secret.key va uploads ni almashtirmang. Yangi deploydan oldin to‘liq tashqi zaxira zarur, ayniqsa Render Free ishlatilsa.

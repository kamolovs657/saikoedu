# SAIKO EDU • Mobil yangilanish

## Kompyuterda ochish

Arxivni alohida papkaga oching. Windows PowerShell orqali saikoedu papkasidan quyidagi buyruqlarni bajaring. Python 3.12 tavsiya etiladi. Frontend allaqachon yig‘ilgan.

```powershell
cd backend
python -m pip install -r requirements.txt
python app.py
```

Brauzerda http://127.0.0.1:5000 ochiladi. Yangi lokal bazada birinchi kirish uchun serverni to‘xtatib, shu papkada python create_admin.py ni ishga tushiring va bosh admin raqamini +998 bilan kiriting. Mavjud hisobni qayta yaratmang.

Frontendni qayta yig‘ish uchun frontend papkasida Node 22.12+ bilan npm ci va npm run build ni bajaring. Server sinovlari backend papkasida python verify.py bilan vaqtinchalik bazada ishlaydi.

## Render va bosh admin

1. Eski bazaning zaxirasini oling. DATA_DIR ichidagi saiko.db, secret.key va uploads saqlanishi muhim. SQLite va yuklamalar doimiy disk talab qiladi. Vaqtinchalik diskda qayta joylash ma’lumotlarni yo‘qotishi mumkin.
2. GitHub repozitoriy ildiziga saikoedu papkasining ichini, jumladan Dockerfile ni joylang. Shaxsiy baza, kalit, .env, uploads va node_modules ni yubormang. Render Web Service uchun Dockerfile ishlatiladi. Standart DATA_DIR=/data. Avvaldan disk ishlatilsa uning to‘g‘ri manzilini saqlang.
3. Bosh admin raqami +998 94 223 68 23. Mavjud admin shu raqam bilan kirsa bosh admin vakolatiga ega. Yangilanishdan so‘ng qayta login talab qilinadi. Parol arxivda yo‘q.
4. Shell ishlatmasdan yaratish yoki tiklash uchun kompyuterda backend papkasida python owner_setup.py ni bajaring. Shaxsiy savollar kerak bo‘lsa ha deb yozing. Javoblar terminalda ko‘rinmaydi. Ism uchun Said yoki Saidbek mos keladi. Hosil bo‘lgan OWNER_RECOVERY_KEY va ixtiyoriy OWNER_PROFILE_HASH qiymatlarini Render Environment bo‘limiga alohida kiriting. Kalitni chatga yoki GitHub’ga joylamang.
5. Yangilangan sayt manziliga /admin qo‘shing. Hisobdan chiqqan holda “Bosh admin kirishini tiklash”ni oching. Raqam, bir martalik kalit, sozlangan bo‘lsa savollar javoblari va yangi 12+ belgili maxfiy parol kiriting. Eski parol va sessiyalar bekor bo‘ladi. Hisob raqami saqlanadi. Keyingi tiklashda yangi kalit kerak. Kalitdan foydalangach Environment’dan olib tashlash tavsiya etiladi. Doimiy disksiz qayta deploy qilmang.
6. O‘quvchilar bo‘limida bosh admin qo‘shimcha adminlarni yaratadi, ro‘yxatini ko‘radi va o‘chiradi. Bosh adminni o‘chirib bo‘lmaydi.

## O‘quv jarayoni

- Yangi o‘quvchining muddatini kunlarda belgilang yoki bo‘sh qoldiring. Profilda Toshkent vaqti bo‘yicha sanalarni o‘zgartirish mumkin.
- Profilda Kurslar orqali yo‘nalishni biriktiring. Gorizontal kartani bosib bo‘limni oching. Har bo‘limning birinchi darsi ochiladi. Keyingisi tasdiqdan so‘ng yoki admin orqali ochiladi. Avvalgi versiyada avtomatik ochilgan testsiz darslar uchun ham shu qoida amal qiladi.
- Test boshida bitta jon band qilinadi. 80 foiz natijada qaytariladi. Testdan chiqish, sahifani qayta yuklash yoki testni topshirmaslik jon sarflaydi. Admin +1 yoki tiklash orqali qaytaradi.
- 810 darsdan 320 tasida test mavjud. CSS 1–10, Python, grafik dizayn va kompyuter savodxonligida test yo‘q. Testsiz darslarda mavjud amaliyotga to‘g‘ridan-to‘g‘ri o‘tiladi.
- Web 269, backend 60, grafik dizayn 170, kompyuter savodxonligi 150 ta amaliy ish. WEB-INTRO-001 faqat test bilan tugaydi. Python amaliyotlari berilmagan. 21 ta yakuniy loyiha tegishli bo‘lim oxirgi darsida, amaliy ish bilan bitta ZIP orqali topshiriladi va birgalikda baholanadi. Grafik dizayn loyihalari paketga kirmagan.
- Admin yechimlari faqat admin API orqali olinadi. Boshqa turdagi fayllar yoki bir nechta fayl uchun ZIP ishlating. Yuklama chegarasi 200 MB.

## Bosh sahifa, profil va Coin

- Tizimga kirmagan tashrifchi / manzilida kurslarni ko‘radi. /login orqali kiradi. /admin orqali bosh admin kirishini tiklash mumkin.
- Mahalliy bazani almashtirmang. Yangilashdan oldin serverni to‘xtatib, DATA_DIR nusxasini saqlang. backend papkasida python -m pip install -r requirements.txt buyrug‘ini qayta bajaring. Profil rasmlari uchun Pillow qo‘shilgan. python app.py bazaga kerakli ustunlarni qo‘shadi.
- Admin panelida O‘quvchilar bo‘limiga kirib, kerakli o‘quvchini tanlang. Mas’ul ustoz va rasmni belgilang. PNG, JPEG va WebP rasmlar 5 MB va 16 megapikselgacha qabul qilinadi. Profil tahriri faqat adminlarga ochiq. Reytingda ism, rasm va ustoz boshqa o‘quvchilarga ko‘rinadi. O‘quvchi roziligi bilan rasm yuklang.
- Avvalgi XP qoldig‘i 1:1 Coin sifatida saqlanadi. Yangi test uchun kamida 80% kerak. Mukofot 10 dan xatolar soni va har takroriy urinish uchun 2 ayirilgach qoladigan miqdorga teng. Kamida 1 Coin beriladi. Jon tiklash takroriy urinishlar hisobini o‘chirmaydi. Mavzuni qaytadan boshlash natija va shu mavzudan yig‘ilgan Coinlarni ham olib tashlaydi.
- Amaliy topshiriq ma’qullanganda bahoning har to‘liq 10 bali uchun 1 Coin beriladi. Qaytarilgan ishga Coin berilmaydi.
- Reytingda bloklanmagan hisoblar jami Coin bo‘yicha tartiblanadi. Tenglikda oldinroq ochilgan hisob yuqorida turadi. Reyting va profil sahifalari ochiq bo‘lganda statistika 5 soniyada yangilanadi.

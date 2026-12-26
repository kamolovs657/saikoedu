# SAIKO EDU V10.3 — sifat nazorati

## Tayyorlangan va tekshirilgan

- SAIKO-EDU-V9.zip asosida yangilandi. Oldingi 825 seed yozuvi (810 faol mavzu, 15 qo‘shimcha eski yozuv) va barcha eski amaliyot/loyiha/final JSON obyektlari aynan saqlandi.
- 150 yangi yozma dars, 1 500 mavzu testi, 150 amaliy topshiriq, 3 loyiha, 3 imtihon va 120 imtihon savoli. ID lar takrorlanmaydi; har mavzuda 10 savol, har variant 4 noyob javob, answer 0..3, har amaliyot/loyiha mezoni 100 ball. 960 faol oddiy dars + 3 imtihon (963 ta faol mavzu). Aniq kurslar kesimidagi hisobot INTEGRATION_REPORT.json da.
- V9 source bilan sun’iy eski SQLite baza yaratildi; haqiqiy migratsiya kodi bilan V10 ga o‘tkazildi. Barcha 825 eski lesson row byte-for-byte, jumladan testlar, o‘zgartirilgan dars JSON, YouTube/audio linklari, admin hash, o‘quvchi, ruxsat, ball, progress, topshiriq, faol sessiya va upload bir xil qoldi. V10 dastlabki migratsiyasi sinovdan o‘tgan; joriy katalog 153 yangi faol ID qo‘shadi. Takroriy ishga tushirish o‘zgarmadi. SQLite snapshot egasining amaldagi DB nusxasini saqladi; mavjud DB talab qilinib topilmasa boot xato bilan to‘xtadi.
- backend/verify.py: auth, owner, kurs ruxsatlari, test/life, amaliy topshirish va review, media, expiry, loyiha, coin, profil, 61 kishilik reyting, sahifa marshrutlari, YouTube link validatsiyasi — PASS.
- backend/verify_v10.py: uchta kursning qulf/ruxsat, test waiver, jonni qaytarish, testni qayta majburiy qilish, ball berilmasligi, amaliy topshirish, 40 savol/30 daqiqalik imtihon va vaqt tugashi, backup va restore, owner-only YouTube recovery; mavjud videoni almashtirmaslik — PASS.
- Vite production build, gzip, React server-side rendering: PASS. 8 yo‘nalish, 3 mahalliy promo videoning posteri va HTML5 boshlang‘ich editor markup aniqlandi.
- To‘liq interaktiv telefon/desktop brauzer vizual sinovi: bajarilmadi (bu muhitda Chromium executable mavjud emas); deploymentdan oldin telefon va desktopda qo‘lda tekshirish lozim. HTML ! + Enter/Tab implementatsiyasi va mobil tugma manba kodida mavjud, SSR faqat boshlang‘ich shablonni tekshirgan.
- Real Render instance, disk, bazasi yoki servis sozlamalari tekshirilmagan va o‘zgartirilmagan. V9 fixture sinovi production kafolati emas. README dagi oldindan to‘liq backup zarur.
- Instagram Reels asl profil havolalari, iframe va tashqi link qo‘yilgan; embed ijrosi tashqi platforma va post ruxsatiga bog‘liq. Yangi mavzularga tayyor video/audio material kiritilmagan.
- Yangi darslar ixcham, 5 ta mavzuga mos tushuncha va alohida amaliy ish bilan. Savollar ta’rif/tushuncha asosida; uch daraja metama’lumoti bor, lekin pedagogik og‘irlik to‘liq mustaqil tekshiruvdan o‘tmagan. Kurs hajmi 50/60/40 erkin tanlangan. Eski yetishmaydigan V9 mavzu testlari to‘ldirilmagan; eski 7 final saqlangan, yangi kurslarning 3 finali faollashtirilgan.

## Xavfsiz tarqatish

Arxivda faqat loyiha manba kodi, o‘quv materiallari, dist, konfiguratsiya va hujjatlar bor. Production bazasi, kalit, login paroli, video upload va shaxsiy ma’lumotlar yo‘q. Admin paroli faqat yangi bo‘sh bazada muhit o‘zgaruvchisi yoki START.bat ishga tushishi orqali tanlanadi.


## V10.1 qo‘shimcha tekshiruv
- Landing sahifada 3 ta haqiqiy mahalliy H.264/AAC MP4 fayl, har biri 720×960, 22 soniya, animatsion O‘zbekcha yozuvlar bilan. Mualliflik SAIKO brendiga mos dizayn va original instrumental fon, diktorsiz; narx 100 000 so‘mdan foydalanuvchi ko‘rsatmasiga muvofiq.
- Videolar, posterlar, build va static byte-range so‘rovlar alohida tekshiriladi. Oldingi Instagram iframe kartalari olib tashlandi; Instagram tashqi profil havolasi qoldi.
- Kod muharririda .tag to‘qnashuvi aniqlanib, izolyatsiyalangan studio-token-* klasslari va inline uslub qo‘llandi.
- V10 bilan backend va ma’lumotlar fayllari o‘zgarmaydi; mavjud SQLite/YouTube yozuvlariga tegilmaydi. Render Free bo‘yicha tashqi zaxira talab etiladi.
- Interaktiv brauzerda vizual sinov bu muhitda mavjud bo‘lmagan Chromium bajariluvchi fayli sabab bajarilmadi.


## V10.2 tekshiruvi
- Katalogdan chiqarilgan yo‘nalishning 50 darsi, 500 mavzu testi, 50 amaliy ishi, yakuniy 40 savolli imtihoni, bitta loyihasi, ikonka va promo matnlari paketdan chiqarildi. Qolgan dars, test, loyiha, amaliy ish obyektlari V10.1 bilan bir xil.
- 8 yo‘nalish, 44 kurs, 960 oddiy dars va 3 faol imtihon. 799 amaliy ish, 24 loyiha. Ikki ta promo video yangilandi, platforma videosi o‘zgarishsiz.
- Oldingi bazadan chiqarilgan kurs ro‘yxatdan yashiriladi; eski yozuvlar va foydalanuvchilar fayllari avtomatik yo‘q qilinmaydi. Bu yondashuv avval saqlangan ma’lumotlarni himoya qiladi. Real Render bazasi bilan ishlanmagan.
- Backend verify.py va verify_v10.py regressiya sinovlari PASS. To‘liq interaktiv telefon brauzeri mavjud bo‘lmagani sabab vizual jonli sinov bajarilmagan.
- V9 → V10.2 migratsiya (153 yangi yozuv) va V10.1 → V10.2 sun’iy test migratsiyasi PASS; eski SQLite yozuvlari, YouTube havolalari, parollar, ballar va fayllar o‘zgarmagan. Eski chiqarilgan kurs API da yangi faol kurs sifatida ochilmaydi.

## V10.3 — Turso Cloud
- V10.2 katalog, dars/test/practice/final JSON va 3 promo video fayllari o‘zgarmagan.
- SQLite lokal regressiya: verify.py, verify_v10.py PASS.
- Libsql 0.1.11 drayveri, izolyatsiyalangan persistent backing file, ikki alohida ishga tushirish va boshqacha DATA_DIR bilan: verify_v103.py PASS. YouTube, o‘quvchi, admin paroli/sessiya, progress/Coin, fayl, audio, avatar, ruxsat, backup, byte-range va qayta yuklanishda seed 0.
- Remote transportning haqiqiy Turso endpointiga tarmoq/auth sinovi o'tkazilmagan; production token olinmagan.
- Vite production build PASS; dizayn o‘zgartirilmagan, yuklama limiti va admin baza turi ko‘rsatiladi.
- Cloud fayl limiti 20 MB; yirik backup uchun Turso dashboard eksporti talab qilinishi mumkin. Mahalliy V10.2 bazasi avtomatik cloudga ko‘chirilmaydi.

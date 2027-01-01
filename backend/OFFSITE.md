# SAIKO EDU · Ikkinchi zaxira

Vercel → saikoedu-backend → Settings → Environment Variables → Production.
Faqat yopiq bucket ishlating. Frontend yoki GitHub’ga qiymatlarni yozmang.

* BACKUP_PROVIDER — s3 yoki r2
* BACKUP_BUCKET — bucket nomi
* BACKUP_ACCESS_KEY_ID va BACKUP_SECRET_ACCESS_KEY — faqat shu bucketdagi saiko/ uchun yozish va HeadObject uchun o‘qish huquqi
* BACKUP_KEY_HEX — 32 tasodifiy bayt, 64 ta hex belgi. Masalan, mahalliy terminalda `openssl rand -hex 32`. Alohida maxfiy nusxasini saqlang. Yo‘qolsa faylni ochib bo‘lmaydi.
* S3 uchun BACKUP_REGION, masalan eu-central-1
* R2 uchun R2_ACCOUNT_ID — 32 belgili hisob identifikatori
* BACKUP_ENABLED — hammasi tayyor bo‘lgach 1 qiling, production’ga qayta deploy qiling.

Kunlik vazifa Toshkent vaqti bilan 02:00 da ishlashga rejalangan. Ichki nusxa tayyor bo‘lgach tashqi fayl yuboriladi. Bugungi nusxa avval tayyor bo‘lgan bo‘lsa, keyingi kunni kuting. Bucketda saiko/ ni tekshiring. Tashqi xato adminning Xatolar bo‘limiga yoziladi. Saqlash muddatini bucketda belgilang.

## Tiklashni tekshirish

Ishonchli kompyuterda cryptography o‘rnatilgan Python muhitida BACKUP_KEY_HEX ni xavfsiz muhit orqali bering. Yuklangan nusxaga mos kalitni tanlang.

`python offsite.py nusxa.db.gz.enc tekshiruv.db`

Natija yangi, shifrdan chiqarilgan SQLite fayli. Faqat yopiq va himoyalangan joyda tekshiring. Dastur mavjud faylni almashtirmaydi. Jonli bazaga avtomatik yozmaydi. Ilovaning asl SECRET_KEY qiymatini ham alohida saqlang.

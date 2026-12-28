"""Four related choices per group. Each prompt is tested once per paper."""
BANK = {
"python": """
list|Elementlar tartibini saqlaydigan o‘zgaruvchan ketma-ketlik
tuple|Vergul bilan tuziladigan o‘zgarmas ketma-ketlik
dict|Kalit orqali qiymatni topadigan tuzilma
set|Takroriy elementlarni saqlamaydigan tartibsiz to‘plam
len|Satr uzunligini hisoblaydi
sum|Sonli ro‘yxat elementlarini qo‘shadi
max|Eng katta qiymatni qaytaradi
sorted|Asl ro‘yxatni o‘zgartirmay saralangan yangi ro‘yxat beradi
append|Ro‘yxat oxiriga bitta obyekt qo‘shadi
extend|Boshqa ketma-ketlik elementlarini ro‘yxat oxiriga bittadan qo‘shadi
pop|Ro‘yxatdan indeks bo‘yicha elementni olib, qiymatini qaytaradi
clear|Ro‘yxatni joyida to‘liq bo‘shatadi
continue|Siklning joriy qadamini tashlab keyingisiga o‘tadi
break|Eng ichki siklni darhol tugatadi
return|Funksiyani yakunlab qiymatni chaqiruvchiga beradi
yield|Generator qiymatini berib, ijroni vaqtincha to‘xtatadi
KeyError|Oddiy lug‘atda mavjud bo‘lmagan kalit d[k] bilan so‘raldi
IndexError|Bo‘sh ro‘yxatning 0-indeksi so‘raldi
ValueError|int('abc') chaqirildi
TypeError|Butun son va satr + orqali qo‘shildi
except|Muayyan istisnoni ushlash uchun yoziladi
finally|try blokidan chiqishda tozalash amali bajariladigan bo‘lim
raise|Istisnoni ataylab yuzaga keltiradi
assert|Shart yolg‘on bo‘lsa oddiy rejimda AssertionError beradi
read|Ochiq fayldan matnni o‘qiydi
write|Ochiq faylga berilgan satrni yozadi
seek|Fayldagi kursorni belgilangan joyga suradi
tell|Fayl kursorining hozirgi holatini qaytaradi
__init__|Yaratilgan obyektning boshlang‘ich atributlarini sozlaydi
__str__|Obyektning foydalanuvchi uchun matnli ko‘rinishini beradi
__len__|Obyektga len funksiyasini qo‘llashni belgilaydi
__iter__|Obyekt uchun iterator qaytaradi
json.loads|JSON satrini Python obyektiga o‘giradi
json.dumps|Python obyektidan JSON satri yaratadi
json.load|JSON hujjatini ochiq fayldan o‘qiydi
json.dump|Obyektni JSON sifatida ochiq faylga yozadi
SELECT|Jadvaldan mavjud satrlarni tanlaydi
INSERT|Jadvalga yangi satr qo‘shadi
UPDATE|Jadvaldagi mavjud qiymatlarni yangilaydi
DELETE|Tanlangan satrlarni jadval tuzilishini saqlab o‘chiradi
""",
"design": """
RGB|Ekrandagi qizil, yashil va ko‘k nur kanallari
CMYK|Bosma uchun to‘rtta siyoh modeli
HEX|Rangni #3366FF ko‘rinishida yozish usuli
HSL|Tus, to‘yinganlik va yorug‘lik orqali rangni ifodalash
Kerning|Aynan ikkita harf orasidagi masofani sozlash
Tracking|Butun matn bo‘ylab harflar oralig‘ini sozlash
Leading|Matn satrlarining asos chiziqlari orasidagi masofa
Baseline|Harflarning aksariyati joylashadigan tayanch chiziq
SVG|Brauzerda sifatni yo‘qotmay kengayadigan vektor tasvir formati
JPEG|Fotosuratlarda odatda yo‘qotishli siqishni qo‘llaydigan format
PNG|Shaffof fonli rastr ikonka uchun yo‘qotishsiz format
PSD|Photoshop qatlamlarini saqlovchi asosiy ishchi format
Kontrast|To‘q fonda oq sarlavha bilan e’tiborni tortish
Yaqinlik|Bog‘liq obyektlarni bir-biriga yaqin qo‘yib guruhlash
Takrorlanish|Bir xil grafik motivni bir nechta sahifada ishlatish
Tekislash|Turli elementlarning chap chetini bir chiziqqa keltirish
Maska|Piksellarni o‘chirmay qatlamning bir qismini yashiradi
Opacity|Qatlamning umumiy shaffoflik darajasini boshqaradi
Blend mode|Yuqori qatlam ranglari pastki qatlam bilan qanday aralashishini belgilaydi
Smart Object|Photoshopda asl tarkibni saqlab masshtablash imkonini beradi
Pen|Tayanch nuqtalar va tutqichlar bilan Bezier chizig‘ini quradi
Eyedropper|Mavjud tasvirdan rang namunasini oladi
Crop|Tasvirning tashqi chetlarini kesib kadrni o‘zgartiradi
Type|Tahrirlanadigan matn kiritadi
Auto Layout|Figma ichida kontentga mos oraliq va joylashuvni boshqaradi
Component|Bir necha joyda qayta ishlatiladigan asosiy interfeys elementi
Instance|Asosiy komponent bilan bog‘langan nusxa
Variant|Komponent to‘plamidagi muayyan holat yoki o‘lcham
Wireframe|Ekranning bezaksiz dastlabki tuzilmasi
Prototip|Tugmalar orqali o‘tishlarni sinashga mo‘ljallangan interaktiv model
Persona|Tadqiqot asosidagi maqsadli foydalanuvchi portreti
User flow|Maqsadga erishish uchun foydalanuvchi bosadigan qadamlar ketma-ketligi
Bleed|Kesish chizig‘idan tashqaridagi bosma zaxira
Safe area|Muhim yozuvlarni joylash uchun chetdan ichkaridagi xavfsiz hudud
PPI|Rastrning bir dyuymga to‘g‘ri keladigan piksel miqdori
DPI|Printer bir dyuymga bosadigan nuqtalar miqdori
Brif|Buyurtmachining maqsadi, auditoriyasi va loyiha talablari
Moodboard|Kayfiyat va uslub uchun yig‘ilgan vizual namunalar
Brandbook|Brend belgisi, ranglari va shriftlaridan foydalanish qoidalari
Portfolio|Dizaynerning tanlangan ishlari va loyiha natijalari
""",
"literacy": """
Protsessor|Dastur buyruqlarini bajaruvchi asosiy hisoblash qurilmasi
RAM|Elektr o‘chganda tarkibi yo‘qoladigan tezkor xotira
SSD|Fayllarni doimiy saqlaydigan yarimo‘tkazgichli disk
GPU|Grafikani parallel hisoblashga ixtisoslashgan qurilma
Ctrl+C|Tanlangan matndan nusxa oladi
Ctrl+V|Buferdagi ma’lumotni joylashtiradi
Ctrl+Z|Oxirgi tahrirni bekor qiladi
Ctrl+X|Tanlangan matnni kesib buferga oladi
Alt+Tab|Windowsda ochiq ilovalar orasida almashadi
Win+E|Windows fayl boshqaruvchisini ochadi
Win+L|Windows ish seansini qulflaydi
F2|Explorerda tanlangan fayl nomini o‘zgartiradi
DOCX|Word hujjatining odatiy kengaytmasi
XLSX|Excel ish kitobining odatiy kengaytmasi
PPTX|PowerPoint taqdimotining odatiy kengaytmasi
ZIP|Bir nechta faylni arxivda jamlovchi kengaytma
SUM|Excelda sonlar yig‘indisini hisoblaydi
AVERAGE|Excelda o‘rta arifmetik qiymatni beradi
COUNT|Excelda sonli kataklarni sanaydi
IF|Excelda shartga qarab ikki qiymatdan birini tanlaydi
$A$1|Excelda ustun ham satr ham o‘zgarmaydigan manzil
A$1|Excelda faqat satr raqami mahkamlangan manzil
$A1|Excelda faqat ustun mahkamlangan manzil
A1|Excelda ustun ham satr ham nisbiy bo‘lgan manzil
Header|Wordda har bir sahifaning yuqorisida takrorlanadigan maydon
Footer|Wordda har bir sahifaning pastida takrorlanadigan maydon
Page Break|Keyingi matnni yangi sahifadan boshlaydi
Table of Contents|Sarlavhalardan avtomatik mundarija tuzadi
Transition|PowerPointda slaydlar orasidagi o‘tish effekti
Animation|PowerPointda bitta obyektga berilgan harakat
Slide Master|Taqdimotdagi umumiy maketlarni boshqaruvchi asosiy ko‘rinish
Speaker Notes|Taqdimotchi uchun slaydga yozilgan eslatmalar
BCC|Boshqa qabul qiluvchilardan yashirilgan nusxa manzili
CC|Barchaga ko‘rinadigan nusxa manzili
Subject|Elektron maktubning qisqa mavzusi
Attachment|Elektron maktubga biriktirilgan fayl
Brauzer|Veb-sahifalarni ochib ko‘rsatuvchi dastur
Qidiruv tizimi|Kalit so‘zlar bo‘yicha internet manbalarini topuvchi xizmat
Bulutli saqlash|Fayllarni internet orqali masofadagi xotirada saqlash xizmati
Zaxira nusxasi|Yo‘qotilgan ma’lumotni tiklash uchun oldindan yaratilgan nusxa
"""}

def questions(course):
    pairs=[s.split("|") for s in BANK[course].strip().splitlines()]
    return [dict(q=prompt+" — qaysi biri?",o=[x[0] for x in pairs[i//4*4:i//4*4+4]],answer=i%4) for i,(_,prompt) in enumerate(pairs)]

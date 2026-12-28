"""Short, medium-level homework. Original tasks and projects stay in practice.json."""
HTML = """Kitob klubi uchun h1 sarlavha yozing.|Ikki paragrafda uchrashuv vaqti va joyini ko‘rsating.
Kutubxona sahifasini DOCTYPE, html, head va body bilan tuzing.|Brauzer yorlig‘i va sahifa sarlavhasiga turli nom bering.
Berilgan kodda head va body tartibini tuzating.|Sarlavha bilan matn faqat body ichida ko‘rinsin.
Toshkent muzeylari sahifasiga title va qisqa description qo‘shing.|UTF-8 va mobil viewport sozlamalarini kiriting.
Ikkita paragrafdagi takrorlangan id qiymatlarini ajrating.|strong tegini to‘g‘ri yoping va br yozilishini tuzating.
O‘quv qo‘llanmasi uchun bitta h1 va ikkita h2 yozing.|Ikkinchi bo‘limga ikkita h3 kichik mavzu qo‘shing.
Bir kitob haqida sarlavha va uchta qisqa paragraf yozing.|Har paragrafda alohida fikr bildiring.
Manzilni br bilan ikki qatorga ajrating.|Ish vaqtini hr dan so‘ng alohida yozing.
Kurs haqidagi e’londa muddatni strong bilan ajrating.|Muhim iboraga em bilan urg‘u bering.
Fan yarmarkasi kartasida suv formulasini sub bilan yozing.|Stend maydonini m² ko‘rinishida sup bilan ifodalang.
Sahifada yangilik va aloqa bo‘limlarini yarating.|Har birining oldiga vazifasini tushuntiruvchi HTML izohi yozing.
Kitoblar bo‘limiga olib boruvchi ichki havola yarating.|Kutubxona uchun mailto havolasini ham qo‘shing.
Bosh sahifadan pages/sayohat.html ga o‘ting.|Ichki sahifaga nisbiy yo‘l bilan qaytish havolasini qo‘ying.
Eksponatning o‘zingizga tegishli rasmini sahifaga joylang.|Rasmga mazmunli alt va aniq kenglik bering.
Nonushta tayyorlashning to‘rt qadamini ol bilan yozing.|Ro‘yxat raqamlarini 3 dan boshlang.
Sayohat uchun to‘rtta anjomni ul bilan yozing.|Bitta anjom ichida ikkita kichik band yarating.
Uchta kompyuter atamasini dl ro‘yxatiga kiriting.|Har bir atamani dt, izohini dd bilan belgilang.
Kitob va muallif uchun ikki ustunli jadval tuzing.|Birinchi qatorni th qilib, uchta kitobni td bilan kiriting.
Ikki kunlik seminar jadvali sarlavhasini colspan bilan birlashtiring.|Bir xil vaqt katagini rowspan bilan ikki qatorga yoying.
Qisqa ovozli e’lonni audio va controls bilan joylang.|Pauza va qayta ijroni tekshiring.
O‘zingiz yozgan qisqa videoni video, controls va playsinline bilan joylang.|Kengligini sahifaga moslang va ijroni tekshiring.
Mahalliy info.html sahifasini iframe ichida oching.|Unga tushunarli title va mos balandlik bering.
Kitob qidirish formasi uchun label va input yarating.|for va id ni bog‘lang, yorliq bosilganda maydon faollashsin.
Ism, email va sana uchun uchta turli input yarating.|Har biriga label va name bering.
Bir guruhda ikkita radio orqali dars vaqtini tanlating.|Ikkita qiziqishni checkbox orqali mustaqil belgilashga ruxsat bering.
Uch kursdan birini tanlash uchun select yarating.|Fikr yozish uchun to‘rt qatorli textarea qo‘shing.
Ism maydoniga ega forma yarating.|Yuborish va tozalash tugmalariga mos type bering.
Ismga required va minlength qo‘ying, email turini belgilang.|Bo‘sh ism va noto‘g‘ri email bilan yuborishni tekshiring.
Ikki div va ikki span ga matn yozing.|Qaysi element yangi qatordan boshlanishini HTML izohida qayd eting.
Ikki mahsulot uchun alohida div yarating.|Har birida narxni span bilan ajrating.
Mahalla saytini header, nav, main va footer bilan tuzing.|Nav ichidan main dagi ikkita bo‘limga havola bering.
Kutubxona yangiligini section va article ichida yozing.|Rasm va izohini figure va figcaption bilan bog‘lang.
Ism maydoni va yuborish tugmasi bo‘lgan ariza yarating.|Label orqali maydonni tanlang, Tab bilan tugmaga o‘tishni tekshiring.
Kitob sahifasiga aniq title, description va bitta h1 yozing.|HTML validatorida tekshirib, chiqqan xatolarni tuzating.
To‘garak uchun sarlavha, jadval va arizani bitta sahifaga joylang.|Nav orqali jadval va arizaga o‘tishni tekshiring.""".splitlines()

SPECIFIC = {f"WEB-HTML-{i:03d}": line.split("|") for i,line in enumerate(HTML,1)}
SPECIFIC.update({
    "WEB-CSS-001":["Bir paragrafli HTML sahifa yarating.", "CSS bilan matn rangini navy va o‘lchamini 22px qiling."],
    "WEB-CSS-025":["Bir rasmni ikki 100×100 px blokka joylang.", "Birinchisiga cover, ikkinchisiga contain berib, farqini tekshiring."],
    "WEB-CSS-035":["220px kenglikdagi Flexbox ichida to‘rtta 100px karta yarating.", "flex-wrap orqali ikki qatorga ajrating va qatorlar orasini teng taqsimlang."],
    "WEB-BS-002":["Bootstrap’ni CDN orqali ulang.", "btn-success bilan yashil tugma yarating va sahifada tekshiring."],
    "WEB-BS-025":["Bootstrap navbar va ikki kurs kartasini yarating.", "Telefon ekranida kartalar ustma-ust joylashsin."],
    "WEB-JS-005":["Kitob sonini let bilan 5 deb belgilang, unga 3 qo‘shing.", "Javon raqamini const bilan saqlang va ikkala qiymatni chiqaring."],
    "WEB-JS-011":["23 ta mahsulotni 5 tadan qutiga joylash uchun to‘liq qutilar sonini hisoblang.", "Qolgan mahsulotlar sonini % orqali konsolga chiqaring."],
    "WEB-JS-031":["Global rate qiymatini 100, funksiya ichidagi rate ni 200 qiling.", "Funksiya ichida va tashqarisida qiymatlarni chiqaring."],
    "WEB-JS-032":["var bilan e’lon qilingan qiymatni e’londan oldin va keyin chiqaring.", "Natijalar farqini bir qator izohda yozing."],
    "WEB-JS-034":["Har chaqirilganda raqamni bittaga oshiruvchi makeTicket funksiyasini yozing.", "Undan ikki mustaqil hisoblagich yarating va ikkalasini sinang."],
    "WEB-JS-040":["Ali va Vali navbatiga push bilan Zebo, unshift bilan Lola qo‘shing.", "shift bilan birinchi odamni chiqarib, qolgan navbatni ko‘rsating."],
    "WEB-JS-041":["HTML, CSS, JS massividan slice bilan dastlabki ikki elementni oling.", "Asl massivdagi JS ni splice bilan JavaScript ga almashtiring."],
    "WEB-JS-059":["Ikki tugmali panelga bitta click tinglovchisi ulang.", "Bosilgan tugma nomini panel ostida ko‘rsating."],
    "WEB-JS-060":["Formani yuborganda sahifa yangilanishini to‘xtating.", "Ism uch belgidan qisqa bo‘lsa xabar chiqaring."],
    "WEB-JS-061":["10 soniyadan orqaga sanaydigan taymer yarating.", "Nolga yetganda intervalni to‘xtating."],
    "WEB-JS-075":["Ro‘yxatga yangi vazifa qo‘shadigan maydon va tugma yarating.", "Band bosilganda uni bajarilgan deb belgilang."],
    "WEB-BACKEND-060":["Kursga yozilganlikni tekshiruvchi bitta endpoint yarating.", "Sinovda ruxsatli va ruxsatsiz holat uchun javobni solishtiring."],
    "GD-BRAND-006":["Bitta brend uchun uchta kalit so‘z tanlang.", "Shu so‘zlarga mos uchta sodda belgi chizing va eng aniq variantni ajrating."],
    "GD-FIGMA-019":["Figma’da fon va matn ranglari uchun ikkita o‘zgaruvchi yarating.", "Ikkalasini kartaga ulang va rang o‘zgarganda natijani tekshiring."],
    "GD-FIGMA-023":["Ikki rang va bitta sarlavha uslubi yarating.", "Ularni bitta kurs kartasiga qo‘llang."],
    "GD-FIGMA-024":["Bitta tugmaning rangi, o‘lchami va ichki masofasini belgilang.", "Uchta qiymatni maket yoniga izoh qilib yozing."],
    "WEB-BACKEND-007":["Kitoblar ro‘yxati uchun GET va POST so‘rovlarini yozing.", "POST uchun bitta kitobni JSON formatida kiriting."],
    "WEB-JS-045":["find bilan 10 dan katta birinchi qoldiqni toping.", "some orqali nolga teng qoldiq borligini tekshiring."],
    "CL-NET-002":["Brauzerda example.com, so‘ng example.org ni oching.", "Orqaga va oldinga tugmalarini ishlating, ikkinchi sahifani yangilang."],
    "CL-EXCEL-015":["C2 katagida miqdorni narxga ko‘paytiruvchi formula yozing.", "Formulani C5 gacha torting va oxirgi qatorni tekshiring."],
    "GD-BASIC-001":["Kutubxonada 20-may soat 15:00 da bo‘ladigan kitob almashuviga e’lon yarating.", "Sarlavhani yirikroq yozing va kitob belgisi qo‘shing."],
    "GD-BASIC-002":["Qabul, auditoriya va chiqish uchun uchta belgi chizing.", "Har biriga nom va yo‘nalish strelkasini qo‘shing."],
    "KALI-LINUX-040":["O‘zingizga tegishli o‘quv VM uchun uchta asosiy sozlamani jadvalga yozing.", "Har biri uchun bittadan himoya chorasini ko‘rsating."],
})

def brief(topic, task):
    """Select lesson-specific actions, not an extra report or a second mini-project."""
    family=topic.rsplit("-",1)[0]
    req=task["requirements"]
    steps=task.get("steps",[])
    send="Ish fayli yoki natija skrinshotini yuboring."
    actions=req[:2]
    if family=="WEB-HTML":
        send="HTML faylini yuboring. Qo‘shimcha fayllar bo‘lsa, bitta ZIP qiling."
    elif family in ("WEB-CSS","WEB-BS"):
        if len(req[0])<65 and len(req)>2 and len(req[2])<70: actions=req[:3]
        send="Sahifani brauzerda tekshiring va HTML/CSS fayllarini ZIP qilib yuboring."
    elif family=="WEB-JS":
        if len(req[0])<50 and len(req)>2: actions=req[:3]
        send="Ishlaydigan kodni TXT yoki ZIP faylda yuboring."
    elif family.startswith("GD-"):
        actions=req[:2] if family=="GD-FIGMA" else steps[:2]
        send="Ishingizni PNG, JPG yoki PDF shaklida yuboring."
    elif family.startswith("CL-"):
        actions=[s for s in steps if s not in ("Brauzer yoki Windows sozlamalarini oching.","PowerPoint dasturini oching.","Bo‘sh hujjat oching","Word dasturini oching.")][:3]
        if len(actions)<2: actions=req[:2]
    elif family in ("BLENDER-3D","CYBER-SEC","KALI-LINUX"):
        actions=[req[0], "Natijadagi bitta muhim detalni belgilang va bir jumlada izohlang."]
        send="Skrinshot yoki bir betlik PDF yuboring. Shaxsiy ma’lumotlar ko‘rinmasin."
    elif family in ("WEB-REACT","WEB-BACKEND","WEB-PORT"):
        send="Kod yoki ish natijasini yuboring. Parol va tokenlarni olib tashlang."
    actions=SPECIFIC.get(topic,actions)
    title=task["title"].removeprefix("Amaliyot: ")
    result=dict(title=title,assignment_id=task["assignment_id"],lesson_id=task["lesson_id"],
                requirements=actions,submission_instructions=send,max_score=100,difficulty="medium",
                short=True,estimated_minutes=20)
    if family.startswith("GD-"):
        purpose=task.get("design_brief",{}).get("purpose","")
        if purpose and len(purpose)<85: result["context"]=purpose
    if family.startswith("CL-") and task.get("sample_data"):
        result["sample_data"]=task["sample_data"]
    if family in ("WEB-CSS","WEB-JS","WEB-BS","WEB-REACT","WEB-BACKEND") or topic in ("WEB-HTML-003","WEB-HTML-005"):
        starter=task.get("starter_code")
        if isinstance(starter,dict):
            result["starter_code"]={k:v for k,v in starter.items() if isinstance(v,str) and v.strip()}
    return result

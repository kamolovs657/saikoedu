import {reels} from './src/courseReels.js'
import {STUDENT_COURSES as courses} from './src/catalog.js'
import {writeFile,mkdir} from 'node:fs/promises'
const lessons={
web:[
['Birinchi sahifam','HTML sahifa tuzilishini belgilaydi. Katta sarlavha uchun h1 tegi ishlatiladi.','<___>Mening portfoliom</h1>','h1','Sarlavhani qaysi teg yopadi?','</h1>','<h1>'],
['Tugmaga rang beramiz','CSS ranglarni boshqaradi. Inglizchada ko‘k rang blue deyiladi.','button { background: ___; }','blue','Tugma fonini qaysi xossa o‘zgartirdi?','background','font-size'],
['Yoqtirish tugmasi','JavaScript sonlarni hisoblaydi. Har bosganda hisoblagichga bir qo‘shing.','let likes = 0; likes = likes + ___;','1','Ikki marta bossangiz nechta bo‘ladi?','2','1']],
python:[
['Salom, dunyo','print qavs ichidagi qiymatni chiqaradi.','___("Salom!")','print','Ekranda nima chiqadi?','Salom!','print'],
['Hamyon','Narxni puldan ayiring.','pul = 10\nprint(pul ___ 3)','-','Qancha qoldi?','7','13'],
['Yulduzlar','Matnni * bilan takrorlang. To‘rtta yulduz chiqaring.','print("★" * ___)','4','Natija qaysi?','★★★★','★4']],
design:[
['Tungi afisha','Qora fon ustida oq matn aniq ko‘rinadi. Oq rang kodi FFFFFF.','Matn rangi  #___','FFFFFF','Qaysi juftlik aniqroq?','Oq va qora','Qora va to‘q kulrang'],
['Sarlavha','Asosiy yozuvni oddiy matndan ikki baravar katta qiling.','Matn 16 px → sarlavha ___ px','32','Avval qaysi yozuv ko‘zga tashlanadi?','Sarlavha','Izoh'],
['Kvadrat post','Kvadratning eni va bo‘yi teng.','1080 × ___ px','1080','Tomonlar nisbati qanday?','1:1','9:16']],
literacy:[
['Fayl nomi','Rasm kengaytmasi png. Suratni topish oson bo‘lishi uchun nomlang.','bahor.___','png','Bu qanday fayl?','Rasm','Audio'],
['Nusxa olish','Windows’da Ctrl+C nusxa oladi, Ctrl+V joylaydi.','Nusxani joylang → Ctrl + ___','V','Asl matn joyida qoladimi?','Ha','Yo‘q'],
['Birinchi jadval','Excel formulasi tenglik belgisi bilan boshlanadi.','___A1+B1','=','A1=3 va B1=2 bo‘lsa natija qancha?','5','32']],
backend:[
['Katalog','GET serverdan ma’lumot oladi. Kurslarni so‘rang.','___ /courses','GET','Bu so‘rov nima qiladi?','Ro‘yxatni oladi','Kursni o‘chiradi'],
['Javob','JSON matn qiymatini qo‘shtirnoqqa oladi. Kurs nomini Web deb yozing.','{"name":"___"}','Web','Kalit qaysi?','name','Web'],
['Manzil topilmadi','Topilmagan sahifa kodi 404, muvaffaqiyatli o‘qish kodi 200.','GET /yoq → ___','404','Mavjud katalog ochilsa qaysi kod keladi?','200','404']],
blender:[
['Kubni suring','Blender’da G ko‘chiradi. X o‘qi bo‘ylab suring.','___ → X → 2 → Enter','G','Kub necha birlik yurdi?','2','1'],
['Aylantiring','R aylantiradi. Chorak aylana 90 daraja.','R → Z → ___ → Enter','90','Yarim aylana necha daraja?','180','90'],
['Kattalashtiring','S masshtabni o‘zgartiradi. O‘lchamni ikki baravar oshiring.','S → ___ → Enter','2','Bir metrli qirra qancha bo‘ldi?','2 m','4 m']],
cyber:[
['Manzilni tekshiring','Haqiqiy manzil edu.example bo‘lsa, domenni aynan shunday to‘ldiring.','https://___/login','edu.example','Qaysi manzil boshqa domen?','edu.example.net','edu.example'],
['Ikkinchi himoya','Ikki bosqichli himoya qisqacha 2FA deyiladi.','Parol + ilovadagi kod → ___','2FA','Kodni boshqa odamga aytasizmi?','Yo‘q','Ha'],
['Faylni asrang','3-2-1 qoidasida kamida bitta nusxa boshqa joyda turadi.','3 nusxa · 2 turdagi vosita · ___ nusxa boshqa joyda','1','Nusxa ishlashini qanday bilasiz?','Tiklab ko‘raman','Nomini ko‘raman']],
kali:[
['Mashq papkasi','Terminalda pwd joriy manzilni ko‘rsatadi.','Manzilni ko‘ring → ___','pwd','Natija qanday ko‘rinadi?','/home/student','12:30'],
['Fayllar','ls papka tarkibini chiqaradi.','___ Documents','ls','Fayllar o‘zgaradimi?','Yo‘q','Ha'],
['Faylni o‘qish','cat oddiy matnni ko‘rsatadi.','___ izoh.txt','cat','Qaysi fayl o‘qiladi?','izoh.txt','cat.txt']],
smm:[
['Auditoriya','Birinchi saytini yasamoqchi bo‘lganlarga mos so‘zni qo‘ying.','Web kursi yangi ___ uchun','boshlovchilar','Kimga murojaat qildik?','Yangi o‘rganuvchiga','Tajribali ustozga'],
['Video kirishi','Tomoshabinga aniq va’da bering. Yarim daqiqa necha soniya?','___ soniyada birinchi tugmangizni yarating','30','Videoda nimani ko‘rsatish kerak?','Tugma yaratishni','Ofis manzilini'],
['Natija','Izoh ulushi izohlar sonini ko‘rishlarga bo‘lib, 100 ga ko‘paytiriladi.','100 ko‘rish, 8 izoh → ___%','8','200 ko‘rish va 8 izoh bo‘lsa-chi?','4%','16%']],
linux:[
['Yangi papka','mkdir yangi papka yaratadi.','___ portfolio','mkdir','Nima yaratildi?','Papka','Rasm'],
['Ichkariga o‘ting','cd bilan papkaga kiring.','___ portfolio','cd','Joriy joyni nima ko‘rsatadi?','pwd','mkdir'],
['Salom yozing','echo berilgan matnni chiqaradi.','___ "Salom Linux"','echo','Natija qaysi?','Salom Linux','Linux Salom']],
docker:[
['Birinchi obraz','Dockerfile boshida FROM asosiy obrazni tanlaydi.','___ alpine','FROM','Asos qaysi?','alpine','FROM'],
['Obraz yarating','build joriy papkadan obraz quradi.','docker ___ -t salom .','build','Obraz nomi nima?','salom','build'],
['Konteyner','run obrazdan konteyner ishga tushiradi.','docker ___ salom echo Hi','run','Konsolda nima chiqadi?','Hi','run']],
devops:[
['Versiya','git status o‘zgargan fayllarni ko‘rsatadi.','git ___','status','Bu buyruq faylni o‘zgartiradimi?','Yo‘q','Ha'],
['Sinov','npm test loyiha testlarini ishga tushiradi.','npm ___','test','Test yiqilganda nima qilamiz?','Xatoni tuzatamiz','Darhol chiqaramiz'],
['Kuzatuv','Bir daqiqada 60 soniya bor. Har daqiqada saytni tekshiring.','Tekshiruv oralig‘i ___ soniya','60','5 daqiqada nechta interval bor?','5','60']],
flutter:[
['Birinchi yozuv','Text vidjeti yozuvni ko‘rsatadi.','___("Salom")','Text','Nima ko‘rinadi?','Salom','Rasm'],
['Markaz','Center ichidagi vidjetni markazga qo‘yadi.','___(child: Text("Men"))','Center','Matn qayerda turadi?','Markazda','Chapda'],
['Ustun','Column elementlarni ustma-ust, Row yonma-yon qo‘yadi.','___(children: [Text("A"), Text("B")])','Column','Yonma-yon qilish uchun nima kerak?','Row','Column']],
ai:[
['Aniq so‘rov','Javob hajmini belgilang. Uchta g‘oya so‘rang.','Maktab uchun ___ ta loyiha g‘oyasini yoz.','3','Nimani chegaraladik?','G‘oyalar sonini','Tilni'],
['Auditoriya','Yoshga mos misol so‘rang.','10 ___ bolaga algoritmni misol bilan tushuntir.','yoshli','Kim uchun javob olamiz?','Bola uchun','Professor uchun'],
['Javobni tekshiring','AI javobidagi hisobni mustaqil tekshiring.','AI 6 × 4 = 22 dedi. To‘g‘ri javob ___','24','Xato qancha?','2','4']],
english:[
['Welcome','Open so‘zi ochish degani.','___ the file.','Open','File so‘zi nimani bildiradi?','Fayl','Oyna'],
['Save','Save changes — o‘zgarishlarni saqlash.','___ changes.','Save','Qaysi amal bajariladi?','Saqlash','O‘chirish'],
['Try again','Again yana degani. Qayta urinib ko‘ring.','Try ___.','again','Try again nimani so‘raydi?','Qayta urinishni','Yopishni']],
freelance:[
['Buyurtma','Mijoz 2 ta banner va 1 ta logo so‘radi. Ish hajmini hisoblang.','Jami ___ ta dizayn','3','Avval nimani kelishamiz?','Ish hajmini','Monitor rangini'],
['Narx','Har bir banner 50 ming so‘m.','2 ta banner = ___ ming so‘m','100','Yana bitta qo‘shilsa jami qancha?','150 ming','120 ming'],
['Muddat','Dushanbadan keyin ikki kun sanang.','Topshirish kuni ___','chorshanba','Nimani yozma tasdiqlaymiz?','Narx va muddatni','Faqat salomni']]
}
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const root='https://saikoedu.vercel.app'
await mkdir('dist/kurs',{recursive:true})
for(const {id,title,sections} of courses){
 const desc=reels[id].slice(2,5).join(' ')
 const days=lessons[id]
 if(days?.length!==3)throw Error(id)
 const url=root+'/kurs/'+id
 await writeFile('dist/kurs/'+id+'.html',`<!doctype html><html lang="uz"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)} kursi · SAIKO EDU</title><meta name="description" content="${esc(desc)}"><link rel="canonical" href="${url}"><link rel="stylesheet" href="/trials.css"><body>
 <header><a href="/">◈ SAIKO EDU</a><a href="/#courses">Barcha kurslar ↗</a></header>
 <main><aside><small>ONLAYN KURS · O‘ZBEK TILIDA</small><h1>${esc(title)}</h1><p>${esc(desc)}</p><p class="rate" data-course="${id}"></p><details><summary>Kurs dasturi · ${sections.length} bo‘lim</summary><ol>${sections.map(s=>'<li>'+esc(s.title)+'</li>').join('')}</ol></details>
 <a class="cta" href="https://t.me/kamolovsaiko?text=${encodeURIComponent('Assalomu alaykum! '+title+' kursiga yozilmoqchiman.')}">Kursga yozilish ↗</a></aside>
 <section id="sinov"><small>BEPUL · 3 KUN</small><h2>Sinov darslari</h2><p>Har kuni bitta mashq va bitta savol. Istasangiz, uchalasini hozir bajaring.</p><nav>${days.map((d,i)=>`<button aria-pressed="${i===0}">${i+1}-kun</button>`).join('')}</nav>
 ${days.map(([name,ex,task,ans,q,a,b],i)=>`<article ${i?'hidden':''}><h3>${esc(name)}</h3><p>${esc(ex)}</p><pre>${esc(task)}</pre><form><label>Bo‘sh joyni to‘ldiring<input required autocomplete="off" maxlength="60" data-answer="${esc(ans)}"></label><button>Tekshirish</button></form><div hidden><h4>${esc(q)}</h4>${((i+id.length)%2?[a,b]:[b,a]).map(x=>`<button data-ok="${x===a}">${esc(x)}</button>`).join('')}</div><p role="status"></p><div class="demo"></div><button hidden class="next">${i===2?'Natijam':'Keyingi dars →'}</button></article>`).join('')}
 <footer>Ushbu brauzerda bajarildi · <b>0/3</b></footer></section></main><div class="more"><h3>Boshqa sinov darslari</h3>${courses.filter(c=>c.id!==id).map(c=>'<a href="/kurs/'+c.id+'">'+esc(c.title)+'</a>').join('')}<a href="https://www.instagram.com/saidbek.ai/">@saidbek.ai ↗</a></div>
 <script src="/trials.js"></script></body></html>`)
}
await writeFile('dist/sitemap.xml','<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+['/',...courses.map(c=>'/kurs/'+c.id)].map(p=>'<url><loc>'+root+p+'</loc></url>').join('\n')+'</urlset>')

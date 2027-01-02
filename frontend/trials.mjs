import {reels} from './src/courseReels.js'
import {STUDENT_COURSES as courses} from './src/catalog.js'
import {writeFile,mkdir,copyFile} from 'node:fs/promises'
await mkdir('dist/awards',{recursive:true})
for(const file of ['awardArt.js','awardIcons.js','signatures.js']){
 await copyFile('src/'+file,'dist/awards/'+file)
}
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
 <section id="sinov"><small>BEPUL · 3 KUN</small><h2>Sinov darslari</h2><p>Har kuni bitta mashq va bitta savol. Uchala testdan o‘ting va bepul demo sertifikat oling.</p><nav>${days.map((d,i)=>`<button aria-pressed="${i===0}">${i+1}-kun</button>`).join('')}</nav>
 ${days.map(([name,ex,task,ans,q,a,b],i)=>`<article ${i?'hidden':''}><h3>${esc(name)}</h3><p>${esc(ex)}</p><pre>${esc(task)}</pre><form><label>Bo‘sh joyni to‘ldiring<input required autocomplete="off" maxlength="60" data-answer="${esc(ans)}"></label><button>Tekshirish</button></form><div hidden><h4>${esc(q)}</h4>${((i+id.length)%2?[a,b]:[b,a]).map(x=>`<button data-ok="${x===a}">${esc(x)}</button>`).join('')}</div><p role="status"></p><div class="demo"></div><button hidden class="next">${i===2?'Natijam':'Keyingi dars →'}</button></article>`).join('')}
 <div id="trial-award" hidden>
 <small>✓ &nbsp; 3 / 3 TEST</small>
 <h3 tabindex="-1">Tabriklaymiz, siz sinovdan o‘tdingiz!</h3>
 <p class="notice"></p>
 <form hidden><label>Ismingiz va familiyangizni kiriting<input name="recipient" required minlength="3" maxlength="65" autocomplete="name" placeholder="Masalan, Aziz Karimov"></label>
 <button>Bepul demo sertifikatni olish</button></form>
 <canvas hidden width="1600" height="1100" aria-label="Demo sertifikat"></canvas>
 <a hidden class="download" download>PNG yuklash</a>
 <a hidden class="open-image" target="_blank" rel="noopener">Rasmni ochish</a>
 <button hidden type="button" class="print">Chop etish / PDF</button>
 <p role="status"></p></div>
 <footer>Ushbu brauzerda bajarildi · <b>0/3</b></footer></section></main><div class="more"><h3>Boshqa sinov darslari</h3>${courses.filter(c=>c.id!==id).map(c=>'<a href="/kurs/'+c.id+'">'+esc(c.title)+'</a>').join('')}<a href="https://www.instagram.com/saidbek.ai/">@saidbek.ai ↗</a></div>
 <script src="/trials.js"></script></body></html>`)
}
await writeFile('dist/sinov.html',`<!doctype html>
<html lang="uz"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>3 kunlik bepul sinov darslari | SAIKO EDU</title>
<link rel="canonical" href="${root}/sinov"><meta name="description" content="Web dasturlash, Python va boshqa yo‘nalishlarni bepul sinang. Har kuni bitta amaliy mashq va qisqa savol.">
<style>
*{box-sizing:border-box}body{margin:0 auto;padding:0 clamp(16px,4vw,54px) 60px;max-width:1180px;font:16px/1.5 system-ui,sans-serif;background:radial-gradient(ellipse 800px 600px at 75% 0,#153a75,transparent),#07142b;color:#f5f9ff}
header,header a,footer{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}header,footer{padding:24px 0;font-weight:700}header{border-bottom:1px solid #25456f;margin-bottom:44px}a{color:inherit;text-decoration:none}small,b{color:#73e4ed;letter-spacing:.04em;font-weight:700}h1{font-size:clamp(36px,6vw,68px);line-height:1.1;letter-spacing:-.045em;margin:12px 0}
p,ol{color:#bed1eb}p{margin:0 0 30px;max-width:58ch}main{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,288px),1fr));gap:16px}
main a{display:flex;flex-direction:column;border:1px solid #284673;background:linear-gradient(145deg,#132e56,#0b1d39);border-radius:24px;padding:24px}
a:focus-visible{outline:3px solid #73e4ed;outline-offset:4px}main a:hover{border-color:#69dbea}main a:first-child{background:linear-gradient(140deg,#124abc,#0d2b61)}
h2{line-height:1.2;margin:14px 0 0;overflow-wrap:anywhere}ol{padding-left:22px;margin-bottom:24px}li{margin:5px 0}b{margin-top:auto}
</style></head><body>
<header><a href="/"><img src="/saiko.png" width="36" height="36" alt="">SAIKO EDU</a><a href="/#courses">Kurslar va narxlar ↗</a></header>
<small>3 KUN · BEPUL · HISOBSIZ</small><h1>Sinov darslari</h1>
<p>Yo‘nalishni tanlang. Har kuni bitta amaliy mashq bajaring va savolga javob bering. Uchta testdan so‘ng bir yo‘nalish uchun bepul demo sertifikat olishingiz mumkin. Natija va sertifikat shu brauzerda saqlanadi.</p>
<main>${courses.map(({id,title},i)=>`<a href="/kurs/${id}#sinov"><small>${String(i+1).padStart(2,'0')} / 3 TA MASHQ</small><h2>${esc(title)}</h2><ol>${lessons[id].map(d=>'<li>'+esc(d[0])+'</li>').join('')}</ol><b>Sinab ko‘rish →</b></a>`).join('')}</main>
<footer><a href="https://t.me/kamolovsaiko">Ustozga yozish ↗</a><a href="https://www.instagram.com/saidbek.ai/">@saidbek.ai ↗</a></footer></body></html>`)
await writeFile('dist/sitemap.xml','<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+['/','/sinov',...courses.map(c=>'/kurs/'+c.id)].map(p=>'<url><loc>'+root+p+'</loc></url>').join('\n')+'</urlset>')

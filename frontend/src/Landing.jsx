import {useMemo,useState} from "react"
import {FiArrowUpRight,FiArrowRight,FiPlay,FiSearch,FiCheckCircle,FiCode,FiRotateCcw,FiAward,FiTarget,FiShoppingBag,FiTrendingUp,FiFlag,FiUsers,FiBell,FiBriefcase} from "react-icons/fi"
import Showcase,{profileThemes} from './Showcase'
const COURSES=__COURSE_SUMMARY__
import {Garland,Greeting} from "./Festival"
const IG="https://www.instagram.com/saikoedu/"
const contact="https://t.me/kamolovsaiko"
import './certificate.css'
import './discovery.css'
const prices={web:100,design:100,literacy:80,python:110,backend:120,blender:120,cyber:130,kali:130}
const details={
 web:["Veb-dasturlash","Portfolio saytlar, responsive dizayn va interaktiv web ilovalar."],
 python:["Python","Dasturlash, ma’lumotlar, avtomatlashtirish va backend."],
 design:["Grafik dizayn","Rang, kompozitsiya, Photoshop, Illustrator va Figma."],
 backend:["Backend","API, Node.js, Express, PostgreSQL va server xavfsizligi."],
 literacy:["Kompyuter savodxonligi","Word, Excel, PowerPoint, internet va sun’iy intellekt."],
 blender:["Blender 3D","3D modellashtirish, material, animatsiya va render."],
 cyber:["Kiberxavfsizlik","Raqamli himoya, tarmoq xavfsizligi va hodisalarga javob."],
 kali:["Kali Linux","Terminal, Linux boshqaruvi va ruxsatli himoyaviy laboratoriya."]
}
const promos=[
 {id:"advantages",title:"SAIKO EDU afzalliklari",desc:"Nega aynan SAIKO EDU? O‘zbek tilida ta’lim, amaliy mashqlar va ustoz nazorati.",cta:"Afzalliklarni ko‘rish"},
 {id:"platform",title:"Platforma qanday ishlaydi?",desc:"Shaxsiy kabinet, video va yozma darslar, test, kod muharriri va amaliy topshiriqlar.",cta:"O‘quv jarayoni"},
 {id:"courses",title:"Kurslar va narxlar",desc:`${COURSES.length} yo‘nalish, ${COURSES.reduce((n,c)=>n+c.sections,0)} kurs. Kurslar 80 000 so‘mdan — o‘zingizga mosini tanlang.`,cta:"Kursga yozilish"}
]
function Promo({r,active,onOpen}){
 const [failed,F]=useState(false);
 const base="/promos/"+r.id;
 return <article className="v10-reel v11-promo">
   {active?<div className="promo-frame">
    {failed?<div className="promo-fallback"><p>Video ochilmadi. Qayta urinib ko‘ring.</p><button onClick={()=>F(false)}>Qayta urinish</button><a href={base+".mp4"} target="_blank" rel="noopener noreferrer">MP4 ni ochish ↗</a></div>:<video src={base+".mp4"} poster={base+".webp"} controls playsInline autoPlay preload="metadata" aria-label={r.title} onError={()=>F(true)}/>}
    <button className="promo-close" onClick={()=>{F(false);onOpen()}} aria-label={r.title+" videosini yopish"}>Yopish ×</button>
   </div>:<button className="promo-poster" onClick={onOpen} aria-label={r.title+" videosini ochish"}><img src={base+".webp"} alt="" loading="lazy" width="720" height="960"/><span className="promo-play"><FiPlay/></span><span className="promo-duration">0:22</span></button>}
   <div className="reel-info"><h3>{r.title}</h3><p>{r.desc}</p>{r.id==="courses"?<a href={contact} target="_blank" rel="noopener noreferrer">{r.cta} <FiArrowUpRight/></a>:<a href={r.id==="advantages"?"#courses":"#how"}>{r.cta} <FiArrowRight/></a>}</div>
 </article>
}
const scenes=[["Tun","#638aff"],["Shafaq","#ff946c"],["Qutb yog‘dusi","#42edc6"]]

function Landscape(){
 return <svg aria-hidden="true" viewBox="0 0 500 200" preserveAspectRatio="xMidYMid slice">
  <defs>
   <linearGradient id="dusk" x2="0" y2="1">
    <stop stopColor="#0a1037"/><stop offset=".47" stopColor="#483cd5"/>
    <stop offset=".72" stopColor="#fc85ae"/><stop offset=".82" stopColor="#ffcb99"/><stop offset="1" stopColor="#6a55e9"/>
   </linearGradient>
   <linearGradient id="lake" x2="0" y2="1"><stop stopColor="#a582ff"/><stop offset="1" stopColor="#172687"/></linearGradient>
   <path id="pine" d="M0 0l-5 16 3-1-7 13 5-2-9 16 11-3v7h4v-7l11 3-9-16 5 2-7-13 3 1Z"/>
   <path id="spark" d="M0-5L1-1 5 0 1 1 0 5-1 1-5 0-1-1Z"/>
  </defs>
  <path fill="url(#dusk)" d="M0 0H500V200H0Z"/>
  {Array.from({length:47},(_,i)=><circle key={i} cx={i*137%500} cy={i*71%110} r={i%3*.32+.32} fill="white" opacity=".74"/>)}
  {[32,115,277,321,463].map((x,i)=><use key={x} href="#spark" x={x} y={22+i*31%74} fill="white"/>)}
  <g fill="#fff2d4"><circle cx="388" cy="64" r="50" opacity=".07"/><circle cx="388" cy="64" r="37" opacity=".13"/><circle cx="388" cy="64" r="26"/></g>
  <path d="M0 130L55 80 105 120 156 103 230 143 288 115 310 119 364 83 399 111 455 67 500 109V180H0Z" fill="#7355cf"/>
  <path d="M310 119L364 83 350 106 346 101 326 119ZM399 111L455 67 433 99 432 89Z" fill="#f8b9e3"/>
  <path d="M0 92L70 131 99 118 175 154 232 147 292 155 405 111 425 115 500 82V180H0Z" fill="#313895"/>
  <path d="M0 161H500V200H0Z" fill="url(#lake)"/>
  {Array.from({length:21},(_,i)=><rect key={i} x={100+i*83%310} y={163+i*19%36} width={8+i*43%48} height="1" fill="#ffd6e1" opacity=".54"/>)}
  <path d="M0 120L132 155 201 163 65 174 0 190ZM500 112L409 154 293 166 500 178Z" fill="#171d60"/>
  {[0,1].map(side=><g key={side} transform={side?'translate(500) scale(-1 1)':undefined} fill="#090e33">
   <path d="M0 147L85 177 165 200H0Z"/>
   {Array.from({length:12},(_,i)=><use key={i} href="#pine" transform={'translate('+i*10+' '+(161+i*3)+') scale('+((1-i/13)*(1.4+(i*7+side)%5*.26))+') translate(0 -46)'}/>)}
  </g>)}
 </svg>
}

function MiniStudio(){
 const [heading,setHeading]=useState("Salom, dunyo!")
 const [scene,setScene]=useState(0)
 return <div className="mini-studio">
   <div className="lab-bar"><FiCode/> Code Studio <span>Sinov mashqi</span></div>
   <div className="lab-output" data-scene={scene}><Landscape/><b>{heading}</b></div>
   <div className="lab-tools">
    <label htmlFor="lab-text">Sarlavhani o‘zgartirib ko‘ring</label>
    <div className="lab-line">&lt;h1&gt;<input id="lab-text" maxLength={18} value={heading} onFocus={e=>e.target.select()} onChange={e=>setHeading(e.target.value)}/>&lt;/h1&gt;</div>
    <div className="lab-palette">Osmon rangi
     {scenes.map(([name,color],i)=><button key={name} aria-label={name} title={name} aria-pressed={scene===i} style={{'--swatch':color}} onClick={()=>setScene(i)}/>)}
     <button aria-label="Mashqni qayta boshlash" title="Qayta boshlash" onClick={()=>{setHeading("Salom, dunyo!");setScene(0)}}><FiRotateCcw/></button>
    </div>
   </div>
 </div>
}

// Published examples from backend/medal_lab.py. No student records or API calls.
const demoCatalog={
 0: {"name": "Hello Python", "track": "Python", "condition": "Ism va tug‘ilgan yilni olib salomlashuv hamda shu yilgi yoshni chiqaring. Kelajak yilini rad eting.", "level": 0, "reputation": 10, "rarity": "Nihol", "constellation": "Orion"},
 8: {"name": "Flex Artist", "track": "HTML va CSS", "condition": "Flexbox bilan narx kartalarini tekislang. Tor ekranda bitta ustun qoldiring.", "level": 1, "reputation": 20, "rarity": "Uchqun", "constellation": "Vega"},
 16: {"name": "DOM Weaver", "track": "JavaScript", "condition": "Ro‘yxatga vazifa qo‘shish, belgilash va o‘chirishni yozing. Foydalanuvchi matnini oddiy matn sifatida chiqaring.", "level": 2, "reputation": 30, "rarity": "Marvarid", "constellation": "Sirius"},
 24: {"name": "Form Guardian", "track": "React", "condition": "React formasida email va takror parolni tekshiring. Birinchi xatoli maydonga fokus bering.", "level": 3, "reputation": 40, "rarity": "Zumrad", "constellation": "Atlas"},
 32: {"name": "Queue Master", "track": "Backend", "condition": "Fon vazifalari navbatini yarating. Xato bo‘lsa uch martagacha qayta urinib yakuniy holatni saqlang.", "level": 4, "reputation": 50, "rarity": "Samoviy", "constellation": "Nova"},
 40: {"name": "Index Tuner", "track": "SQL", "condition": "Sana va muallif bo‘yicha filter uchun qo‘shma indeks yarating. EXPLAIN QUERY PLAN natijasini izohlang.", "level": 5, "reputation": 60, "rarity": "Abadiy", "constellation": "Titan"}
}
const pins=Object.keys(demoCatalog).map(Number)
const demoCard={
 catalog:demoCatalog,pins,unlocked:pins,total:pins.length,
 reputation:pins.reduce((sum,i)=>sum+demoCatalog[i].reputation,0),
 tier:Math.max(...pins.map(i=>demoCatalog[i].level)),
 specialty:"Frontend · React",goal:"Portfolio saytimni yaratish"
}

function CampusPreview(){
 const [theme,setTheme]=useState(0)
 const [version,restart]=useState(0)
 const [,banner,ring,color]=profileThemes[theme]
 const [answer,choose]=useState("")
 const [frame,wear]=useState(false)
 const done=answer==="h1"
 const points=done?130:110
 const coins=10+(done?20:0)-(frame?30:0)
 const board=[["Profil A",140],["Siz",points],["Profil B",120]].sort((a,b)=>b[1]-a[1])
 function reset(){setTheme(0);restart(v=>v+1);choose("");wear(false)}
 return <section id="campus-demo" className="v10-section" aria-labelledby="demo-title">
  <div className="tour-intro">
   <div><h2 id="demo-title">O‘quvchi kabinetini sinab ko‘ring</h2>
   <p>Profilni bezang, savolga javob bering va reytingda yuqoriga ko‘tariling.</p></div>
   <button onClick={reset}><FiRotateCcw/> Qayta boshlash</button>
  </div>
  <div className="tour-note">Namuna · Ismlar va ballar shartli. Natijalar hisobga yozilmaydi.</div>
  <div className="tour-grid">
   <div id="demo-profile" className="tour-profile">
    <Showcase key={version} who="guest" name="Sizning profilingiz"
     preview={{...demoCard,coins,banner,ring:frame?2:ring,color:frame?"#ffd469":color,title:"Medalni bosib, olish shartini ko‘ring."}}/>
    <div className="tour-themes" role="group" aria-label="Profil dizayni">
     {profileThemes.map(([label,,,tone],i)=><button key={label} aria-pressed={theme===i} style={{'--dot':tone}} onClick={()=>setTheme(i)}>{label}</button>)}
    </div>
   </div>
   <div className="tour-stack">
    <div>
     <h3><FiTarget/> Missiyalar</h3>
     <div className="tour-line">Kunlik savol <b>+20 Coin · +20 XP</b></div>
     <progress max="1" value={Number(done)} aria-label="Kunlik savol natijasi"/>
     <p>HTML’da asosiy sarlavha uchun qaysi teg ishlatiladi?</p>
     <div className="tour-quiz">{["p","h1","img"].map(tag=><button key={tag} disabled={done} aria-pressed={answer===tag} onClick={()=>choose(tag)}>{'<' +tag+ '>'}</button>)}</div>
     <div role="status">{done?"To‘g‘ri! Siz 2-o‘ringa ko‘tarildingiz.":answer?(answer==="p"?"Bu paragraf.":"Bu rasm tegi.")+" Yana urinib ko‘ring.":"Javoblardan birini tanlang."}</div>
    </div>
    <div>
     <div className="tour-line"><h3><FiShoppingBag/> Do‘kon</h3><strong className="tour-coins">{coins} Coin</strong></div>
     <p>Missiyalarda yig‘gan Coin bilan profilingizni bezang.</p>
     <button className="tour-buy" disabled={!done||frame} onClick={()=>wear(true)}>{frame?"Oltin ramka qo‘yildi ✓":"Oltin ramka · 30 Coin"}</button>
     {frame&&<a className="tour-return" href="#demo-profile">Profilga qaytish ↑</a>}
    </div>
   </div>
   <div className="tour-rank">
    <h3><FiTrendingUp/> Reyting</h3>
    <div className="tour-podium">{board.map(([name,score],i)=><div key={name} data-me={name==="Siz"}><b>{name}</b><span>{score} XP</span><strong>{i+1}</strong></div>)}</div>
    <p>Sinovdagi o‘rningiz savolga bergan javobingizga qarab o‘zgaradi.</p>
    <h3><FiFlag/> Haftalik bellashuv</h3>
    <p>Ustoz qabul qilgan amaliy ishlar uchun Coin yig‘ib, haftalik kubokda qatnashing.</p>
   </div>
  </div>
  <div className="tour-extra">{[[FiUsers,"Guruhlar","Kursdoshlar bilan suhbatlashing va tajriba almashing."],[FiBell,"Yangiliklar","E’lonlar va yangi imkoniyatlarni kuzatib boring."],[FiBriefcase,"Portfolio","Eng yaxshi ishlaringizni bir joyda namoyish eting."]].map(([Icon,title,desc])=><div key={title}><h3><Icon/> {title}</h3><p>{desc}</p></div>)}</div>
 </section>
}

const questions=[
 ["Telefonda o‘qisam bo‘ladimi?","Ha. Telefonda darslarni ko‘rib, test ishlashingiz mumkin. Blender va Photoshop kabi dasturlar bilan mashq qilish uchun kompyuter kerak bo‘ladi."],
 ["Shaxsiy kabinetga qanday kiraman?","Kursni tanlab, ustozga Telegram orqali yozing. Hisobingiz ochilgach, «Kirish» tugmasini bosing va telefon raqamingiz hamda parolingizni kiriting."],
 ["Yozgan kodimni kim tekshiradi?","Amaliy ishni kabinetingizdan yuboring. Ustoz ishni tekshiradi va izoh qoldiradi. Tuzatish kerak bo‘lsa, izoh asosida kodingizni yangilang."],
 ["Yutuqlarim qayerda ko‘rinadi?","Profilingizda medallaringizni ko‘rasiz. Kundalik missiyalarni bajaring, Coin yig‘ing va profilingizni bezating."]
]

export function Intro({Q,sections,lessons,children}){
 return <>
  <header><div className="frame"><a className="wordmark" href="/"><img src="/saiko.png" alt=""/>SAIKO EDU</a><nav><a href="#campus-demo">Imkoniyatlar</a><a href="#courses" onClick={()=>{Q("")}}>Kurslar</a><a href="#how">O‘quv jarayoni</a><a href="#videos">Videolar</a><a href="#faq">Savollar</a></nav><div className="welcome-tools"><a className="loginLink" href="/login">Kirish <FiArrowUpRight/></a></div></div><Garland/></header>
  <main className="frame">
    <section className="intro v10-intro">
     <div className="intro-copy"><Greeting/><small><i/> O‘ZBEK TILIDA ONLAYN TA’LIM</small><h1>IT’ni amalda<br/><span>o‘rganing.</span></h1>
      <p>Ilk satr kodingizni yozing, dizayn chizing yoki 3D model yarating. Har bir yo‘nalishda mashq qiling va ustozdan fikr oling.</p>
      <div className="actions"><a href="#courses" onClick={()=>{Q("")}}>Kurs tanlash <FiArrowRight/></a><a href={contact} target="_blank" rel="noopener noreferrer">Ustozga yozish <FiArrowUpRight/></a></div>
      <a className="tour-link" href="#campus-demo"><FiAward/> Profil, medallar va reyting <FiArrowRight/></a>
      <div className="hero-checks"><span><FiCheckCircle/> Amaliy darslar</span><span><FiCheckCircle/> Ustoz nazorati</span><span><FiCheckCircle/> Telefon orqali</span></div>
     </div>
     <MiniStudio/>
    </section>
    <div className="facts">{[[COURSES.length,"yo‘nalish"],[sections,"kurs"],[lessons.toLocaleString("uz-UZ"),"dars"],[790,"amaliy ish"]].map(([n,l])=><div key={l}><b>{n}</b>{l}</div>)}</div>
    {children}
  </main>
 </>
}
export default function Landing(){
 const [query,Q]=useState(""),[active,A]=useState(null)
 const courses=useMemo(()=>COURSES.filter(c=>[c.title,c.desc,details[c.id]?.join(" ")].join(" ").toLowerCase().includes(query.trim().toLowerCase())),[query])
 const lessons=COURSES.reduce((n,c)=>n+c.lessons,0)
 const sections=COURSES.reduce((n,c)=>n+c.sections,0)
 return <div className="welcome v10-welcome discovery">
  <Intro Q={Q} sections={sections} lessons={lessons}>
    <CampusPreview/>
    <section id="courses" className="v10-section">
      <div className="section-head"><div><h2>O‘zingizga mos kursni tanlang</h2><p>Noldan boshlab mustaqil loyiha yaratishgacha.</p></div><label className="course-search"><FiSearch/><input placeholder="Kurs qidirish..." aria-label="Kurs qidirish" value={query} onChange={e=>{Q(e.target.value)}}/></label></div>
      <div className="v10-course-grid">{courses.map(c=>{
       const count=c.lessons
       return <article className={"v10-course course-"+c.id} key={c.id}><div className="course-card-top"><img src={"/course-icons/"+c.id+".png"} alt=""/><span>{count} dars</span></div>
        <h3>{details[c.id]?.[0]||c.title}</h3><p>{details[c.id]?.[1]||c.desc}</p>
        <div className="course-meta">{c.sections} bo‘lim · Bosqichma-bosqich</div><strong className="grad-price">{prices[c.id]} 000 so‘m / oy</strong>
        <a href={contact} target="_blank" rel="noopener noreferrer">Kursga yozilish <FiArrowUpRight/></a>
       </article>})}</div>
      {!courses.length&&<p>Bu nomda kurs topilmadi. Boshqa so‘z bilan qidiring.</p>}
    </section>
    <section id="videos" className="v10-section">
      <div className="section-head"><div><h2>SAIKO EDU bilan tanishing</h2><p>Uchta qisqa video — imkoniyatlar, o‘quv jarayoni va kurslar narxi.</p></div><a className="all-courses" href={IG} target="_blank" rel="noopener noreferrer">@saikoedu <FiArrowUpRight/></a></div>
      <div className="v10-reels">{promos.map(r=><Promo key={r.id} r={r} active={active===r.id} onOpen={()=>A(active===r.id?null:r.id)}/>)}</div>
    </section>
    <section id="how" className="v10-section"><h2>Darsdan loyihagacha</h2><div className="how-grid">
    {[[ "Yo‘nalishni tanlang","Telegram orqali ustoz bilan bog‘laning. Sizga shaxsiy hisob ochiladi."],["Darsni o‘ting","Video yoki yozma dars, test va amaliyot bilan bilimlaringizni mustahkamlang."],["Natijangizni ko‘ring","Ishingizni ustozga yuboring. Izohlar asosida loyihani yaxshilang va yutuqlaringizni profilingizda ko‘rsating."]].map(([t,d],i)=><article key={t}><small>0{i+1}</small><h3>{t}</h3><p>{d}</p></article>)}</div></section>
    <section id="faq" className="v10-section"><h2>Ko‘p so‘raladigan savollar</h2>
     {questions.map(([q,a])=><details key={q}><summary>{q}</summary><p>{a}</p></details>)}
    </section>
    <section className="v10-cta"><div><h2>Bir qadamdan boshlang.</h2><p>Sizga mos yo‘nalishni ustoz bilan tanlang.</p></div><a href={contact} target="_blank" rel="noopener noreferrer">Kursga yozilish <FiArrowRight/></a></section>
  </Intro>
  <footer className="frame"><a href="/verify">Sertifikatni tekshirish</a><a className="wordmark" href="/"><img src="/saiko.png" alt=""/>SAIKO EDU</a><a href="https://t.me/saikoeduuz" target="_blank" rel="noopener noreferrer">Telegram ↗</a><a href={IG} target="_blank" rel="noopener noreferrer">Instagram ↗</a><a href={contact} target="_blank" rel="noopener noreferrer">Kamolov Saiko ↗</a></footer>
 </div>
}

// Build-time first screen; the live app takes over after its modules arrive.
export function FirstScreen(){
 return <div className="welcome v10-welcome discovery"><Intro Q={()=>{}}
  sections={COURSES.reduce((n,c)=>n+c.sections,0)}
  lessons={COURSES.reduce((n,c)=>n+c.lessons,0)}/></div>
}

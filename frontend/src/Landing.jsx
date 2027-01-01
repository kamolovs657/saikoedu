import {firstVisit,reels} from './courseReels'
import {Cinema} from './Cinema'
import {drafts} from './plans'
import {useState} from "react"
import {FiArrowUpRight,FiArrowRight,FiPlay,FiSearch,FiCheckCircle,FiCode,FiRotateCcw,FiAward,FiTarget,FiShoppingBag,FiTrendingUp,FiFlag,FiUsers,FiBell,FiBriefcase} from "react-icons/fi"
import {lazy,Suspense,useEffect,useRef} from 'react'
const COURSES=__COURSE_SUMMARY__
import {Garland,Greeting} from "./Festival"
const IG="https://www.instagram.com/saidbek.ai/"
const contact="https://t.me/kamolovsaiko"
import './certificate.css'
import './discovery.css'
import monthly from './coursePrices.json' with {type:'json'}
const defaultPrices=Object.fromEntries(Object.entries(monthly).map(([id,amount])=>[id,{amount,days:30}]))
function priceLabel({amount,days}){
 return amount.toLocaleString('en-US').replace(/,/g,' ')+' so‘m / '+(days===30?'oy':days+' kun')
}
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
const ids=['ts','next','bot','freelance','english','linux','docker','devops','flutter']
const parents={ts:'web',next:'web',bot:'python'}
const plans=drafts.map(([title,outline,project],i)=>({id:ids[i],title,outline:outline.split(' → '),desc:project}))
const catalog=COURSES.map(c=>({...c,title:details[c.id]?.[0]||c.title,desc:details[c.id]?.[1]||plans.find(p=>p.id===c.id)?.desc||c.desc}))
const extra=plans.filter(p=>!catalog.some(c=>c.id===p.id)).map(p=>({...p,parent:catalog.find(c=>c.id===parents[p.id])?.title}))
const promos=[
 {id:"advantages",title:"SAIKO EDU afzalliklari",desc:"Nega aynan SAIKO EDU? O‘zbek tilida ta’lim, amaliy mashqlar va ustoz nazorati.",cta:"Afzalliklarni ko‘rish"},
 {id:"platform",title:"Platforma qanday ishlaydi?",desc:"Shaxsiy kabinet, video va yozma darslar, test, kod muharriri va amaliy topshiriqlar.",cta:"O‘quv jarayoni"},
 {id:"courses",title:"Kurslar va narxlar",desc:`${COURSES.length} yo‘nalish, ${COURSES.reduce((n,c)=>n+c.sections,0)} bo‘lim. Kurslar 80 000 so‘mdan — o‘zingizga mosini tanlang.`,cta:"Kursga yozilish"}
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

const CampusPreview=lazy(()=>import('./CampusPreview'))
function Demo(){
 const root=useRef(null),[ready,setReady]=useState(false)
 useEffect(()=>{
  if(!window.IntersectionObserver){setReady(true);return}
  const observer=new IntersectionObserver(([entry])=>{
   if(entry.isIntersecting){setReady(true);observer.disconnect()}
  },{rootMargin:'500px'})
  observer.observe(root.current)
  return ()=>observer.disconnect()
 },[])
 const intro=<div className="demo-wait"><h2>O‘quvchi kabinetini sinab ko‘ring</h2>
  <p>Mini testni ishlang, ramka tanlang va reyting qanday o‘zgarishini ko‘ring.</p></div>
 return <div id="campus-demo" ref={root}><Suspense fallback={intro}>{ready?<CampusPreview/>:intro}</Suspense></div>
}

const questions=[
 ["Telefonda o‘qisam bo‘ladimi?","Ha. Telefonda darslarni ko‘rib, test ishlashingiz mumkin. Blender va Photoshop kabi dasturlar bilan mashq qilish uchun kompyuter kerak bo‘ladi."],
 ["Shaxsiy kabinetga qanday kiraman?","Kursni tanlab, ustozga Telegram orqali yozing. Hisobingiz ochilgach, «Kirish» tugmasini bosing va telefon raqamingiz hamda parolingizni kiriting."],
 ["Yozgan kodimni kim tekshiradi?","Amaliy ishni kabinetingizdan yuboring. Ustoz ishni tekshiradi va izoh qoldiradi. Tuzatish kerak bo‘lsa, izoh asosida kodingizni yangilang."],
 ["Yutuqlarim qayerda ko‘rinadi?","Profilingizda medallaringizni ko‘rasiz. Kundalik missiyalarni bajaring, Coin yig‘ing va profilingizni bezating."]
]

export default function Landing({warmAccount}){
 const [query,Q]=useState(""),[active,A]=useState(null)
 const [film,show]=useState(null)
 const [prices,setPrices]=useState(defaultPrices)
 useEffect(()=>{
  const controller=new AbortController()
  fetch('/api/course-prices',{credentials:'omit',signal:controller.signal})
   .then(r=>r.ok?r.json():null)
   .then(r=>{if(r?.prices)setPrices({...defaultPrices,...r.prices})})
   .catch(()=>{}) // Pre-rendered rates remain visible offline.
  return ()=>controller.abort()
 },[])
 useEffect(()=>{if(window.saikoReplayRequested||firstVisit())show('intro');else document.documentElement.classList.remove('sx-boot');delete window.saikoReplayRequested},[])
 function resetCourses(){Q('')}
 const replay=<button type="button" className="sx-replay" onClick={()=>{A(null);show('intro')}}><FiRotateCcw/> Qayta ko‘rish</button>
 const norm=s=>s.toLowerCase().replace(/[‘’ʻʼ`']/g,'').trim()
 const match=c=>norm([c.title,c.desc,c.id,...c.outline,c.parent].join(' ')).includes(norm(query))
 const courses=catalog.filter(match)
 const preview=c=><button className="sx-preview" aria-label={c.title+' haqida 15 soniya'} onClick={()=>{A(null);show(c)}}><img className="course-thumb" src={'/films/'+c.id+'.webp'} alt="" width="58" height="58" loading="lazy"/><FiPlay/> Kurs haqida <span>0:15</span></button>
 const lessons=COURSES.reduce((n,c)=>n+c.lessons,0)
 const sections=COURSES.reduce((n,c)=>n+c.sections,0)
 return <div className="welcome v10-welcome discovery">
  {film&&<Cinema course={film==='intro'?null:film} close={()=>show(null)}/>}
  <header><div className="frame"><a className="wordmark" href="/"><img src="/saiko.png" alt=""/>SAIKO EDU</a><nav><a href="#campus-demo">Imkoniyatlar</a><a href="#courses" onClick={resetCourses}>Kurslar</a><a href="#how">O‘quv jarayoni</a><a href="#videos">Videolar</a><a href="#faq">Savollar</a>{replay}</nav><div className="welcome-tools"><a className="loginLink" onPointerEnter={warmAccount} onFocus={warmAccount} onPointerDown={warmAccount} href="/login">Kirish <FiArrowUpRight/></a></div></div><Garland/></header>
  <main className="frame">
    <nav className="quick-nav" aria-label="Bo‘limlar"><a href="#courses" onClick={resetCourses}>Kurslar</a><a href="#campus-demo">Kabinet</a><a href="#videos">Videolar</a><a href="#faq">Savollar</a>{replay}</nav>
    <section className="intro v10-intro">
     <div className="intro-copy"><Greeting/><small><i/> O‘ZBEK TILIDA ONLAYN TA’LIM</small><h1>IT’ni amalda<br/><span>o‘rganing.</span></h1>
      <p>Ilk satr kodingizni yozing, dizayn chizing yoki 3D model yarating. Har bir yo‘nalishda mashq qiling va ustozdan fikr oling.</p>
      <div className="actions"><a href="#courses" onClick={resetCourses}>Kurs tanlash <FiArrowRight/></a><a href={contact} target="_blank" rel="noopener noreferrer">Ustozga yozish <FiArrowUpRight/></a></div>
      <a className="tour-link" href="/kurs/web#sinov">3 kunlik bepul sinov darslari <FiArrowRight/></a><a className="tour-link" href="#campus-demo"><FiAward/> Profil, medallar va reyting <FiArrowRight/></a>
      <div className="hero-checks"><span><FiCheckCircle/> Amaliy darslar</span><span><FiCheckCircle/> Ustoz nazorati</span><span><FiCheckCircle/> Telefon orqali</span></div>
     </div>
     <MiniStudio/>
    </section>
    <div className="facts">{[[COURSES.length,"yo‘nalish"],[sections,"bo‘lim"],[String(lessons).replace(/\B(?=(\d{3})+(?!\d))/g," "),"dars"],["UZ","ta’lim tili"]].map(([n,l])=><div key={l}><b>{n}</b>{l}</div>)}</div>

    <section id="courses" className="v10-section">
      <div className="section-head"><div><h2>O‘zingizga mos kursni tanlang</h2><p>Noldan boshlab mustaqil loyiha yaratishgacha.</p></div><label className="course-search"><FiSearch/><input placeholder="Kurs qidirish..." aria-label="Kurs qidirish" value={query} onChange={e=>{Q(e.target.value)}}/></label></div>
      <div className="v10-course-grid">{courses.map(c=>{
       const count=c.lessons, Glyph=reels[c.id][0]
       return <article className={"v10-course course-"+c.id} key={c.id} style={{"--ice":reels[c.id][1]}}><div className="course-card-top">{details[c.id]?<img loading="lazy" src={"/course-icons/"+c.id+".png"} alt=""/>:<Glyph className="sx-glyph"/>}<span>{count} dars</span></div>
        <h3>{details[c.id]?.[0]||c.title}</h3><p>{details[c.id]?.[1]||c.desc}</p>
        <div className="course-meta">{c.sections} bo‘lim · Bosqichma-bosqich</div><details className="outline-course"><summary>Kurs dasturi</summary><ol>{c.outline.map((s,j)=><li key={j}>{s}</li>)}</ol></details>
        <a href={"/kurs/"+c.id}>Kurs va 3 ta sinov darsi →</a>{preview(c)}<strong className="grad-price">{prices[c.id]?priceLabel(prices[c.id]):'Narxni ustozdan so‘rang'}</strong>
        <a href={contact+'?text='+encodeURIComponent('Assalomu alaykum! '+(details[c.id]?.[0]||c.title)+' kursi haqida ma’lumot olmoqchiman.')} target="_blank" rel="noopener noreferrer">Kursga yozilish <FiArrowUpRight/></a>
       </article>})}</div>
      {[true,false].map(active=>{
       const list=extra.filter(c=>!!c.parent===active&&match(c))
       return list.length?<div key={String(active)} className="sx-list"><h2>{active?'Kurslar ichidagi modullar':'Rejalashtirilgan kurslar'}</h2>
        <div className="v10-course-grid">{list.map(c=>{
          const [Glyph,color]=reels[c.id]
          return <article className="v10-course" key={c.id} style={{'--ice':color}}>
           <div className="course-card-top"><Glyph className="sx-glyph"/><span>{c.parent||'Rejada'}</span></div>
           <h3>{c.title}</h3><p>{c.outline.join(' → ')}</p>
           <div className="course-meta">Loyiha · {c.desc}</div>{preview(c)}
          </article>
        })}</div></div>:null
      })}
      {!courses.length&&!extra.some(match)&&<p>Mos kurs topilmadi. <button className="show-courses" onClick={resetCourses}>Barcha kurslarni ko‘rish</button></p>}
    </section>
    <Demo/>
    <section id="videos" className="v10-section">
      <div className="section-head"><div><h2>SAIKO EDU bilan tanishing</h2><p>Uchta qisqa video — imkoniyatlar, o‘quv jarayoni va kurslar narxi.</p></div><a className="all-courses" href={IG} target="_blank" rel="noopener noreferrer">@saidbek.ai <FiArrowUpRight/></a></div>
      <div className="v10-reels">{promos.map(r=><Promo key={r.id} r={r} active={active===r.id} onOpen={()=>A(active===r.id?null:r.id)}/>)}</div>
    </section>
    <section id="how" className="v10-section"><h2>Darsdan loyihagacha</h2><div className="how-grid">
    {[[ "Yo‘nalishni tanlang","Telegram orqali ustoz bilan bog‘laning. Sizga shaxsiy hisob ochiladi."],["Darsni o‘ting","Video yoki yozma dars, test va amaliyot bilan bilimlaringizni mustahkamlang."],["Natijangizni ko‘ring","Ishingizni ustozga yuboring. Izohlar asosida loyihani yaxshilang va yutuqlaringizni profilingizda ko‘rsating."]].map(([t,d],i)=><article key={t}><small>0{i+1}</small><h3>{t}</h3><p>{d}</p></article>)}</div></section>
    <section id="faq" className="v10-section"><h2>Ko‘p so‘raladigan savollar</h2>
     {questions.map(([q,a])=><details key={q}><summary>{q}</summary><p>{a}</p></details>)}
    </section>
    <section className="v10-cta"><div><h2>Bir qadamdan boshlang.</h2><p>Sizga mos yo‘nalishni ustoz bilan tanlang.</p></div><a href={contact} target="_blank" rel="noopener noreferrer">Kursga yozilish <FiArrowRight/></a></section>
  </main>
  <footer className="frame"><a href="/verify">Sertifikatni tekshirish</a><a className="wordmark" href="/"><img src="/saiko.png" alt=""/>SAIKO EDU</a><a href="https://t.me/saikoeduuz" target="_blank" rel="noopener noreferrer">Telegram ↗</a><a href={IG} target="_blank" rel="noopener noreferrer">Instagram ↗</a><a href={contact} target="_blank" rel="noopener noreferrer">Kamolov Saiko ↗</a></footer>
 </div>
}

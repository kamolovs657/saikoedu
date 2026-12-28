import {useMemo,useState} from "react"
import {FiArrowUpRight,FiArrowRight,FiPlay,FiSearch,FiCheckCircle,FiBookOpen} from "react-icons/fi"
import {STUDENT_COURSES as COURSES} from "./catalog"
import {Garland,Greeting,EffectsSwitch} from "./Festival"
const IG="https://www.instagram.com/saikoedu/"
const contact="https://t.me/kamolovsaiko"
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
 {id:"courses",title:"Kurslar va narxlar",desc:`${COURSES.length} yo‘nalish, ${COURSES.reduce((n,c)=>n+c.sections.length,0)} kurs. Kurslar 100 000 so‘mdan — o‘zingizga mosini tanlang.`,cta:"Kursga yozilish"}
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
export default function Landing(){
 const [query,Q]=useState(""),[active,A]=useState(null),[chosen,C]=useState("all")
 const courses=useMemo(()=>COURSES.filter(c=>(chosen==="all"||chosen===c.id)&&[c.title,c.desc,details[c.id]?.join(" ")].join(" ").toLowerCase().includes(query.trim().toLowerCase())),[query,chosen])
 const lessons=COURSES.reduce((n,c)=>n+c.sections.reduce((m,s)=>m+s.topics.filter(t=>!t.is_final).length,0),0)
 const sections=COURSES.reduce((n,c)=>n+c.sections.length,0)
 return <div className="welcome v10-welcome">
  <header><div className="frame"><a className="wordmark" href="/"><img src="/saiko.png" alt=""/>SAIKO EDU</a><nav><a href="#courses">Kurslar</a><a href="#videos">Videolar</a><a href="#how">O‘quv jarayoni</a></nav><div className="welcome-tools"><EffectsSwitch/><a className="loginLink" href="/login">Kirish <FiArrowUpRight/></a></div></div><Garland/></header>
  <main className="frame">
    <section className="intro v10-intro">
     <div className="intro-copy"><Greeting/><small><i/> O‘ZBEK TILIDA ONLAYN TA’LIM</small><h1>Kelajagingizni<br/><span>bugun yarating.</span></h1>
      <p>IT, dizayn, 3D va kiberxavfsizlik — o‘zingizga mos kasbni tanlang. Bosqichma-bosqich o‘rganing, amaliy loyihalar yarating.</p>
      <div className="actions"><a href="#courses">Kurslarni tanlash <FiArrowRight/></a><a href={contact} target="_blank" rel="noopener noreferrer">Ustozga yozish <FiArrowUpRight/></a></div>
      <div className="hero-checks"><span><FiCheckCircle/> O‘zbek tilida</span><span><FiCheckCircle/> Ustoz nazorati</span><span><FiCheckCircle/> Telefon orqali</span></div>
     </div>
     <div className="hero-platform" aria-label="SAIKO EDU o‘quv yo‘nalishlari">
       <div className="hero-window">
         <div className="hero-window-head"><img src="/saiko.png" alt="" width="38"/><div><b>SAIKO EDU</b><small>O‘quv platformasi</small></div><span className="hero-live">● ONLAYN</span></div>
         <div className="hero-window-title"><small>O‘RGANISHNI BOSHLANG</small><h3>Qaysi kasb sizniki?</h3></div>
         <div className="hero-mini-grid">{["web","blender","cyber","python"].map(id=><a href="#courses" onClick={()=>{C(id);Q("")}} key={id}><img src={"/course-icons/"+id+".png"} alt=""/><b>{details[id][0]}</b><FiArrowUpRight/></a>)}</div>
         <div className="hero-window-foot"><FiBookOpen/> Dars → test → amaliy ish</div>
       </div>
       <div className="hero-orbit"/><div className="hero-float"><FiCheckCircle/><div><b>O‘z sur’atingizda</b><small>Istalgan joydan</small></div></div>
     </div>
    </section>
    <div className="facts">{[[COURSES.length,"yo‘nalish"],[sections,"kurs"],[lessons.toLocaleString("uz-UZ"),"dars"],[790,"amaliy ish"]].map(([n,l])=><div key={l}><b>{n}</b>{l}</div>)}</div>
    <section id="courses" className="v10-section">
      <div className="section-head"><div><h2>O‘zingizga mos kursni tanlang</h2><p>Noldan boshlab mustaqil loyiha yaratishgacha.</p></div><label className="course-search"><FiSearch/><input placeholder="Kurs qidirish..." aria-label="Kurs qidirish" value={query} onChange={e=>{Q(e.target.value);C("all")}}/></label></div>
      {chosen!=="all"&&<button className="all-courses" onClick={()=>C("all")}>← Barcha kurslar</button>}
      <div className="v10-course-grid">{courses.map(c=>{
       const count=c.sections.reduce((n,s)=>n+s.topics.filter(t=>!t.is_final).length,0)
       return <article className={"v10-course course-"+c.id} key={c.id}><div className="course-card-top"><img src={"/course-icons/"+c.id+".png"} alt=""/><span>{count} dars</span></div>
        <h3>{details[c.id]?.[0]||c.title}</h3><p>{details[c.id]?.[1]||c.desc}</p>
        <div className="course-meta">{c.sections.length} bo‘lim · Bosqichma-bosqich</div>
        <a href={contact} target="_blank" rel="noopener noreferrer">Kursga yozilish <FiArrowUpRight/></a>
       </article>})}</div>
      {!courses.length&&<p>Bu nomda kurs topilmadi. Boshqa so‘z bilan qidiring.</p>}
    </section>
    <section id="videos" className="v10-section">
      <div className="section-head"><div><h2>SAIKO EDU bilan tanishing</h2><p>Uchta qisqa video — imkoniyatlar, o‘quv jarayoni va kurslar narxi.</p></div><a className="all-courses" href={IG} target="_blank" rel="noopener noreferrer">@saikoedu <FiArrowUpRight/></a></div>
      <div className="v10-reels">{promos.map(r=><Promo key={r.id} r={r} active={active===r.id} onOpen={()=>A(active===r.id?null:r.id)}/>)}</div>
    </section>
    <section id="how" className="v10-section"><h2>O‘rganish juda oson</h2><div className="how-grid">
    {[[ "Yo‘nalishni tanlang","Telegram orqali ustoz bilan bog‘laning. Sizga shaxsiy hisob ochiladi."],["Darsni o‘ting","Video yoki yozma dars, test va amaliyot bilan bilimlaringizni mustahkamlang."],["Natijangizni ko‘ring","Ishingizni yuboring, ustoz fikrini oling, Coin va progressni kuzating."]].map(([t,d],i)=><article key={t}><small>0{i+1}</small><h3>{t}</h3><p>{d}</p></article>)}</div></section>
    <section className="v10-cta"><div><h2>Bir qadamdan boshlang.</h2><p>Sizga mos yo‘nalishni ustoz bilan tanlang.</p></div><a href={contact} target="_blank" rel="noopener noreferrer">Kursga yozilish <FiArrowRight/></a></section>
  </main>
  <footer className="frame"><a className="wordmark" href="/"><img src="/saiko.png" alt=""/>SAIKO EDU</a><a href="https://t.me/saikoeduuz" target="_blank" rel="noopener noreferrer">Telegram ↗</a><a href={IG} target="_blank" rel="noopener noreferrer">Instagram ↗</a><a href={contact} target="_blank" rel="noopener noreferrer">Kamolov Saiko ↗</a></footer>
 </div>
}

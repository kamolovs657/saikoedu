import {useState} from "react"
import {FiArrowUpRight,FiArrowRight,FiCode,FiServer,FiTerminal,FiPenTool,FiMonitor,FiPlus,FiMinus} from "react-icons/fi"
import {COURSES} from "./courses"
const paths=[
 ["web",FiCode,"Veb-sayt yaratish","HTML, CSS, JavaScript va React yordamida o‘z portfolio saytingizni yarating."],
 ["python",FiTerminal,"Python dasturlash","Fayllar bilan ishlang, vazifalarni avtomatlashtiring va Python dasturi yozing."],
 ["design",FiPenTool,"Grafik dizayn","Rang va shrift tanlashdan boshlab, Figma’da mobil ilova maketini chizing."],
 ["backend",FiServer,"Backend dasturlash","Node.js va PostgreSQL bilan ilovangizga ma’lumotlar bazasi va API ulang."],
 ["literacy",FiMonitor,"Kompyuter savodxonligi","Word hujjati, Excel jadvali va PowerPoint taqdimotini mustaqil tayyorlang."]
]
function Stack(){
 return <svg className="stackArt" viewBox="0 0 580 470" aria-hidden="true">
 <defs>
 <linearGradient id="top" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#97edff"/><stop offset=".25" stopColor="#5685ff"/><stop offset=".57" stopColor="#304bfa"/><stop offset="1" stopColor="#853cf7"/></linearGradient>
 <linearGradient id="edge"><stop stopColor="#4472ff"/><stop offset=".4" stopColor="#1223a3"/><stop offset=".5" stopColor="#587dff"/><stop offset=".6" stopColor="#20119c"/><stop offset="1" stopColor="#923eff"/></linearGradient>
 <linearGradient id="glass" x2="1" y2=".7"><stop stopColor="#4582ec"/><stop offset=".45" stopColor="#11226d"/><stop offset="1" stopColor="#442ba8"/></linearGradient>
 <pattern id="grid" width="80" height="44" patternUnits="userSpaceOnUse"><path d="M0 0L80 44M80 0L0 44" stroke="#85b6ff" opacity=".19"/></pattern>
 <radialGradient id="fade"><stop stopColor="white"/><stop offset="1"/></radialGradient><mask id="f"><rect width="580" height="470" fill="url(#fade)"/></mask>
 <path id="slab" d="M100 151 Q77 138 100 125L266 34Q290 21 314 34L480 125Q503 138 480 151L314 242Q290 255 266 242Z"/>
 <filter id="blur" x="-50%" y="-100%" width="200%" height="300%"><feGaussianBlur stdDeviation="16"/></filter>
 </defs>
 <rect width="580" height="470" fill="url(#grid)" mask="url(#f)"/>
 <ellipse cx="290" cy="366" rx="150" ry="43" fill="#284aff" opacity=".48" filter="url(#blur)"/>
 {[175,105,35].map((y,i)=><g key={i} transform={'translate(0 '+y+')'}>
 <path d="M88.5 138v20q0 6 11.5 13l166 91q24 13 48 0l166-91q11.5-7 11.5-13v-20Z" fill="url(#edge)" stroke="#577aff"/>
 <use href="#slab" fill={i===2?"url(#top)":"url(#glass)"} stroke={i===2?"#bccfff":"#6899ff"} strokeWidth="2"/>
 <use href="#slab" transform="translate(29 14) scale(.9)" stroke="#daeaff" fill="none" opacity=".32"/>
 <path d="M142 184l28 15m8 4 9 5" stroke="#91faff" strokeWidth="4" strokeLinecap="round"/>
 {i!==2&&<use href="#slab" fill="#5369ff" transform="translate(45 2) scale(.85)" filter="url(#blur)"/>}
 </g>)}
 <g transform="translate(290 173) matrix(1 .55 -1 .55 0 0)" strokeWidth="17" strokeLinecap="round" strokeLinejoin="round" fill="none"><path d="M-45 -37L-85 0l40 37M45 -37L85 0 45 37M14 -56L-14 56" stroke="white"/></g>
 {[[71,91,8],[459,60,6],[512,290,10],[115,355,6]].map(([x,y,r])=><g key={x} transform={'translate('+x+' '+y+')'}><path d={'M0 -'+r+'V'+r+' M-'+r+' 0H'+r} stroke="#acd8ff" strokeWidth="2"/></g>)}
 </svg>
}
export default function Landing(){
 const [open,set]=useState("web")
 return <div className="welcome">
 <header><div className="frame"><a className="wordmark" href="/"><img src="/saiko.png" alt=""/>SAIKO EDU</a><nav><a href="#courses">Kurslar</a><a href="#how">Qanday ishlaydi?</a></nav><a className="loginLink" href="/login">Kirish <FiArrowUpRight/></a></div></header>
 <main className="frame">
 <section className="intro"><div><small><i/> O‘ZBEK TILIDA ONLAYN TA’LIM</small>
 <h1>IT’ni o‘rganing.<br/><span>Loyiha yarating.</span></h1>
 <p>Birinchi kod satridan o‘z saytingizgacha. Darslarni o‘z sur’atingizda o‘ting, mashq qiling va ustozdan fikr oling.</p>
 <div className="actions"><a href="#courses">Kurslarni ko‘rish <FiArrowRight/></a><a href="https://t.me/kamolovsaiko">Kursga yozilish <FiArrowUpRight/></a></div>
 </div><Stack/></section>
 <div className="facts">{[["5","yo‘nalish"],["41","kurs"],["810","dars"],["649","amaliy ish"]].map(([n,l])=><div key={n}><b>{n}</b>{l}</div>)}</div>
 <section id="courses"><small>01 / KURSLAR</small><h2>Nimani o‘rganmoqchisiz?</h2>
 {paths.map(([id,Icon,title,text])=>{
 const course=COURSES.find(c=>c.id===id)
 return <article key={id}><button aria-expanded={id===open} onClick={()=>set(id===open?"":id)}><Icon/>{title}<span>{course.sections.length} kurs</span>{id===open?<FiMinus/>:<FiPlus/>}</button>
 {id===open&&<div><p>{text}</p><p>{course.sections.map(s=>s.title).join(" · ")}</p><a href="https://t.me/kamolovsaiko">Ustoz bilan bog‘lanish ↗</a></div>}</article>
 })}</section>
 <section id="how"><small>02 / O‘QUV JARAYONI</small><h2>Qanday ishlaydi?</h2><div>
 {["Yo‘nalishni tanlang","Bilimingizni sinang","Ishingizni yuboring"].map((t,i)=><article key={t}><small>0{i+1}</small><h3>{t}</h3><p>{["Ustozga Telegram orqali yozing. Kurs ochilgach, telefon raqamingiz va parol bilan kiring.","Darsdagi misollarni sinab ko‘ring. Testli darsda 80% natija bilan keyingi bosqichga o‘ting.","Amaliy ishni yuklang. Ustoz bahosini ko‘ring va yig‘ilgan Coin orqali reytingdagi o‘rningizni kuzating."][i]}</p></article>)}</div></section>
 </main><footer className="frame"><b>SAIKO EDU</b><a href="https://t.me/saikoeduuz">Telegram ↗</a><a href="https://instagram.com/saikoeduuz">Instagram ↗</a></footer></div>
}

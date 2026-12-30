import {useState} from "react"
import {FiArrowUpRight,FiArrowRight,FiPlay,FiSearch,FiCheckCircle,FiCode,FiRotateCcw,FiAward,FiTarget,FiShoppingBag,FiTrendingUp,FiFlag,FiUsers,FiBell,FiBriefcase} from "react-icons/fi"
import Showcase,{profileThemes} from './Showcase'
// Published examples from backend/medal_lab.py. No student records or API calls.
const demoCatalog={
 0: {"name": "Hello Python", "track": "Python", "condition": "Ism va tug‘ilgan yilni olib salomlashuv hamda shu yilgi yoshni chiqaring. Kelajak yilini rad eting.", "level": 0, "reputation": 10, "rarity": "Nihol", "constellation": "Orion"},
 8: {"name": "Flex Artist", "track": "HTML va CSS", "condition": "Flexbox bilan narx kartalarini tekislang. Tor ekranda bitta ustun qoldiring.", "level": 1, "reputation": 20, "rarity": "Uchqun", "constellation": "Vega"},
 16: {"name": "DOM Weaver", "track": "JavaScript", "condition": "Ro‘yxatga vazifa qo‘shish, belgilash va o‘chirishni yozing. Foydalanuvchi matnini oddiy matn sifatida chiqaring.", "level": 2, "reputation": 30, "rarity": "Marvarid", "constellation": "Sirius"},
 24: {"name": "Form Guardian", "track": "React", "condition": "React formasida email va takror parolni tekshiring. Birinchi xatoli maydonga fokus bering.", "level": 3, "reputation": 40, "rarity": "Zumrad", "constellation": "Atlas"},
 32: {"name": "Queue Master", "track": "Backend", "condition": "Fon vazifalari navbatini yarating. Xato bo‘lsa uch martagacha qayta urinib yakuniy holatni saqlang.", "level": 4, "reputation": 50, "rarity": "Samoviy", "constellation": "Nova"},
 40: {"name": "Index Tuner", "track": "SQL", "condition": "Sana va muallif bo‘yicha filter uchun qo‘shma indeks yarating. EXPLAIN QUERY PLAN natijasini izohlang.", "level": 5, "reputation": 60, "rarity": "Abadiy", "constellation": "Titan"}
}
for(const [id,m] of Object.entries(demoCatalog))m.id=Number(id)
const pins=Object.keys(demoCatalog).map(Number)
const demoCard={
 catalog:demoCatalog,pins,unlocked:pins,total:pins.length,
 reputation:pins.reduce((sum,i)=>sum+demoCatalog[i].reputation,0),
 tier:Math.max(...pins.map(i=>demoCatalog[i].level)),
 specialty:"Frontend · React",goal:"Portfolio saytimni yaratish"
}

export default function CampusPreview(){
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
 return <section className="v10-section" aria-labelledby="demo-title">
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

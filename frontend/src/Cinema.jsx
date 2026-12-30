import {createPortal} from 'react-dom'
import {useState,useRef,useEffect} from 'react'
import {FiArrowRight,FiArrowLeft,FiPause,FiPlay,FiRotateCcw,FiX,FiCode,FiLayers,FiAward,FiMonitor,FiTerminal,FiFeather,FiGrid,FiDatabase,FiBox,FiShield,FiLock,FiGlobe,FiBriefcase,FiSmartphone,FiGitBranch,FiSend} from 'react-icons/fi'

export const reels={
 web:[FiMonitor,'#4edaff','HTML bilan sahifaga sarlavha, rasm va tugma joylaysiz.','CSS bilan dizaynni telefon va kompyuterga moslaysiz.','JavaScript va React yordamida interaktiv portfolio yaratib, internetga joylaysiz.'],
 python:[FiTerminal,'#ffcf56','Python’da o‘zgaruvchi va shartlar yordamida kichik dastur yozasiz.','Sikllar bilan ro‘yxatlarni qayta ishlaysiz. Funksiyalar ishingizni qisqartiradi.','Ma’lumotlar bazasini ulab, so‘rovlarga javob beradigan Telegram bot yaratasiz.'],
 design:[FiFeather,'#ff8bcd','Rang, shrift va kompozitsiya bilan diqqatni kerakli joyga yo‘naltirasiz.','Photoshop’da suratga ishlov berasiz, Illustrator’da logotip chizasiz.','Figma’da interfeys yaratib, eng yaxshi ishlaringizni portfolioga jamlaysiz.'],
 literacy:[FiGrid,'#82eab2','Kompyuterda fayllarni tartiblash va tezkor tugmalardan foydalanishni o‘rganasiz.','Word’da hujjat tayyorlaysiz, Excel’da xarajatlarni formula bilan hisoblaysiz.','PowerPoint’da taqdimot tuzib, elektron pochta orqali yuborasiz.'],
 backend:[FiDatabase,'#bca1ff','Tugma bosilganda server qanday javob berishini o‘rganasiz.','Node.js va Express yordamida so‘rovlarni qabul qiladigan API yozasiz.','PostgreSQL’da ma’lumotlarni saqlaysiz va foydalanuvchi ruxsatlarini tekshirasiz.'],
 blender:[FiBox,'#ffa26f','Oddiy kubdan boshlab, shakllarni tahrirlab 3D model yasaysiz.','Material va yorug‘lik bilan shisha, metall yoki yog‘och ko‘rinishini berasiz.','Kamerani harakatlantirib, sahnangizni qisqa animatsiya sifatida saqlaysiz.'],
 cyber:[FiShield,'#42ebcd','Shubhali xabar va soxta havolalarni ajratishni o‘rganasiz.','Hisoblarni himoyalash va tarmoqdagi noodatiy faoliyatni aniqlashni mashq qilasiz.','Xavfsizlik hodisasi yuz berganda zararni cheklash rejasini tuzasiz.'],
 kali:[FiLock,'#91b9ff','Kali Linux muhitida terminal va fayl tizimi bilan tanishasiz.','Foydalanuvchilar, guruhlar va fayl ruxsatlarini boshqarasiz.','O‘quv laboratoriyasida tizim jurnallarini tahlil qilib, himoya sozlamalarini tekshirasiz.'],
 english:[FiGlobe,'#f3a8ff','Inglizcha texnik hujjatdan kerakli ma’lumotni tez topishni mashq qilasiz.','Xatoni aniq tasvirlaysiz va koddagi o‘zgarishlarni inglizcha izohlaysiz.','README yozib, loyihangiz qanday ishlashini ingliz tilida tushuntirasiz.'],
 freelance:[FiBriefcase,'#ffad87','Mijozga savollar berib, buyurtma talablarini aniqlaysiz.','Ishni bosqichlarga ajratib, narx va muddatni kelishishni mashq qilasiz.','Tayyor ishni fayllar va qisqa yo‘riqnoma bilan mijozga topshirasiz.'],
 ts:[FiCode,'#66c1ff','TypeScript bilan qiymatlarning turini kodda aniq belgilaysiz.','Bir nechta tur bilan ishlaydigan qayta ishlatiluvchi funksiyalar yozasiz.','API javobini tekshiradigan buyurtma modulini yaratasiz.'],
 next:[FiLayers,'#abbbff','Next.js’da har bir mahsulot uchun alohida sahifa tuzasiz.','Server komponentlari orqali ma’lumot olib, forma yordamida yangilaysiz.','Keshdan foydalanib, mahsulotlar katalogining ochilishini tezlashtirasiz.'],
 bot:[FiSend,'#64e1ff','Telegram botga birinchi buyruqni yuborib, javob qaytarishni sozlaysiz.','Tugmalar orqali foydalanuvchidan sana va vaqtni tanlashni so‘raysiz.','Navbatni saqlab, tanlangan vaqt haqida xabarnoma yuboradigan bot tuzasiz.'],
 linux:[FiTerminal,'#8df1bc','Terminal orqali papkalar orasida yurib, kerakli fayllarni topasiz.','Fayl ruxsatlarini sozlaysiz va buyruqlarning natijalarini birlashtirasiz.','Tizim jurnallaridan kunlik hisobot tayyorlaydigan skript yozasiz.'],
 docker:[FiBox,'#57ceff','Ilovaga kerakli dasturlarni bitta konteyner muhitiga jamlaysiz.','Dockerfile yozib, konteynerlar o‘rtasida aloqa o‘rnatasiz.','Docker Compose yordamida ilova va bazani birgalikda ishga tushirasiz.'],
 devops:[FiGitBranch,'#bb98ff','Kod o‘zgarganda loyiha avtomatik yig‘ilishini sozlaysiz.','Testlardan o‘tgan versiyani sinov serveriga avtomatik joylaysiz.','Ilova holatini kuzatib, xatolik bo‘lsa oldingi versiyani tiklashni mashq qilasiz.'],
 flutter:[FiSmartphone,'#5ce9ed','Dart tilida ilk funksiyangizni yozib, Flutter’da ekran yaratasiz.','Vidjetlar bilan vazifalar ro‘yxatini tuzib, bajarilganlarini belgilaysiz.','Rejalarni telefonda saqlaydigan, internetsiz ham ishlaydigan ilova tuzasiz.']
}
const intro=[
 [FiCode,'#66e5ff','SAIKO EDU’ga xush kelibsiz','Birinchi satr koddan o‘z loyihangizgacha.'],
 [FiLayers,'#c4a2ff','G‘oyangizni sinab ko‘ring','Sayt yarating, 3D model chizing yoki Telegram bot yozing. Har bir yo‘nalishda amaliy mashqlar bor.'],
 [FiAward,'#ffc773','Natijangizni ko‘ring','Ishingizni ustozga yuboring, izoh oling va yutuqlaringizni profilingizda medallar bilan namoyish eting.']
]
export function firstVisit(){
 try{return !location.hash&&!localStorage.getItem('saiko-welcome-seen')}catch{return false}
}
function Prism({Icon,step}){
 return <div className="sx-space" aria-hidden="true">
  <div className="sx-ring"/><div className="sx-ring sx-cross"/>
  <div className="sx-assembly" style={{'--turn':(step*90+42)+'deg'}}>
   {[0,1,2].map(i=><div key={i} style={{'--z':(i-1)*32+'px'}}/>)}
  </div>
  <div className="sx-core" key={step}><Icon/></div>
 </div>
}
export function Cinema({course,close}){
 const modal=useRef(null),[step,set]=useState(0),[paused,pause]=useState(false),[done,finish]=useState(false)
 const [Icon,color,title,description]=course?[...reels[course.id].slice(0,2),course.title,reels[course.id][step+2]]:intro[step]
 useEffect(()=>{
  const d=modal.current,old=document.body.style.overflow
  document.body.style.overflow='hidden'
  if(d.showModal)d.showModal()
  else d.setAttribute('open','')
  document.documentElement.classList.remove('sx-boot')
  function hidden(){if(document.hidden&&course)pause(true)}
  document.addEventListener('visibilitychange',hidden)
  return ()=>{document.removeEventListener('visibilitychange',hidden);document.body.style.overflow=old;d.close?.()}
 },[course])
 const left=useRef(5000)
 useEffect(()=>{
  if(!course||done||paused)return
  let elapsed=false
  const start=performance.now()
  const timer=setTimeout(()=>{
   elapsed=true
   left.current=5000
   if(step===2)finish(true)
   else set(step+1)
  },left.current)
  return ()=>{clearTimeout(timer);if(!elapsed)left.current=Math.max(0,left.current-(performance.now()-start))}
 },[course,paused,step,done])
 function leave(){
  if(!course)try{localStorage.setItem('saiko-welcome-seen','1')}catch{}
  close()
 }
 function advance(){
  if(step<2)set(step+1)
  else leave()
 }
 return createPortal(<dialog className="sx-cinema" ref={modal} aria-labelledby="sx-title" onCancel={e=>{e.preventDefault();leave()}} style={{'--ice':color}}>
  <div className="sx-sky"/>
  <div className="sx-top"><span>SAIKO <b>EDU</b></span><button onClick={leave}>{course?'Yopish':'O‘tkazib yuborish'} <FiX/></button></div>
  <div className="sx-stage">
   <Prism step={step} Icon={Icon}/>
   <div className="sx-scene" key={step} aria-live="polite">
    <small>{course?['BOSHLANISH','AMALIYOT','NATIJA'][step]:'SAIKO EDU'}　/　0{step+1}</small>
    <h2 id="sx-title">{title}</h2><p>{description}</p>
   </div>
   <div className="sx-track">{[0,1,2].map(i=><span key={i}>{(i<step||done||(!course&&i===step))?<i/>:course&&i===step?<i className="sx-time" style={{animationPlayState:paused?'paused':'running'}}/>:null}</span>)}</div>
   <div className="sx-controls">
    {step>0&&!course&&<button aria-label="Oldingi" onClick={()=>set(step-1)}><FiArrowLeft/></button>}
    {course?done?<button className="sx-go" onClick={()=>{finish(false);pause(false);set(0)}}><FiRotateCcw/> Qayta ko‘rish</button>:<button className="sx-go" onClick={()=>pause(!paused)}>{paused?<><FiPlay/> Davom etish</>:<><FiPause/> Pauza</>}</button>
    :<button className="sx-go" onClick={advance}>{step===2?'Boshlash':'Keyingi'} <FiArrowRight/></button>}
   </div>
  </div>
 </dialog>,document.body)
}

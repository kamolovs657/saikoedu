import {useState,useEffect,useRef} from 'react'
import {FiZap,FiGithub,FiBell,FiCpu,FiLayers} from 'react-icons/fi'
import {api} from './api'
import './hub.css'
const fields=f=>Object.fromEntries(new FormData(f))
const time=t=>new Date(t*1000).toLocaleString('uz-UZ',{timeZone:'Asia/Tashkent'})
const githubResult=new URLSearchParams(location.search).get('github')
export default function Hub({staff=false,unread=0,refresh}){
 const [page,open]=useState(!staff&&githubResult?'GitHub':''),[data,set]=useState(null),[error,err]=useState('')
 const pages=staff?[['Coding Battle',FiZap],['AI va ulanishlar',FiCpu]]:[['Coding Battle',FiZap],['SAIKO AI',FiCpu],['GitHub',FiGithub],['Xabarlar',FiBell],['Loyihalar',FiLayers]]
 async function load(body){
  try{
   err('')
   const d=await api(staff?'admin/services':'hub',body)
   if(d.url)return d
   set(d)
   if(body?.op==='read'||body?.op==='test')refresh?.()
   return d
  }catch(e){err(e.message)}
 }
 useEffect(()=>{if(page&&page!=='Coding Battle'&&page!=='Loyihalar')load()},[page])
 return <div className="lab">
 <div className="lab-menu">{pages.map(([k,Icon])=><button aria-pressed={page===k} key={k} onClick={()=>{err('');open(k===page?'':k)}}><Icon/><span>{k}</span>{k==='Xabarlar'&&unread>0&&<b>{unread}</b>}</button>)}</div>
 {page&&<section className="grad tools"><h2>{page}</h2>{error&&<p role="alert">{error}</p>}
 {page==='Coding Battle'?<Battle staff={staff}/>:page==='Loyihalar'?<Projects/>:!data?(!error&&'Yuklanmoqda…'):staff?<Manage d={data} load={load}/>:page==='SAIKO AI'?<Tutor d={data}/>:page==='GitHub'?<Git d={data} load={load}/>:<Alerts d={data} load={load}/>}
 </section>}</div>
}
function Battle({staff}){
 const [data,set]=useState(null),[game,play]=useState(null),[msg,say]=useState(''),[busy,wait]=useState(false),[board,show]=useState(null)
 const url='arena'+(staff?'?staff=1':'')
 const latest=useRef(0)
 async function update(){
  const n=++latest.current
  try{const r=await api(url);if(n===latest.current)set(r)}catch(e){say(e.message)}
 }
 const waiting=data?.events.find(i=>i.started===0)
 useEffect(()=>{update()},[])
 useEffect(()=>{
  if(!waiting||game)return
  const timer=setInterval(()=>{if(!document.hidden)update()},4500)
  return ()=>clearInterval(timer)
 },[waiting?.id,game])
 const pending=useRef(null)
 useEffect(()=>{
  if(waiting)pending.current=waiting.id
  else if(pending.current&&data){
   const i=data.events.find(x=>x.id===pending.current)
   pending.current=null
   if(i?.started&&!i.finished&&!i.settled)act('start',{id:i.id})
  }
 },[data])
 async function act(op,opts){
  if(busy)return
  wait(true);say('')
  try{
   const r=await api(url,{op,...opts})
   if(op==='board'){show({id:opts.id,items:r.board});return}
   if(op==='start'){play({...r,end:Date.now()+r.seconds*1000});return}
   if(op==='finish'){play(null);say('Natijangiz · '+r.score+' / '+opts.answers.length)}
   if(op==='create')say(staff?'Musobaqa e’lon qilindi.':'Raqib kutilmoqda. U qo‘shilishi bilan vaqt boshlanadi.')
   await update()
  }catch(e){say(e.message)}finally{wait(false)}
 }
 if(game)return <Round game={game} msg={msg} busy={busy} send={act} close={()=>{play(null);update()}}/>
 if(!data)return <p>{msg||'Yuklanmoqda…'}</p>
 return <>
 <p>Natijani yoki qisqa javobni yozing. Teng ball bo‘lsa, tezroq tugatgan ishtirokchi ustun. Vaqt Toshkent bo‘yicha.</p>
 <details open={!!waiting}><summary>{staff?'Musobaqa yaratish':'1 vs 1 · Raqib chaqirish'}</summary>
 <form onSubmit={e=>{e.preventDefault();const v=fields(e.currentTarget)
 const tasks=v.tasks?.trim()?v.tasks.trim().split('\n').map(line=>line.split('||').map(x=>x.trim())):null
 if(tasks?.some(x=>x.length!==2||!x[0]||!x[1])){say('Har satrda savol || javob yozing.');return}
 act('create',{...v,tasks,duration:+v.duration,hours:+v.hours})}}>
 <label>Yo‘nalish<select name="category">{data.categories.map(x=><option key={x}>{x}</option>)}</select></label>
 {staff&&<><input name="title" placeholder="Musobaqa nomi" required maxLength={70}/>
 <label>Urinish vaqti (soniya)<input type="number" name="duration" defaultValue={180} min={30} max={3600} required/></label>
 <label>Davomiyligi (soat)<input type="number" name="hours" defaultValue={24} min={1} max={720} required/></label>
 <textarea name="tasks" placeholder="Har satrga savol || javob. Bo‘sh qoldirsangiz 5 ta savol avtomatik tanlanadi."/></>}
 <button disabled={busy||!!waiting}>{staff?'E’lon qilish':'Duel yaratish'}</button></form></details>
 <button onClick={update}>Yangilash</button>
 <p>G‘olibga duel uchun 5 Coin (24 soatda 3 marta), turnir uchun 25 Coin. Turnir sovrini muddat tugagach sahifa yangilanganda beriladi.</p>
 <p role="status">{msg}</p>
 {data.events.map(i=>{
 const live=!i.settled&&i.closes>data.clock
 const canPlay=!staff&&live&&!i.finished&&i.started!==0&&(!i.started||i.started+i.duration>data.clock)&&(i.kind!=='duel'||i.players===1||i.started)
 return <article key={i.id}><h3>{i.title}</h3>
 <small>{i.players} ishtirokchi · {i.duration} soniya · {live?'Yakun':'Tugagan'} {time(i.closes)}</small>
 {i.finished&&<p>Ball · {i.score} {i.prize>0?' · +'+i.prize+' Coin':''}</p>}
 {i.started===0&&live&&<><p>Raqib kutilmoqda…</p><button onClick={()=>act('cancel',{id:i.id})}>Bekor qilish</button></>}
 {!!canPlay&&<button disabled={busy} onClick={()=>act('start',{id:i.id})}>{i.started?'Davom ettirish':'Boshlash'}</button>}
 <button onClick={()=>act('board',{id:i.id})}>Natijalar</button>
 {board?.id===i.id&&(board.items.length?<ol>{board.items.map((x,n)=><li key={n}>{x.me?'Siz':x.name} · {x.score} ball · {x.elapsed}s {x.prize>0&&'★'}</li>)}</ol>:<p>Hali hech kim yakunlamadi.</p>)}</article>})}</>
}
function Round({game,msg,busy,send,close}){
 const [left,tick]=useState(game.seconds)
 useEffect(()=>{const id=setInterval(()=>tick(Math.max(0,Math.ceil((game.end-Date.now())/1000))),300);return()=>clearInterval(id)},[])
 return <form onSubmit={e=>{e.preventDefault();send('finish',{id:game.id,answers:Object.values(fields(e.currentTarget))})}}>
 <h3>{game.title}</h3><b className="countdown">{left?left+' soniya':'Vaqt tugadi'}</b>
 <p>Kodning chiqish natijasini yoki qisqa javobni kiriting. Katta-kichik harflarga e’tibor bering. Chiqib ketsangiz vaqt davom etadi.</p>
 {game.questions.map((q,i)=><label key={i}>{i+1}. {q}<input autoComplete="off" autoCapitalize="off" name={'q'+i} maxLength={600}/></label>)}
 {msg&&<p role="alert">{msg}</p>}
 {left?<button disabled={busy}>Javoblarni topshirish</button>:<button type="button" onClick={close}>Ro‘yxatga qaytish</button>}</form>
}
function Manage({d,load}){
 const [msg,say]=useState('')
 return <><p>{['ai','github','telegram'].map(k=>k.toUpperCase()+' '+(d[k]?'sozlangan':'kalit yo‘q')).join(' · ')}</p>
 <p>SAIKO AI · {d.provider||"Ulanmagan"}</p><p>Bugun {d.calls} so‘rov · {d.tokens} token</p>
 <form onSubmit={async e=>{e.preventDefault();const v=fields(e.currentTarget);if(await load({daily:+v.daily,global_limit:+v.global_limit}))say('Limitlar saqlandi.')}}>
 <label>Bir o‘quvchiga kunlik so‘rov<input type="number" required name="daily" min="0" max="1000" defaultValue={d.daily}/></label>
 <label>Jami kunlik so‘rov<input type="number" required name="global_limit" min="0" max="1000" defaultValue={d.global_limit}/></label>
 <p>0 qo‘ysangiz AI o‘chadi. Har javob 600 tokengacha.</p><button>Limitni saqlash</button>{msg}</form></>
}
function Tutor({d}){
 const [answer,set]=useState(''),[busy,wait]=useState(false)
 if(!d.ai)return <p>SAIKO AI hali ulanmagan. Ustozga Profil → Ustoz orqali yozishingiz mumkin.</p>
 return <><p>Kuniga {d.daily} so‘rovgacha. Savol va kod {d.provider} xizmatiga yuboriladi. Parol yoki shaxsiy ma’lumot kiritmang.</p>
 <form onSubmit={async e=>{e.preventDefault();wait(true);set('');try{set((await api('tutor',fields(e.currentTarget))).answer)}catch(x){set(x.message)}finally{wait(false)}}}>
 <select name="level"><option>Boshlang‘ich</option><option>O‘rta</option><option>Ilg‘or</option></select>
 <textarea name="question" placeholder="Savol yoki kodingiz" maxLength={3200} required rows={6}/>
 <button disabled={busy}>{busy?'Tahlil qilinmoqda…':'Ustozdan so‘rash'}</button></form>{answer&&<pre>{answer}</pre>}</>
}
function Git({d,load}){
 const [items,set]=useState([]),[msg,say]=useState(githubResult==='error'?'GitHub tasdiqlanmadi.':''),[item,pick]=useState(null),[readme,read]=useState(''),[busy,wait]=useState(false)
 async function call(v){
  wait(true);say('')
  try{
   const r=await api('github',v)
   if(r.url)location.assign(r.url)
   else if(r.items){set(r.items);pick(null);if(!r.items.length)say('Ochiq repozitoriy topilmadi.')}
   else if(r.text)read(r.text)
   else await load()
  }catch(e){say(e.message)}finally{wait(false)}
 }
 return <>{d.login?<><p>Tasdiqlangan · @{d.login}</p><button onClick={()=>call({op:'unlink'})}>Uzish</button></>:d.github?<button onClick={()=>call({op:'connect'})}>GitHub hisobini ulash</button>:<p>OAuth sozlanmagan. Ochiq repozitoriylarni username orqali ko‘rishingiz mumkin.</p>}
 <form onSubmit={e=>{e.preventDefault();call(fields(e.currentTarget))}}><input name="login" defaultValue={d.login||''} required placeholder="GitHub username"/><button disabled={busy}>Repozitoriylarni ko‘rish</button></form>
 {items.map(i=><button key={i.name} onClick={()=>{pick(i);read('');say('')}}>{i.name}</button>)}
 {item&&<article key={item.url}><a href={item.url} target="_blank" rel="noreferrer">{item.name} ↗</a><p>{item.language} · {item.description}</p>
 <button onClick={()=>call({login:item.url.split('/')[3],repo:item.name})}>README.md</button>
 {readme&&<pre>{readme}</pre>}
 <details><summary>Portfolioga import qilish</summary>
 <p>Ochiq profil talab etiladi. Faqat o‘zingizga tegishli yoki hissa qo‘shgan loyihani joylang. Havola hamjamiyatda ko‘rinadi.</p>
 <form onSubmit={async e=>{e.preventDefault();const v=fields(e.currentTarget);wait(true);try{await api('community',{action:'post',repo:item.url,title:item.name,...v});say('Portfolioga joylandi.');pick(null)}catch(x){say(x.message)}finally{wait(false)}}}>
 <textarea required name="content" maxLength={2000} defaultValue={[item.language,item.description].filter(Boolean).join(' · ')}/><input name="demo" type="url" defaultValue={item.demo} placeholder="Live demo"/>
 <button disabled={busy}>E’lon qilish</button></form></details></article>}
 <p role="status">{busy?'Yuklanmoqda…':msg}</p></>
}
function Alerts({d,load}){
 const [msg,say]=useState(''),[url,set]=useState('')
 async function toggle(){
  try{
   if(!('serviceWorker' in navigator&&'PushManager' in window&&'Notification' in window)){say('Bu brauzerda push mavjud emas. Ilovani bosh ekranga o‘rnatib ko‘ring.');return}
   if(!d.channels.includes('web')&&await Notification.requestPermission()!=='granted'){say('Brauzer ruxsat bermadi.');return}
   const reg=await navigator.serviceWorker.ready
   const sub=await reg.pushManager.getSubscription()
   if(d.channels.includes('web')){if(sub)await sub.unsubscribe();await load({op:'webOff'});return}
   const key=Uint8Array.from(atob(d.publicKey.replace(/-/g,'+').replace(/_/g,'/')+'='),c=>c.charCodeAt(0))
   const current=sub||await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:key})
   if(await load({op:'web',subscription:current.toJSON()}))say('Push ulandi.')
  }catch(e){say('Push ulanmagan. Brauzer ruxsati va internetni tekshiring.')}
 }
 return <><button onClick={toggle}>Push {d.channels.includes('web')?'o‘chirish':'yoqish'}</button>
 <button onClick={()=>load({op:'test'})}>Sinov xabari</button>
 {d.telegram&&(d.channels.includes('telegram')?<button onClick={()=>load({op:'telegramOff'})}>Telegramni uzish</button>:<button onClick={async()=>set((await load({op:'telegram'}))?.url||'')}>Telegramga ruxsat berish</button>)}
 {url&&!d.channels.includes('telegram')&&<p><a href={url} target="_blank" rel="noreferrer">Botni oching va Start bosing</a><button onClick={()=>load({op:'confirm'})}>Tasdiqlash</button></p>}
 <p role="status">{msg}</p>
 <button onClick={()=>load()}>Yangilash</button>
 {d.alerts.some(i=>!i.seen)&&<button onClick={()=>load({op:'read',id:d.alerts[0].id})}>O‘qildi deb belgilash</button>}
 {!d.alerts.length&&<p>Yangi bildirishnomalar yo‘q.</p>}
 {d.alerts.map(i=><article key={i.id}><small>{time(i.created)}</small><p>{!i.seen&&'🔵 '}{i.message}</p></article>)}</>
}
const projects=[
 ['Portfolio','Uchta loyiha, aloqa va mobil menyu','Shaxsiy sayt'],
 ['Internet do‘kon','Katalog, narx filtri va jami summani hisoblaydigan savat','Ishlaydigan buyurtma shakli'],
 ['Restoran','Kategoriya, menyu va vaqt tanlash','Stol band qilish sahifasi'],
 ['Yangiliklar','Qidiruv, sana va filtr','Maqolalar katalogi'],
 ['Ta’lim platformasi','Darslar, test va progress','O‘quvchi kabineti'],
 ['Telegram bot','Buyruqlar, menyu va takroriy so‘rov nazorati','Ma’lumot beruvchi bot'],
 ['Blog','Post qo‘shish, tahrirlash va qidirish','Maqolalar sayti'],
 ['Ijtimoiy tarmoq','Profil, post va izoh','Sinov hamjamiyati'],
 ['Admin panel','Grafik, filtr va eksport','Hisobot paneli'],
 ['CRM','Mijozlar, bosqichlar va eslatma','Savdo jarayoni boshqaruvi'],
 ['Full Stack','API, baza, ruxsatlar va avtomatik testlar','Ishlaydigan veb ilova']]
function Projects(){
 return <><p>Har bir loyiha 100 ball. Funksiyalar 50, telefonda qulaylik 20, xatolarni boshqarish 20, README va namoyish 10 ball.</p>
 {projects.map(([title,task,result])=><details key={title}><summary>{title}</summary><p>{task} bo‘lsin. Natija — {result.toLowerCase()}. Kamida 3 ta sinov holatini README fayliga yozing.</p></details>)}
 <p>Tayyor loyihani Profil → Hamjamiyat orqali joylang.</p></>
}
export function PracticeBattle(){
 const [flags,set]=useState(),[game,play]=useState(),[msg,say]=useState(''),[busy,wait]=useState(false)
 useEffect(()=>{api('practice-battle').then(set).catch(e=>say(e.message))},[])
 async function send(op,d){
  wait(true);say('')
  try{
   const r=await api('practice-battle',{op,...d})
   if(op==='start')play({...r,end:Date.now()+r.seconds*1000})
   else{play(null);say('Natijangiz · '+r.score+' / 5')}
  }catch(e){say(e.message)}finally{wait(false)}
 }
 return <main className="verify-page lab"><section className="grad tools">
 <a href="/">SAIKO EDU</a><h1>Coding Battle</h1>
 {game?<Round game={game} busy={busy} send={send} msg={msg} close={()=>play(null)}/>:<>
 <p>5 savol · 3 daqiqa · Mustaqil mashq</p>
 <p role="status">{msg}</p>
 <div className="lab-menu">{flags?.categories.map(c=><button disabled={busy} key={c} onClick={()=>send('start',{category:c})}>{c}</button>)}</div>
 <p>Mashqda Coin berilmaydi. Duel va turnirlar o‘quvchi kabinetida.</p>
 <a className="grad-link" href="/login">Kabinetga kirish</a></>}
 </section></main>
}

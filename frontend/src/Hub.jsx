import {Display} from './Display'
import {useState,useEffect} from 'react'
import {FiGithub,FiBell,FiSettings,FiLayers} from 'react-icons/fi'
import {Control} from './Control'
import {api} from './api'
import './hub.css'
const fields=f=>Object.fromEntries(new FormData(f))
const time=t=>new Date(t*1000).toLocaleString('uz-UZ',{timeZone:'Asia/Tashkent'})
const githubResult=new URLSearchParams(location.search).get('github')
export default function Hub({staff=false,unread=0,refresh}){
 const [page,open]=useState(!staff&&githubResult?'GitHub':''),[data,set]=useState(null),[error,err]=useState('')
 const pages=staff?[['Sozlamalar',FiSettings]]:[['GitHub',FiGithub],['Xabarlar',FiBell],['Loyihalar',FiLayers]]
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
 useEffect(()=>{if(page&&page!=='Loyihalar')load()},[page])
 return <div className="lab">
 <div className={staff?"lab-menu":"lab-menu quick-three"}>{pages.map(([k,Icon])=><button aria-pressed={page===k} key={k} onClick={()=>{err('');open(k===page?'':k)}}><Icon/><span>{k}</span>{k==='Xabarlar'&&unread>0&&<b>{unread}</b>}</button>)}</div>
 {page&&<section className="grad tools"><h2>{page}</h2>{error&&<p role="alert">{error}</p>}
 {page==='Loyihalar'?<Projects/>:!data?(!error&&<div role="status" className="skeleton">Yuklanmoqda…</div>):staff?<Manage d={data} load={load}/>:page==='GitHub'?<Git d={data} load={load}/>:<Alerts d={data} load={load}/>}
 </section>}</div>
}
function Manage({d}){
 return <><p>GitHub OAuth · {d.github?'Sozlangan':'Kalit kiritilmagan'}</p><p>Telegram · {d.telegram?'Sozlangan':'Kalit kiritilmagan'}</p><Display/><Control/></>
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

import {useState,useEffect} from 'react'
import {api} from './api'
import Channel from './Channel'
import './studioPlus.css'

const labels={store:'Do‘kon va inventar',missions:'Missiyalar',medals:'Medallar',video:'Video muqova',race:'Haftalik bellashuv',channel:'Yangiliklar'}
const groups={bg:'Fon',frame:'Ramka',name:'Username',pin:'Bezak'}
export function StudioAdmin(){
 const [flags,set]=useState({}),[error,err]=useState(''),[busy,wait]=useState(false)
 async function load(body){
  wait(true);err('')
  try{set(await api('admin/studio',body))}catch(e){err(e.message)}finally{wait(false)}
 }
 useEffect(()=>{load()},[])
 return <section className="grad tools plus"><h2>Platforma sozlamalari</h2>
 <div className="plusGrid">{Object.entries(flags).map(([feature,on])=>
 <button key={feature} disabled={busy} aria-pressed={on} onClick={()=>load({feature,on:!on})}>{labels[feature]} · {on?'Yoqilgan':'O‘chiq'}</button>)}</div>
 {error&&<p role="alert">{error}</p>}
 {flags.channel&&<Channel staff/>}</section>
}
export function Cover({x,member,path}){
 const [failed,set]=useState(false)
 const clip=x.outfit?.clip
 const motion=!matchMedia('(prefers-reduced-motion: reduce)').matches&&!navigator.connection?.saveData
 return <div className="skyline" data-skin={x.outfit?.bg}>
 {member&&clip&&!failed?<video key={clip} src={'/api/reels/'+clip+'/video'} autoPlay={motion} controls muted loop playsInline preload="metadata" onError={()=>set(true)} poster={x.cover?path:undefined}/>:
 x.cover&&!x.outfit?.bg?<img alt="" src={path}/>:<><span>SAIKO EDU</span><b aria-hidden="true">{'</>'}</b></>}</div>
}
export function Username({x}){
 return <span className="plusName" data-tone={x.outfit?.name}>@{x.handle} {x.outfit?.pin==='binary'?'⌘':x.outfit?.pin==='nova'?'✦':''}</span>
}
function Badges({items}){
 const [filter,set]=useState('')
 return <><label>Medallar · {items.filter(i=>i.value>=i.goal).length} / {items.length}
 <select value={filter} onChange={e=>set(e.target.value)}><option value="">Barcha darajalar</option>
 {[...new Set(items.map(i=>i.rarity))].map(r=><option key={r}>{r}</option>)}</select></label>
 <div className="plusGrid">{items.filter(i=>!filter||i.rarity===filter).map(i=>
 <article key={i.id} data-tier={i.rarity}>
 <div className="plusGem" aria-hidden="true">{['≡','✓','⌘','◷','◎','ϟ','▤','↗','✧','♛'][['lessons','tests','works','days','perfect','xp','study','claims','sections','wins'].indexOf(i.id.slice(0,-1))]}</div>
 <small>{i.rarity} · {i.value>=i.goal?'Olindi':'Yopiq'}</small><strong>{i.name}</strong>
 <span>{i.condition} · {Math.min(i.value,i.goal)}/{i.goal}</span>
 <progress value={Math.min(i.value,i.goal)} max={i.goal}/>
 <small>O‘quvchilarning {i.percent}% ida</small></article>)}</div></>
}
export function Studio({reload,refresh,x}){
 const [d,set]=useState(),[busy,wait]=useState(false),[message,say]=useState(''),[page,go]=useState('')
 async function load(body){
  wait(true);say('')
  try{
   if(body){await api('studio',body);reload();refresh?.();say('Saqlandi')}
   set(await api('studio'))
  }catch(e){say(e.message)}finally{wait(false)}
 }
 useEffect(()=>{load()},[])
 if(!d)return <p role="status">{message||'Yutuqlar yuklanmoqda…'}{message&&<button onClick={()=>load()}>Qayta urinish</button>}</p>
 const tabs=[['missions','Maqsadlar',d.flags.missions||d.flags.race],['medals','Medallar',d.flags.medals],['store','Do‘kon',d.flags.store],['bag','Inventar',d.flags.store||d.flags.video]].filter(t=>t[2])
 const active=page||tabs[0]?.[0]
 return <div className="plus">
 <div className="plusHead"><b>{d.xp} XP</b><strong>{d.coins} Coin</strong></div>
 <div className="plusTabs">{tabs.map(([id,name])=><button key={id} aria-pressed={id===active} onClick={()=>go(id)}>{name}</button>)}</div>
 {message&&<p role="status">{message}</p>}
 {active==='missions'&&<>
 {d.missions.map(t=><article key={t.id}><strong>{t.label} · {t.value}/{t.goal}</strong>
 <progress value={Math.min(t.value,t.goal)} max={t.goal}/>
 <button disabled={busy||t.claimed||t.value<t.goal} onClick={()=>load({action:'claim',id:t.id,start:t.start})}>{t.claimed?'Olindi':'+'+t.bonus+' Coin va XP'}</button></article>)}
 {d.flags.race&&<details><summary>Haftalik amaliy ishlar kubogi</summary>
 <p>Qabul qilingan ishlar uchun eng ko‘p Coin to‘plang. Tenglikda oxirgi ballni oldin olgan yutadi. G‘olib keyingi hafta 50 Coin, XP va maxfiy medalni olishi mumkin.</p>
 {['current','previous'].map(k=><div key={k}><h4>{k==='current'?'Bu hafta':'O‘tgan hafta'}</h4>
 {d.race[k].length===0?'Hali natija yo‘q':d.race[k].map((r,n)=><p key={n}>#{n+1} {r.me?'Siz':r.handle?'@'+r.handle:'Yopiq profil'} · {r.score}</p>)}</div>)}</details>}</>}
 {active==='medals'&&<Badges items={d.medals}/>}
 {active==='bag'&&d.flags.video&&<label>Video muqova · faqat a’zolar ko‘radi
 <select disabled={busy} value={x.outfit?.clip||''} onChange={e=>load({action:'cover',clip:Number(e.target.value)||null})}><option value="">Rasm yoki gradient</option>
 {d.clips.map(c=><option key={c.id} value={c.id}>{c.caption||'Klip #'+c.id}</option>)}</select>{!d.clips.length&&<small>Avval Reels bo‘limiga o‘z klipingizni joylang.</small>}</label>}
 {['store','bag'].includes(active)&&<>
 {active==='bag'&&!d.items.some(i=>i.owned)&&<p>Inventar hozircha bo‘sh.</p>}
 <div className="plusGrid">{d.items.filter(i=>active==='store'||i.owned).map(i=>
 <article key={i.sku}><div className="sample" data-skin={i.sku} data-tone={i.sku} data-frame={i.sku}>{i.slot==='name'?'@'+(x.handle||'saiko'):i.sku==='binary'?'⌘':i.sku==='nova'?'✦':'</>'}</div>
 <small>{groups[i.slot]}</small><strong>{i.name}</strong>
 <button disabled={busy||(!i.owned&&i.price>d.coins)} onClick={()=>{
 if(!i.owned&&!confirm(i.name+' · '+i.price+' Coin sarflaysizmi?'))return
 load({action:!i.owned?'buy':i.active?'remove':'wear',sku:i.sku})
 }}>{!i.owned?i.price+' Coin':i.active?'Yechish':'Qo‘llash'}</button></article>)}</div></>}
 </div>
}

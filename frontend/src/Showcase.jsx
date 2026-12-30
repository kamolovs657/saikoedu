import WorkShelf from './WorkShelf'
import {lazy,Suspense} from 'react'
const Ornament=lazy(()=>import('./Ornament'))
import {Crown,Phoenix,MedalArt} from './MedalLab'
import {useEffect,useState,useRef} from 'react'
import {Banner,Portrait} from './AtelierArt'
const Market=lazy(()=>import('./Market'))
import {FiLock,FiShoppingBag,FiChevronRight} from 'react-icons/fi'
import {api,prepare} from './api'
import './showcase.css'

const tiers=['Nihol','Uchqun','Marvarid','Zumrad','Samoviy','Abadiy']
const hues=['#bcdfed','#72f2bf','#76baff','#c098ff','#ffab76','#ffdf83']
export const colors=['#92caff','#a4a3ff','#db97ff','#ff91c6','#ff9693','#ffb576','#ffdc86','#c9ef78','#79edb3','#5eeadc','#77e3ff','#ecefff']
const backgrounds=['','linear-gradient(125deg,#17142e,var(--tone),#251a52)','radial-gradient(ellipse at 70% 130%,var(--tone),#452177 38%,#090c21 72%)','repeating-radial-gradient(circle at 80% 115%,#12182d 0 12px,var(--tone) 13px 14px)','repeating-linear-gradient(130deg,#0d1023 0 25px,#233354 25px 48px,var(--tone) 48px 50px)','radial-gradient(circle at 77% 45%,var(--tone) 0 28px,transparent 29px),linear-gradient(#190e36,#ca5573)','conic-gradient(from 225deg at 75% 105%,#111836,var(--tone),#251647,#111836)','radial-gradient(ellipse at 10% 0%,var(--tone),transparent 55%),radial-gradient(ellipse at 90% 100%,#ab59fb,#131127 68%)','repeating-linear-gradient(0deg,#101724 0 3px,transparent 3px 5px),linear-gradient(90deg,#31344f,var(--tone))','linear-gradient(35deg,#101326 45%,var(--tone) 45% 48%,#373769 48% 56%,#14172e 56%)']
const styles=['Asl','Ipak','Shafaq','Orbita','Chiziqlar','Quyosh','Prizma','Tuman','Neon','Qirra']
const rings=['Oddiy','Nur','Egizak','Puls','Nuqta','Kristall']

export const profileThemes=[['Osmon',1,1,'#92caff'],['Zumrad',6,2,'#5eeadc'],['Shafaq',5,5,'#ff9693']]

export default function Showcase({who='self',name,avatar,children,design=0,preview=null,onEquip,compactBanner=false}){
 const [card,set]=useState(null),[draft,change]=useState(null),[files,upload]=useState({})
 const [error,say]=useState(''),[busy,wait]=useState(false),[focus,select]=useState(null)
 const [shop,openShop]=useState(false)
 const own=!preview&&who==='self', path='showcase/'+who
 useEffect(()=>{
  if(preview)return
  let active=true
  api(path).then(v=>{if(active)set(v)}).catch(e=>{if(active)say(e.message)})
  return ()=>{active=false}
 },[path,!!preview])
 const opened=useRef(0),panel=useRef(null)
 useEffect(()=>{
  if(!design||!card||!own||opened.current===design)return
  opened.current=design
  if(!draft){change(card);select(null)}
  panel.current?.scrollIntoView({block:'start'})
 },[design,card,own,draft])
 const c=preview||draft||card
 if(!c)return <>{children}{error&&<p role="alert">{error}</p>}</>
 const extra=c.catalog[focus]
 const src=k=>c[k]?'/api/'+path+'/'+k+'?v='+c.revision:''
 const admin=c.identity||{}
 const image=k=>admin[k]?'/api/'+path+'/'+k+'?v='+admin.revision:''
 const displayName=c.creator?'Kamolov Saidbek':name
 const tone={gold:'#ffdb8b',ice:'#91ddff',jade:'#72f2cf',violet:'#d6a4ff'}[admin.theme]
 const nameColor={white:'#fff',sky:'#7cd4ff',pink:'#ff9fce',mint:'#83eaba'}[admin.tone]||tone
 const portrait=avatar||image('avatar')||src('portrait')
 const all=Object.keys(c.catalog).map(Number).sort((a,b)=>Number(b===76)-Number(a===76)||Number(c.unlocked.includes(b))-Number(c.unlocked.includes(a))||a-b)
 const showing=draft?all:c.pins
 const patch=v=>change({...c,...v})
 const title=c.creator?'Yaratuvchi':tiers[c.tier]
 async function save(){
  const body=new FormData()
  for(const k of ['color','ring','banner','title','bio','specialty','goal','revision'])body.set(k,c[k])
  body.set('effect',c.effect||'gold')
  for(const i of c.pins)body.append('pins',i)
  for(const [k,v] of Object.entries(files))v?body.set(k,v):body.set('clear_'+k,'1')
  wait(true);say('')
  try{set(await api(path,body));change(null);upload({});select(null)}
  catch(e){say(e.message)}finally{wait(false)}
 }
 function toggle(i){
  if(c.pins.includes(i))patch({pins:c.pins.filter(x=>x!==i)})
  else if(c.pins.length<6)patch({pins:[...c.pins,i]})
 }
 const look=c.equipped||{}
 const cover=image('cover')&&!c.banner?<img className="ml-cover" src={image('cover')} alt="Muqova"/>:c.banner===0&&children?children:<div className="sk-banner" style={{background:backgrounds[c.banner||2]}}/>
 const customFrame=c.frame?<img className="sk-overlay" alt="" src={src('frame')}/>:null
 function updateLook(equipped){
  const update=old=>old?{...old,equipped,ornament:equipped.ornament}:old
  set(update);change(update);onEquip?.(equipped)
 }
 return <div ref={panel} className="sk" data-art={!!(look.frame||look.avatar||look.banner)}
  data-effect={c.effect||'gold'} data-premium={!!c.premium} style={{'--tone':c.revision||draft?c.color:tone||c.color}}>
 {look.banner?<Banner id={look.banner} key={look.banner} still={c.effect==='still'||shop||(compactBanner&&!draft)}/>:cover}
 <div className="sk-line">
 <div className="sk-avatar" data-framed={!!look.frame} data-ring={look.frame?0:c.ring||({orbit:1,double:2}[admin.frame]||0)}>
 <Portrait look={look} src={portrait} name={displayName}>{customFrame}</Portrait></div>
 <div><strong style={{color:nameColor}}>{displayName}</strong>{c.premium&&<small className="sc-star">★ PREMIUM</small>}<br/><span>{c.creator?'✦ ':''}{title} · {c.total} medal · {c.reputation||0} obro‘ · {c.coins} Coin jami</span></div></div>
 {c.ornament&&<Suspense fallback={null}><Ornament id={c.ornament}/></Suspense>}
 {own&&<>
 <button type="button" className="atelier-open" onPointerEnter={()=>prepare('market')} onFocus={()=>prepare('market')} onClick={()=>openShop(true)}>
   <FiShoppingBag/><span><b>Profil do‘koni</b><small>Ramka, avatar va video-banner</small></span><FiChevronRight/>
 </button>
 {shop&&<Suspense fallback={<p role="status">Do‘kon yuklanmoqda…</p>}>
  <Market onClose={()=>openShop(false)} onChange={updateLook} name={displayName} photo={portrait}
   cover={cover} originalFrame={customFrame} still={c.effect==='still'}/>
 </Suspense>}
 </>}
 {admin.handle&&<small>@{admin.handle}</small>}
 {admin.bio&&<p>{admin.bio}</p>}
 {admin.skills&&<div className="ml-links">{admin.skills.split(/[,;]+/).filter(x=>x.trim()).map((x,i)=><span key={i}>{x.trim()}</span>)}</div>}
 {c.creator&&<div className="ml-links">{[['github','GitHub'],['website','Portfolio']].map(([key,label])=>/^https:\/\//i.test(admin[key]||'')?<a key={key} href={admin[key]} rel="noopener noreferrer" target="_blank">{label} ↗</a>:null)}</div>}
 {c.birth_date&&<p>Tug‘ilgan sana · <time dateTime={c.birth_date}>{c.birth_date.split('-').reverse().join('.')}</time></p>}
 {c.specialty&&<p><b>Yo‘nalish</b> · {c.specialty}</p>}
 {c.goal&&<p><b>Hozirgi maqsad</b> · {c.goal}</p>}
 {c.creator&&<Crown/>}
 {!preview&&!draft&&<WorkShelf own={own} path={path} card={c} update={set}/>}
 {c.title&&<p>{c.title}</p>}{c.creator&&c.bio&&<p>{c.bio}</p>}
 {draft&&<fieldset className="profile-themes" disabled={busy}>
 <legend>{c.premium?'Premium':'Standart'} · Profil dizayni</legend>
 {(look.frame||look.banner)&&<small>Do‘kondan o‘rnatilgan ramka yoki banner ustun turadi. Asl dizaynni ko‘rish uchun uni inventardan yeching.</small>}
 <div>{profileThemes.map(([n,banner,ring,color])=>
 <button key={n} type="button" aria-pressed={c.banner===banner&&c.ring===ring&&c.color===color} onClick={()=>patch({banner,ring,color})}>
 <span style={{background:backgrounds[banner],'--tone':color}}/>{n}</button>)}</div>
 {c.premium?<label>Premium effekti<select value={c.effect||'gold'} onChange={e=>patch({effect:e.target.value})}><option value="gold">Oltin nur</option><option value="aurora">Qutb yog‘dusi</option><option value="ocean">Okean</option><option value="still">Animatsiyasiz</option></select></label>:<small>Standartda rang, fon, ramka va medallarni o‘zgartiring. Premium bilan qo‘shimcha animatsiyalar ochiladi.</small>}
 <button type="button" onClick={save}>{busy?'Saqlanmoqda…':'Dizaynni saqlash'}</button>
 </fieldset>}
 <div className="sk-grid" data-edit={!!draft}>{showing.map(i=>{
  const medal=c.catalog[i]
  if(!medal)return null
  const locked=!c.unlocked.includes(i)
  return <button type="button" key={i} title={medal.name} aria-label={medal.name} aria-pressed={draft?c.pins.includes(i):focus===i}
   className={i===76?'ml-legend':''} data-glow={medal.level>=4&&!locked} style={{'--metal':hues[Math.min(5,medal.level)],boxShadow:locked?'none':'0 0 '+(4+medal.level*2+(medal.percent||0)/10)+'px var(--metal)'}} onClick={()=>select(i)}>
   {locked?<FiLock/>:i===76?<Phoenix/>:<MedalArt item={medal}/>}</button>
 })}</div>
 {extra&&<div className="sk-info">{extra.id!==76&&<MedalArt key={extra.id} item={extra} burst/>}<b>{extra.name} · {extra.constellation} · +{extra.reputation} obro‘</b>
 <div>{extra.condition}</div>
 {focus!==76&&<small>{extra.track}{preview?(" · "+extra.rarity):<> · {extra.percent}% o‘quvchi olgan</>}</small>}
 {draft&&focus!==76&&(c.unlocked.includes(focus)?<button type="button" disabled={!c.pins.includes(focus)&&c.pins.length>=6} onClick={()=>toggle(focus)}>{c.pins.includes(focus)?'Olib tashlash':c.pins.length>=6?'Avval joy bo‘shating':'Profilga qo‘shish'}</button>:<small>Asosiy → Medal orqali kod topshiring.</small>)}</div>}
 {c.creator&&!draft&&<details><summary>Barcha medallar · {all.length}</summary>
 <div className="ml-links">{all.map(i=><button type="button" key={i} onClick={()=>select(i)}>{c.catalog[i].name}</button>)}</div>
 {extra&&<p>{extra.name} · {extra.condition}</p>}</details>}
 {own&&!draft&&<button type="button" onClick={()=>{change(card);select(null);panel.current?.scrollIntoView({block:'start'})}}>Dizayn, ramka va medallar</button>}
 {draft&&<fieldset disabled={busy}>
 <small>{c.pins.length}/6 medal · tanlash uchun medalni bosing</small>
 <label>Yo‘nalish<input maxLength={48} placeholder="Frontend · React" value={c.specialty} onChange={e=>patch({specialty:e.target.value})}/></label>
 <label>Hozirgi maqsad<input maxLength={110} placeholder="Birinchi mobil ilovamni yaratish" value={c.goal} onChange={e=>patch({goal:e.target.value})}/></label>
 <label>Shaxsiy status<input maxLength={28} value={c.title} placeholder="Masalan, Kod ustasi" onChange={e=>patch({title:e.target.value})}/></label>
 {c.creator&&<label>O‘quvchilarga ko‘rinadigan bio<textarea maxLength={200} value={c.bio} onChange={e=>patch({bio:e.target.value})}/></label>}
 <div className="sk-colors">{colors.map(color=><button type="button" key={color} style={{background:color}} aria-label={color} aria-pressed={color===c.color} onClick={()=>patch({color})}/>)}<input type="color" aria-label="Boshqa rang" value={c.color} onChange={e=>patch({color:e.target.value})}/></div>
 {[[styles,'banner','Banner'],[rings,'ring','Ramka']].map(([list,k,label])=><label key={k}>{label}<select value={c[k]} onChange={e=>patch({[k]:+e.target.value})}>{list.map((v,i)=><option key={v} value={i}>{v}</option>)}</select></label>)}
 {(c.creator&&!admin.avatar?['portrait','frame']:['frame']).map(k=><div key={k}><label>{k==='frame'?'Ramka · oq fon olib tashlanadi':'Ochiq profil rasmi'}<input type="file" accept="image/png,image/jpeg,image/webp" onChange={e=>{
 const f=e.target.files[0];if(!f)return
 if(f.size>3*1024*1024){say('Rasm 3 MB dan kichik bo‘lsin');e.target.value='';return}
 say('');upload({...files,[k]:f})
 }}/></label>{(c[k]||files[k])&&<button type="button" onClick={()=>upload({...files,[k]:null})}>O‘chirish</button>}{files[k]===null&&<small>Saqlaganda o‘chadi</small>}</div>)}
 <small>PNG, JPG yoki WebP · 3 MB. Rasm saqlangach yangilanadi.</small>
 <div><button type="button" onClick={save}>{busy?'Saqlanmoqda…':'Saqlash'}</button> <button type="button" onClick={()=>{change(null);upload({});say('');select(null)}}>Bekor qilish</button></div>
 </fieldset>}
 {error&&<p role="alert">{error}</p>}
 </div>
}

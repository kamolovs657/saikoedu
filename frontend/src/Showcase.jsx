import {useEffect,useState} from 'react'
import {FiAward,FiLock,FiStar,FiZap,FiFeather,FiSun,FiTarget,FiCompass,FiHexagon,FiLayers,FiGlobe,FiShield,FiTrendingUp} from 'react-icons/fi'
import {api} from './api'
import './showcase.css'

const badges=[FiFeather,FiCompass,FiTarget,FiZap,FiLayers,FiTrendingUp,FiShield,FiStar,FiGlobe,FiSun,FiHexagon,FiAward]
const names=['Ilk qadam','Izlovchi','Nishon','Uchqun','Bunyodkor','Yuksalish','Himoyachi','Yulduz','Kashfiyotchi','Quyosh','Kristall','Afsona']
const tiers=['Nihol','Uchqun','Marvarid','Zumrad','Samoviy','Abadiy']
const hues=['#bcdfed','#72f2bf','#76baff','#c098ff','#ffab76','#ffdf83']
export const colors=['#92caff','#a4a3ff','#db97ff','#ff91c6','#ff9693','#ffb576','#ffdc86','#c9ef78','#79edb3','#5eeadc','#77e3ff','#ecefff']
const backgrounds=['','linear-gradient(125deg,#17142e,var(--tone),#251a52)','radial-gradient(ellipse at 70% 130%,var(--tone),#452177 38%,#090c21 72%)','repeating-radial-gradient(circle at 80% 115%,#12182d 0 12px,var(--tone) 13px 14px)','repeating-linear-gradient(130deg,#0d1023 0 25px,#233354 25px 48px,var(--tone) 48px 50px)','radial-gradient(circle at 77% 45%,var(--tone) 0 28px,transparent 29px),linear-gradient(#190e36,#ca5573)','conic-gradient(from 225deg at 75% 105%,#111836,var(--tone),#251647,#111836)','radial-gradient(ellipse at 10% 0%,var(--tone),transparent 55%),radial-gradient(ellipse at 90% 100%,#ab59fb,#131127 68%)','repeating-linear-gradient(0deg,#101724 0 3px,transparent 3px 5px),linear-gradient(90deg,#31344f,var(--tone))','linear-gradient(35deg,#101326 45%,var(--tone) 45% 48%,#373769 48% 56%,#14172e 56%)']
const styles=['Asl','Ipak','Shafaq','Orbita','Chiziqlar','Quyosh','Prizma','Tuman','Neon','Qirra']
const rings=['Oddiy','Nur','Egizak','Puls','Nuqta','Kristall']

export default function Showcase({who='self',name,avatar,children}){
 const [card,set]=useState(null),[draft,change]=useState(null),[files,upload]=useState({})
 const [error,say]=useState(''),[busy,wait]=useState(false),[focus,select]=useState(null)
 const own=who==='self', path='showcase/'+who
 useEffect(()=>{
  let active=true
  api(path).then(v=>{if(active)set(v)}).catch(e=>{if(active)say(e.message)})
  return ()=>{active=false}
 },[path])
 const c=draft||card
 if(!c)return <>{children}{error&&<p role="alert">{error}</p>}</>
 const extra=c.catalog[focus]
 const rate=extra?extra.percent:c.rates[focus]
 const patch=v=>change({...c,...v})
 const src=k=>c[k]?'/api/'+path+'/'+k+'?v='+c.revision:''
 const title=c.creator?'Yaratuvchi':tiers[c.tier]
 async function save(){
  const body=new FormData()
  for(const k of ['color','ring','banner','title','bio','revision'])body.set(k,c[k])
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
 return <div className="sk" style={{'--tone':c.color}}>
 {c.banner===0&&children?children:<div className="sk-banner" style={{background:backgrounds[c.banner||2]}}/>}
 <div className="sk-line">
 <div className="sk-avatar" data-ring={c.ring}>
 {avatar||src('portrait')?<img src={avatar||src('portrait')} alt=""/>:(name||'S')[0]}
 {c.frame&&<img className="sk-overlay" alt="" src={src('frame')}/>}</div>
 <div><strong>{c.creator?'SAIKO':name}</strong><br/><span>{c.creator?'✦ ':''}{title} · {c.coins} Coin</span></div></div>
 {c.title&&<p>{c.title}</p>}{c.creator&&c.bio&&<p>{c.bio}</p>}
 <div className="sk-grid" data-edit={!!draft}>{(draft?names.map((_,i)=>i).concat(Object.keys(c.catalog).map(Number)):c.pins).map(i=>{
  const medal=c.catalog[i], label=medal?.name||names[i]
  const Icon=badges[medal?Math.floor((i-12)/7):i],tier=i===75?5:medal?Math.min(5,(i-12)%7):Math.floor(i/2),locked=!c.unlocked.includes(i)
  return <button type="button" key={i} title={label} aria-label={label} aria-pressed={draft?c.pins.includes(i):focus===i}
   data-glow={tier>=4&&!locked} style={{'--metal':hues[tier]}} onClick={()=>select(i)}>
   {locked?<FiLock/>:<Icon/>}</button>
 })}</div>
 {focus!==null&&<div className="sk-info"><b>{extra?.name||names[focus]} · {extra?.rarity||tiers[Math.floor(focus/2)]}</b>
 <div>{extra?extra.condition+' · '+extra.goal:c.goals[focus]+' Coin yig‘ish'} · {rate===null?'Statistika yo‘q':rate+'% o‘quvchi olgan'}</div>
 {draft&&(c.unlocked.includes(focus)?<button type="button" disabled={!c.pins.includes(focus)&&c.pins.length>=6} onClick={()=>toggle(focus)}>{c.pins.includes(focus)?'Olib tashlash':c.pins.length>=6?'Avval joy bo‘shating':'Profilga qo‘shish'}</button>:<small>{extra?'Hali ochilmagan':'Yana '+(c.goals[focus]-c.earned)+' Coin kerak'}</small>)}</div>}
 {own&&!draft&&<button type="button" onClick={()=>{change(card);select(null)}}>Bezaklar va medallar</button>}
 {draft&&<fieldset disabled={busy}>
 <small>{c.pins.length}/6 medal · tanlash uchun medalni bosing</small>
 <label>Shaxsiy status<input maxLength={28} value={c.title} placeholder="Masalan, Kod ustasi" onChange={e=>patch({title:e.target.value})}/></label>
 {c.creator&&<label>O‘quvchilarga ko‘rinadigan bio<textarea maxLength={200} value={c.bio} onChange={e=>patch({bio:e.target.value})}/></label>}
 <div className="sk-colors">{colors.map(color=><button type="button" key={color} style={{background:color}} aria-label={color} aria-pressed={color===c.color} onClick={()=>patch({color})}/>)}<input type="color" aria-label="Boshqa rang" value={c.color} onChange={e=>patch({color:e.target.value})}/></div>
 {[[styles,'banner','Banner'],[rings,'ring','Ramka']].map(([list,k,label])=><label key={k}>{label}<select value={c[k]} onChange={e=>patch({[k]:+e.target.value})}>{list.map((v,i)=><option key={v} value={i}>{v}</option>)}</select></label>)}
 {(c.creator?['portrait','frame']:['frame']).map(k=><div key={k}><label>{k==='frame'?'Ramka · oq fon olib tashlanadi':'Ochiq profil rasmi'}<input type="file" accept="image/png,image/jpeg,image/webp" onChange={e=>{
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

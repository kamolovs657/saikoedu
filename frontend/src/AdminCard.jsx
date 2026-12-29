import MemberPortrait from './MemberPortrait'
import Showcase from './Showcase'
import {lazy,Suspense,useEffect,useRef,useState} from 'react'
import {Banner} from './AtelierArt'
import {FiChevronRight} from 'react-icons/fi'
const Market=lazy(()=>import('./Market'))
import {FiCamera,FiEdit3,FiX,FiCheck,FiGithub,FiGlobe,FiShield,FiImage,FiTrash2,FiChevronDown} from 'react-icons/fi'
import {api} from './api'
import './adminCard.css'

const themes={gold:['Samoviy oltin','#ffdb8b','#a9662d','#23192a'],ice:['Muzlik','#91ddff','#286ab0','#0b203d'],jade:['Zumrad','#72f2cf','#177360','#062d32'],violet:['Ametist','#d6a4ff','#813bbb','#221343']}
const tones={match:['Mavzuga mos',''],white:['Oq','#fff'],sky:['Moviy','#7cd4ff'],pink:['Marjon','#ff9fce'],mint:['Yalpiz','#83eaba']}
const frames={orbit:'Orbita',double:'Ikki halqa',quiet:'Sodda'}
const textFields=['name','handle','bio','skills','github','website','theme','frame','tone','revision']
const imgUrl=(card,k)=>card?.[k]?'/api/admin/card/'+k+'?v='+card.revision:''
const vars=card=>{const [,a,b,c]=themes[card?.theme]||themes.gold;return {'--ac':a,'--ash':b,'--base':c,'--tone':tones[card?.tone]?.[1]||a}}
const initial=name=>Array.from(name?.trim()||'S')[0].toUpperCase()

function Crest(){
 return <svg viewBox="0 0 32 28" width="24" height="21" fill="none" aria-hidden="true"><path d="M3 7l6.7 5.5L16 3l6.3 9.5L29 7l-4 14H7L3 7Z" fill="currentColor"/><path d="M8 25h16" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"/><path d="M16 10l3 5-3 3-3-3Z" fill="#382847"/></svg>
}
function Constellation(){
 return <svg className="ac-sky" viewBox="0 0 720 240" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
 <g fill="none" stroke="currentColor" strokeWidth=".7">
 {[75,96,118,155,198].map((r,i)=><ellipse key={r} cx="493" cy="98" rx={r*1.55} ry={r*.55} transform={'rotate('+(-27+i*6)+' 493 98)'} opacity={.68-i*.09}/>)}
 <circle cx="493" cy="98" r="63" opacity=".5"/><path d="M75 130l75-63 64 43 94-76 75 27 110 37 106-64 64 19" opacity=".32"/></g>
 {Array.from({length:70},(_,i)=><circle key={i} cx={(i*107+8)%720} cy={(i*i*13+57*i+11)%240} r={i%6===0?1.45:.7} fill="currentColor" opacity={.3+i%7*.1}/>)}
 <path d="M493 29Q497 93 552 98Q497 103 493 167Q489 103 434 98Q489 93 493 29Z" fill="currentColor" className="ac-star"/>
 <path d="M596 22l3 10 10 3-10 3-3 10-3-10-10-3 10-3Z" fill="white"/>
 </svg>
}
function Preview({card,owner,avatar,cover,ov,look}){
 const decorated=look.frame||look.avatar
 const skills=[...new Set(card.skills.split(/[,;]+/).map(s=>s.trim()).filter(Boolean))]
 return <div className="ac-preview">
 <div className="ac-land">{look.banner?<Banner key={look.banner} id={look.banner}/>:cover?<img src={cover} alt="Muqova"/>:<Constellation/>}
 <span className="ac-brand">SAIKO <b>EDU</b></span></div>
 <div className="ac-pad">
 <div className="ac-row">{decorated?
 <MemberPortrait person={{name:card.name,badge:{equipped:look}}} source={avatar} size={126}/>:
 <div className="ac-portrait" data-frame={card.frame}>
 <div>{avatar?<img src={avatar} alt="Profil rasmi"/>:initial(card.name)}</div>
 {owner&&<span><Crest/></span>}</div>}
 <div className="ac-badge">{owner?<Crest/>:<FiShield/>}{owner?'PHOENIX':'ADMIN'}</div></div>
 <h2>{card.name||'Admin'}</h2>
 <div className="ac-role">{card.handle&&<strong>@{card.handle}</strong>}<span>{owner?'Bosh admin':'Administrator'}</span></div>
 {card.bio&&<p>{card.bio}</p>}
 {skills.length>0&&<div className="ac-skills">{skills.map(s=><span key={s}>{s}</span>)}</div>}
 <div className="ac-links">{[['github','GitHub',FiGithub],['website','Portfolio',FiGlobe]].map(([id,label,Icon])=>/^https:\/\//i.test(card[id])?<a key={id} href={card[id]} target="_blank" rel="noopener noreferrer"><Icon/>{label} ↗</a>:null)}</div>
 {ov&&<div className="ac-stats">{[['O‘quvchi',ov.students],['Bugun faol',ov.active_today],['Tekshiruvda',ov.pending]].map(([label,n])=><div key={label}><b>{n}</b>{label}</div>)}</div>}
 </div></div>
}
function Choices({label,items,value,onChange,colors=false}){
 return <fieldset><legend>{label}</legend><div className="ac-options">{Object.entries(items).map(([k,v])=><button type="button" key={k} aria-pressed={k===value} onClick={()=>onChange(k)}>{colors&&<i style={{background:v[1]||'var(--ac)'}}/>}{colors?v[0]:v}</button>)}</div></fieldset>
}
function CardDialog({card,owner,ov,saved,close,onEquip}){
 const ref=useRef(null),urls=useRef({})
 const [draft,set]=useState(card),[editing,edit]=useState(false),[files,change]=useState({}),[busy,wait]=useState(false),[error,err]=useState('')
 const dirty=Object.keys(files).length>0||textFields.some(k=>draft[k]!==card[k])
 useEffect(()=>{
  const dialog=ref.current
  dialog.showModal()
  return ()=>{dialog.close();Object.values(urls.current).forEach(url=>URL.revokeObjectURL(url))}
 },[])
 function dismiss(){
  if(!busy&&(!dirty||confirm('Saqlanmagan o‘zgarishlardan voz kechasizmi?')))close()
 }
 function pick(kind,file){
  err('')
  if(file&&(!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>3*1024*1024))return err('JPG, PNG yoki WebP tanlang. Hajmi 3 MB gacha.')
  if(urls.current[kind])URL.revokeObjectURL(urls.current[kind])
  urls.current[kind]=file?URL.createObjectURL(file):''
  change(old=>({...old,[kind]:file}))
 }
 const source=k=>k in files?urls.current[k]:imgUrl(card,k)
 const patch=k=>v=>set(old=>({...old,[k]:v}))
 async function submit(e){
  e.preventDefault()
  if(busy||!dirty)return
  if(!draft.name.trim())return err('Ism kiriting.')
  if(Object.values(files).reduce((n,f)=>n+(f?.size||0),0)>4000000)return err('Ikki rasm hajmi jami 4 MB dan oshmasin. Rasmlarni alohida saqlashingiz ham mumkin.')
  const data=new FormData()
  textFields.forEach(k=>data.set(k,draft[k]))
  Object.entries(files).forEach(([k,v])=>v?data.set(k,v):data.set('clear_'+k,'1'))
  wait(true);err('')
  try{
   const result=await api('admin/card',data)
   saved(result);set(result);change({});edit(false);ref.current.scrollTop=0
  }catch(e){err(e.message)}finally{wait(false)}
 }
 return <dialog ref={ref} className="ac-dialog" style={vars(draft)} aria-labelledby="ac-title" onCancel={e=>{e.preventDefault();dismiss()}} onClick={e=>{if(e.target===ref.current)dismiss()}}>
 <div className="ac-shell"><div className="ac-toolbar"><b id="ac-title">{editing?'Profilni sozlash':'Mening profilim'}</b>
 <button type="button" onClick={dismiss} aria-label="Profilni yopish"><FiX/></button></div>
 <Preview card={draft} look={editing?{}:card.equipped||{}} owner={owner} avatar={source('avatar')} cover={source('cover')} ov={ov}/>
 {owner&&!editing&&<section style={{padding:16}}><b>Reytingdagi ochiq profil</b><Showcase onEquip={onEquip} compactBanner/></section>}
 {!editing?<div className="ac-foot"><button className="ac-primary" onClick={()=>edit(true)}><FiEdit3/>Profilni tahrirlash</button>
 <small><FiShield/> {owner?'Ism, rasm, muqova, bio, ko‘nikmalar va havolalar reytingda ko‘rinadi.':'Bu kartani faqat siz ko‘rasiz.'}</small></div>:
 <form onSubmit={submit}>{owner&&<small>Saqlangan profil reytingda barcha a’zolarga ko‘rinadi. Shaxsiy ma’lumot kiritmang.</small>}
 <fieldset disabled={busy} className="ac-form">
 <div className="ac-upload">{[['avatar','Rasm',FiCamera],['cover','Muqova',FiImage]].map(([k,label,Icon])=><div key={k}>
 <label><Icon/>{label}<input type="file" aria-label={label+' tanlash'} accept="image/jpeg,image/png,image/webp" onChange={e=>{const f=e.target.files?.[0];if(f)pick(k,f);e.target.value=''}}/></label>
 {source(k)&&<button type="button" onClick={()=>pick(k,null)} aria-label={label+'ni olib tashlash'}><FiTrash2/></button>}</div>)}</div>
 <small>JPG, PNG, WebP · 3 MB gacha. Rasm markazdan kesiladi.</small>
 <Choices label="Profil mavzusi" items={themes} colors value={draft.theme} onChange={patch('theme')}/>
 <Choices label="Ramka" items={frames} value={draft.frame} onChange={patch('frame')}/>
 <Choices label="Username rangi" items={tones} colors value={draft.tone} onChange={patch('tone')}/>
 {[
 ['name','Ism yoki taxallus',50,'Ismingiz'],['handle','Username',30,'saiko_dev'],['bio','Men haqimda',360,'Nimalar ustida ishlayapsiz?'],['skills','Ko‘nikmalar',140,'Python, React, UI dizayn'],['github','GitHub',300,'https://github.com/...'],['website','Portfolio',300,'https://...']
 ].map(([k,label,maxLength,placeholder])=>{
 const attrs={placeholder,maxLength,value:draft[k],onChange:e=>patch(k)(e.target.value)}
 return <label key={k}>{label}{k==='bio'?<textarea {...attrs} rows="3"/>:<input {...attrs} autoComplete="off" autoCapitalize={k==='name'?'words':'none'} type={['github','website'].includes(k)?'url':'text'} required={k==='name'} pattern={k==='handle'?'[a-zA-Z0-9_]{3,30}':k==='github'?'https://(www[.])?github[.]com/.*':k==='website'?'https://.+':undefined}/>}
 {k==='handle'&&<small>3–30 ta lotin harfi, raqam yoki _. Login o‘zgarmaydi.</small>}</label>
 })}
 </fieldset>
 <div className="ac-save">{error&&<p role="alert">{error}</p>}
 <button className="ac-primary" disabled={!dirty||busy}><FiCheck/>{busy?'Saqlanmoqda…':'Saqlash'}</button></div>
 </form>}
 </div></dialog>
}
export default function AdminCard({user,ov,card,setCard,say}){
 const [opened,open]=useState(false),[error,err]=useState('')
 async function load(show=false){
  try{setCard(await api('admin/card'));err('');if(show)open(true)}
  catch(e){err(e.message);if(show)say(e.message,true)}
 }
 useEffect(()=>{load()},[])
 const name=card?.name||user.name||'Admin'
 return <><button type="button" aria-label="Mening profilim" title="Mening profilim" className="ac-open" style={vars(card)} onClick={()=>card?open(true):load(true)}>
 {card?.equipped?.avatar||card?.equipped?.frame
  ?<MemberPortrait size={48} source={imgUrl(card,'avatar')} person={{name,badge:{equipped:card.equipped}}}/>
  :<span className="ac-thumb">{card?.avatar?<img src={imgUrl(card,'avatar')} alt=""/>:initial(name)}</span>}
 <span className="ac-nav"><b>{name}</b><small>{error?'Qayta urinish':'Profilim'} <FiChevronDown/></small></span></button>
 {opened&&card&&<CardDialog card={card} onEquip={equipped=>setCard(old=>({...old,equipped}))} owner={user.owner} ov={ov} close={()=>open(false)} saved={x=>{setCard(x);say('Profil saqlandi')}}/>}</>
}

export function OwnerShop({card,setCard}){
  const [open,toggle]=useState(false)
  const look=card.equipped||{}
  const photo=imgUrl(card,'avatar')
  const cover=imgUrl(card,'cover')
  return <>
    <div className="ac-entrance" data-live={!!look.banner}>
      {look.banner&&<Banner id={look.banner} key={look.banner} still={open}/>}
      <button type="button" className="ac-shop" onClick={()=>toggle(true)}>
        <MemberPortrait size={62} source={photo} person={{name:card.name,badge:{equipped:look}}}/>
        <span><b>Profil do‘koni</b><small>Ramka, avatar va banner</small></span>
        {!look.banner&&<FiChevronRight/>}
      </button>
    </div>
    {open&&<Suspense fallback={<p role="status">Do‘kon yuklanmoqda…</p>}>
      <Market name={card.name} photo={photo} cover={cover?<img src={cover} className="ml-cover" alt=""/>:null}
        onClose={()=>toggle(false)} onChange={equipped=>setCard(old=>({...old,equipped}))}/>
    </Suspense>}
  </>
}

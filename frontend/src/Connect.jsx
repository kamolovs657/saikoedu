import MemberPortrait from './MemberPortrait'
import {Checkout} from './Billing'
import {useEffect,useRef,useState} from 'react'
import {createPortal} from 'react-dom'
import {FiSearch,FiStar,FiSend,FiX,FiChevronRight,FiArrowLeft,FiHeadphones} from 'react-icons/fi'
import {api} from './api'
import {Chat,PublicCard} from './Campus'
import Showcase from './Showcase'
import {MemberSummary} from './StudentRooms'
import './connect.css'

const date=t=>new Date(t*1000).toLocaleDateString('uz-UZ',{day:'numeric',month:'long',year:'numeric'})
const creator={key:'creator',name:'Kamolov Saidbek',premium:true}
function Dialog({title,close,children}){
 const ref=useRef()
 useEffect(()=>{const el=ref.current;el.showModal();return ()=>el.close()},[])
 return createPortal(<dialog aria-label={title} className="sc-modal" ref={ref} onCancel={close}>
 <header><strong>{title}</strong><button aria-label="Yopish" onClick={close}><FiX/></button></header>
 <div className="sc-body">{children}</div></dialog>,document.body)
}
function Messages({person}){
 const [items,set]=useState([]),[error,say]=useState(''),[busy,wait]=useState(false),[text,write]=useState('')
 const id=useRef(0),box=useRef()
 const [badges,badgesFor]=useState({})
 async function load(content){
  const seq=++id.current
  try{
   const d=await api('people/'+person.key+'/messages',content?{content}:undefined)
   if(seq!==id.current)return
   set(d.items);badgesFor({mine:d.mine,peer:d.peer});say('')
   if(content)write('')
  }catch(e){if(seq===id.current)say(e.message)}
 }
 useEffect(()=>{
  if(busy)return
  let active=true,t
  async function poll(){if(!document.hidden)await load();if(active)t=setTimeout(poll,8000)}
  poll();return ()=>{active=false;clearTimeout(t)}
 },[busy])
 useEffect(()=>{box.current.scrollTop=box.current.scrollHeight},[items[items.length-1]?.id])
 const other={...person,badge:badges.peer||person.badge}
 return <><h3 className="mp-line"><MemberPortrait person={other} size={52}/>{person.name}</h3>
 <div className="sc-log" ref={box} role="log">{items.map(m=>
  <div className="mp-line" key={m.id} data-me={!!m.mine}>
   <MemberPortrait size={40} person={m.mine?{name:'Siz',badge:badges.mine}:other}/>
   <p>{m.content}<small>{new Date(m.created*1000).toLocaleString('uz-UZ')}</small></p>
  </div>)}</div>
 <form className="sc-send" onSubmit={async e=>{e.preventDefault();if(!text.trim()||busy)return;wait(true);await load(text.trim());wait(false)}}>
 <input required maxLength={1500} placeholder="Xabar yozing…" aria-label="Xabar" value={text} disabled={busy} onChange={e=>write(e.target.value)}/><button disabled={busy} aria-label="Yuborish"><FiSend/></button></form>
 {error&&<p role="alert">{error}</p>}</>
}
function People({staff,preview}){
 const [people,set]=useState(),[q,filter]=useState(''),[person,pick]=useState(),[error,say]=useState('')
 const [founder,identify]=useState(creator)
 useEffect(()=>{
  if(person)return
  let active=true,timer
  async function load(){
   try{
    if(!document.hidden){
      const d=await api('people')
      if(active){set(d.items);identify({...creator,badge:d.creator});say('')}
    }
   }catch(e){if(active)say(e.message)}
   if(active)timer=setTimeout(load,20000)
  }
  load()
  return ()=>{active=false;clearTimeout(timer)}
 },[person])
 if(person)return <><button className="sc-back" onClick={()=>pick(null)}><FiArrowLeft/> Natijalar</button>
 {(person.key===creator.key||staff||preview)&&<h3 className="mp-line"><MemberPortrait size={52} person={person}/>{person.name} profili</h3>}
 {person.key===creator.key?<Showcase who="creator"/>:<>
 {!staff&&!preview&&<Messages person={person}/>}
 {person.handle?<PublicCard showcase handle={person.handle} interactive={!staff&&!preview}/>:<MemberSummary person={person}/>}</>}</>
 const matches=people?.filter(p=>(p.name+' '+(p.handle||'')).toLowerCase().includes(q.trim().toLowerCase()))
 return <><input autoFocus type="search" placeholder="Ism yoki @username" aria-label="Ism bo‘yicha qidirish" value={q} onChange={e=>filter(e.target.value.replace(/^@/,''))}/>
 {error?<p role="alert">{error}</p>:!people&&<p>Yuklanmoqda…</p>}
 {[founder,...(matches||[])].map(p=><button key={p.key} className="sc-item" onClick={()=>pick(p)}>
 <MemberPortrait person={p} size={50}/><span>{p.name}{p.premium&&<FiStar/>}<small>{p.key===creator.key?'Yaratuvchi · PHOENIX':p.received?'Xabar kelgan':p.handle?'@'+p.handle:'O‘quvchi'}</small></span><FiChevronRight/></button>)}
 {!staff&&<small>Ism-familiya reytingda ko‘rinadi. Yopiq portfoliodagi ishlar ko‘rsatilmaydi.</small>}
 {matches?.length===0&&<p>Boshqa profil topilmadi.</p>}</>
}
function Pass({preview}){
 return <div className="sc-pass"><FiStar size={30}/><h2>Saiko Premium</h2>
 <strong>10 000 so‘m / 7 kun</strong>
 <p>Profilga 30 tagacha sayt va sertifikat qo‘shing. Oltin belgi va animatsiyali ramka ochiladi.</p>
 <p>Oddiy profilga 3 ta ish sig‘adi. Muddat tugaganda ishlaringiz saqlanadi.</p>
 {preview?<p>Admin ko‘rish rejimida to‘lov o‘chirilgan.</p>:<Checkout initial="premium"/>}</div>
}
export default function Connect({staff=false,preview=false,qa=false,chat=false}){
 const [tab,open]=useState('')
 return <div className="sc-actions">
 <button onClick={()=>open('Qidiruv')}><FiSearch/> {chat?"O‘quvchiga yozish":"Qidiruv"}</button>
 {!staff&&<><button onClick={()=>open('Admin bilan chat')}><FiHeadphones/> Admin bilan chat</button>
 {!chat&&<button onClick={()=>open('Premium')}><FiStar/> Premium</button>}</>}
 {tab&&<Dialog title={tab} close={()=>open('')}>
 {tab==='Qidiruv'?<People staff={staff} preview={preview}/>:tab==='Premium'?<Pass preview={preview}/>:preview?<p>Bu amal o‘quvchining o‘z hisobida ishlaydi.</p>:<Chat/>}
 </Dialog>}</div>
}
export function Gifts({phone,name,say}){
 const [data,set]=useState(),[choice,choose]=useState('premium'),[busy,wait]=useState(false)
 const ref=useRef(null)
 function refresh(){api('admin/gifts').then(set).catch(e=>say(e.message,true))}
 useEffect(refresh,[])
 useEffect(()=>{ref.current=null},[phone,choice])
 async function send(){
  const label=choice==='premium'?'7 kunlik Premium':data.medals.find(m=>String(m.id)===choice).name
  if(!phone||busy||!confirm(name+' uchun '+label+' sovg‘a qilinsinmi?'))return
  wait(true)
  try{
   ref.current ||= crypto.randomUUID ? crypto.randomUUID() : '10000000-1000-4000-8000-100000000000'.replace(/[018]/g, c =>
     (+c ^ (crypto.getRandomValues(new Uint8Array(1))[0] & (15 >> (+c / 4)))).toString(16))
   const d=await api('admin/gifts',{phone,kind:choice==='premium'?choice:'medal',medal:Number(choice),requestId:ref.current})
   ref.current=null
   say(d.expires?'Premium · '+date(d.expires)+' gacha':'Medal berildi ✓');refresh()
  }catch(e){say(e.message,true)}finally{wait(false)}
 }
 return <fieldset className="sc-gift" disabled={!data||busy}>
 <legend>Premium yoki medal</legend>
 <select className="ax-input" aria-label="Sovg‘a turi" value={choice} onChange={e=>choose(e.target.value)}>
 <option value="premium">Premium · 7 kun</option>{data?.medals.map(m=><option key={m.id} value={m.id}>{m.track} · {m.name}</option>)}</select>
 <button type="button" className="ax-btn" disabled={!phone} onClick={send}>Sovg‘a yuborish</button>
 <details><summary>Premium tarixi</summary>{data?.history.map((i,k)=><p key={k}>{i.name} · {i.source==='gift'?'Sovg‘a':i.source==='test'?'Sinov':i.source==='receipt'?'Chek':'Click'} · {date(i.paid)}</p>)}</details>
 </fieldset>
}

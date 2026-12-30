import {lazy,Suspense,useEffect,useState,useRef} from 'react'
import {FiAward,FiArrowLeft,FiCheckCircle,FiClock,FiCode,FiRefreshCw,FiSend} from 'react-icons/fi'
import {api} from './api'
import './medalLab.css'

const Artwork=lazy(()=>import('./Emblem'))
export function MedalArt(props){
 return <Suspense fallback={<FiAward/>}><Artwork {...props}/></Suspense>
}
const states={approved:'Olindi',returned:'Tuzatish kerak',pending:'Tekshiruvda',new:'Boshlash'}
export function Phoenix(){
 return <svg viewBox="0 0 100 108" width="74" height="80" aria-hidden="true" fill="currentColor">
 <path d="M49 64 29 50 18 22 2 5l5 31 11 15-12-6 14 18 21 9-12 2 16 10 5 21 5-21 16-10-12-2 21-9 14-18-12 6 11-15 5-31-16 17-11 28-20 14Z"/>
 <path fill="#ffe8a2" d="m51 59-15-13-5-18 13 13-3-21 11-16 1 13 13 10-10-1 2 15 12-12-5 17Z"/>
 <path fill="#9e301a" d="m40 61 10 6 10-6-10 15Z"/>
 </svg>
}
export function Crown(){
 return <div className="ml-crown"><Phoenix/><div><small>YAGONA · 1 / 1</small><strong>PHOENIX</strong><span>SAIKO EDU yaratuvchisi</span></div></div>
}

function Solution({item,progress,staff,back,complete,preview}){
 const [code,set]=useState(''),[feedback,comment]=useState(''),[error,say]=useState('')
 const [busy,wait]=useState(false),[ready,loaded]=useState(!progress&&!staff)
 const path=staff?'admin/medals/'+staff.id:'medals/'+item.id
 const editable=!staff&&(!progress||progress.status==='returned')
 useEffect(()=>{
  if(!progress&&!staff)return
  let live=true
  api(path).then(d=>{if(live){set(d.code);loaded(true)}}).catch(e=>{if(live)say(e.message)})
  return ()=>{live=false}
 },[path])
 async function send(status){
  wait(true);say('')
  try{
   await api(path,staff?{status,feedback}:{code})
   complete(staff?(status==='approved'?'Medal berildi.':'Izoh bilan qaytarildi.'):'Kodingiz tekshiruvga yuborildi.')
  }catch(e){say(e.message);wait(false)}
 }
 return <div className="ml-task">
 <button disabled={busy} onClick={back}><FiArrowLeft/> Orqaga</button>
 <p>{staff?staff.name+' · ':''}{item.track} / {item.rarity}</p>
 <MedalArt item={item} burst/><h3>{item.name}</h3><p>{item.condition}</p>
 <small>Mezonlar · ishlaydigan kod, chegara holatlari va kamida bitta sinov misoli. Misolni izohda yozish mumkin.</small>
 {progress&&<p>{states[progress.status]} · {progress.feedback}</p>}
 {preview?<p>Ko‘rish rejimi · kodni o‘quvchi o‘z hisobidan topshiradi.</p>:ready?<><label>Yechim kodi<textarea className="ml-code" spellCheck={false} autoCapitalize="off" autoCorrect="off" placeholder="Kodni shu yerga yozing yoki joylang" value={code} maxLength={30000} readOnly={!editable||busy} onChange={e=>set(e.target.value)}/></label>
 {editable&&<><small>{code.length} / 30 000 · Parol va maxfiy kalitlarni yubormang.</small>
 <button className="ml-main" disabled={!code.trim()||busy} onClick={()=>send()}><FiSend/> {progress?'Qayta topshirish':'Medalga topshirish'}</button></>}
 {staff&&<><label>Tekshiruv izohi<textarea value={feedback} maxLength={1000} placeholder="Qaytarish uchun sabab yozing" onChange={e=>comment(e.target.value)}/></label>
 <button className="ml-main" disabled={busy} onClick={()=>send('approved')}>Tasdiqlash va medal berish</button>
 <button disabled={busy||!feedback.trim()} onClick={()=>send('returned')}>Tuzatishga qaytarish</button></>}
 </>:!error&&<p>Yuklanmoqda…</p>}
 {error&&<p role="alert">{error}</p>}</div>
}

export default function MedalLab({admin=false,preview=false,active=true}){
 const [catalog,show]=useState(false)
 const [data,set]=useState(),[chosen,pick]=useState(),[message,say]=useState(''),[busy,wait]=useState(false)
 const [track,filter]=useState(''),[state,status]=useState(''),[search,find]=useState('')
 const lastLoad=useRef(0)
 async function load(msg=''){
  wait(true);say(msg)
  try{set(await api(admin?'admin/medals':preview?'admin/medals/catalog':'medals'));lastLoad.current=Date.now()}
  catch(e){say(e.message);set(null)}finally{wait(false)}
 }
 useEffect(()=>{
   if(!active){pick(null);show(false);return}
   if(!busy&&(!lastLoad.current||(active&&Date.now()-lastLoad.current>10000)))load()
 },[active])
 if(!active)return null
 const entries=new Map(data?.progress?.map(p=>[p.medal,p]))
 const tasks=data?.items.filter(m=>m.id!==76)||[]
 const completed=tasks.filter(m=>m.unlocked).length
 const visible=tasks.filter(m=>(!track||m.track===track)&&(!state||state===(entries.get(m.id)?.status||'new'))&&m.name.toLowerCase().includes(search.trim().toLowerCase()))
 return <section className="ml">
 <header><strong><FiAward/> {admin?'Medal tekshiruvi':'Medal'}</strong>
 {!chosen&&<button disabled={busy} onClick={()=>load()} aria-label="Yangilash"><FiRefreshCw/> Yangilash</button>}</header>
 {admin&&!chosen&&<><button onClick={()=>show(!catalog)}>{catalog?'Topshiriqlarni yopish':'Medal topshiriqlari'}</button>{catalog&&<MedalLab preview/>}</>}
 {busy&&!data&&<p>Yuklanmoqda…</p>}{message&&<p role="status">{message}</p>}
 {chosen?<Solution preview={preview} item={admin?chosen.task:chosen} staff={admin?chosen:null} progress={entries.get(chosen.id)} back={()=>pick(null)} complete={msg=>{pick(null);load(msg)}}/>:
 data&&(!busy||admin)&&(admin?<details open={!!data.items.length}><summary>Kutilayotgan yechimlar · {data.items.length}</summary>
 {data.items.map(e=><button key={e.id} className="ml-row" disabled={busy} onClick={()=>pick(e)}>{e.name} · {e.task.name} · #{e.id} →</button>)}</details>:<>
 <Crown/><p>Topshiriqni tanlang, kod yozing va yuboring. Ustoz tasdiqlaganda medal ochiladi.</p>
 {preview?<b>Topshiriqlar · {tasks.length}</b>:<><b>{completed} / {tasks.length} ta medal olindi</b><progress max={tasks.length||1} value={completed}/></>}
 <div className="ml-filters">
 <input aria-label="Medal qidirish" placeholder="Medal nomi" value={search} onChange={e=>find(e.target.value)}/>
 <select aria-label="Yo‘nalish" value={track} onChange={e=>filter(e.target.value)}><option value="">Barcha yo‘nalishlar</option>{[...new Set(tasks.map(m=>m.track))].map(t=><option key={t}>{t}</option>)}</select>
 <select aria-label="Holat" value={state} onChange={e=>status(e.target.value)}><option value="">Barcha holatlar</option>{Object.entries(states).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select>
 </div>
 {!visible.length&&<p>Mos medal topilmadi.</p>}
 <div className="ml-cards">{visible.map(m=>{
 const s=entries.get(m.id)?.status||'new'
 return <button key={m.id} data-rank={m.level} onClick={e=>{say('');pick(m);e.currentTarget.closest('.ml').scrollIntoView({block:'start'})}}>
 <MedalArt item={m}/><small>{m.track} · {m.constellation} · +{m.reputation} obro‘</small><strong>{m.name}</strong>
 <span>{s==='approved'?<FiCheckCircle/>:s==='pending'?<FiClock/>:<FiCode/>} {states[s]} · {m.percent}% olgan</span></button>
 })}</div></>)}
 </section>
}

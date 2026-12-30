import MemberPortrait from './MemberPortrait'
import {useEffect,useRef,useState,Suspense} from 'react'
import {createPortal} from 'react-dom'
import {FiMessageCircle,FiArrowLeft,FiSend,FiPaperclip,FiMic,FiVideo,FiSquare,FiX,FiTrash2,FiPlus,FiRefreshCw} from 'react-icons/fi'
import {api} from './api'
import {Phoenix} from './MedalLab'
import './rooms.css'
import RoomCall from './RoomCall'
const notice='Adminlar barcha chatlarni o‘qishi va ularga yozishi mumkin. Ular a’zolar ro‘yxatida ko‘rsatilmaydi. Qo‘ng‘iroqda qatnashayotganlar hammaga ko‘rinadi.'
const limit=3800000

export function MemberSummary({person}){
 const [data,set]=useState(),[error,say]=useState('')
 useEffect(()=>{
  let active=true
  api('rooms/member/'+person.key).then(d=>{if(active)set(d)}).catch(e=>{if(active)say(e.message)})
  return ()=>{active=false}
 },[person.key])
 if(!data)return <p>{error||'Profil yuklanmoqda…'}</p>
 return <section className="sr-summary">
 <MemberPortrait person={data} size={94}/><h3>{data.name}</h3>
 {data.birth_date&&<p>Tug‘ilgan sana · <time dateTime={data.birth_date}>{data.birth_date.split('-').reverse().join('.')}</time></p>}
 <b>{data.coins} Coin · {data.medals.length} medal</b>
 <div>{data.medals.map(n=><small key={n}>✦ {n}</small>)}</div>
 {data.handle?<a href={'/u/'+data.handle} target="_blank" rel="noreferrer">To‘liq profil ↗</a>:<p>Shaxsiy portfolio yopiq.</p>}
 </section>
}

export default function StudentRooms({admin=false,count=0,contact,onChange,label}){
 const [open,toggle]=useState(false)
 return <><button type="button" className="sr-open" onClick={()=>toggle(true)}><FiMessageCircle/>
 {admin?'O‘quvchilar chatlari':contact?'Chatga taklif qilish':(label||'Chatlar')}{count>0&&<b>{count} taklif</b>}</button>
 {open&&createPortal(<Inbox contact={contact} close={()=>{toggle(false);onChange?.()}}/>,document.body)}</>
}

function Inbox({contact,close}){
 const dialog=useRef(),[data,set]=useState(),[room,open]=useState(),[error,say]=useState(''),[busy,wait]=useState(false)
 const [title,name]=useState(''),[selected,select]=useState(contact?[contact]:[]),[filter,search]=useState('')
 const [creating,create]=useState(!!contact)
 const [profile,show]=useState()
 const [noticeText,report]=useState('')
 const revision=useRef(0),fetching=useRef(false)
 async function reload(force=false){
  if(fetching.current&&!force)return
  fetching.current=true
  const n=++revision.current
  try{const d=await api('rooms');if(n===revision.current){set(d);say('')}}
  catch(e){if(n===revision.current)say(e.message)}finally{if(n===revision.current)fetching.current=false}
 }
 useEffect(()=>{
  const el=dialog.current
  el.showModal()
  reload(true)
  return ()=>{revision.current++;el.close()}
 },[])
 useEffect(()=>{
  if(room||busy||!data)return
  const id=setInterval(()=>{if(!document.hidden)reload()},15000)
  return ()=>clearInterval(id)
 },[room,busy,!!data])
 async function change(action,id){
  wait(true);say('')
  try{
   await api('rooms',{action,room:id,title,people:selected})
   report(['create','invite'].includes(action)?'Taklif yuborildi.':'')
   create(false);select([]);search('');name('');open(null)
   await reload(true)
   if(action==='accept')open(id)
  }catch(e){say(e.message)}finally{wait(false)}
 }
 const mine=data?.items.find(r=>r.mine)
 const current=data?.items.find(r=>r.id===room)
 const back=()=>{show(null);open(null);say('');reload()}
 return <dialog ref={dialog} className="sr" aria-label="Chatlar" onCancel={e=>{e.preventDefault();if(profile)show(null);else if(current)back();else close()}}>
 <header>{(current||profile)&&<button onClick={()=>profile?show(null):back()} aria-label="Chatlarga qaytish"><FiArrowLeft/></button>}
 <strong>{profile?'Profil':current?.title||(data?.staff?'O‘quvchilar chatlari':'Chatlar')}</strong>
 <button onClick={close} aria-label="Chatni yopish"><FiX/></button></header>
 {error&&<p role="alert">{error}</p>}
 {profile?<MemberSummary person={profile}/>:current?<Room key={room} info={current} staff={data.staff} show={show} leave={()=>change('leave',room)}/>:<div className="sr-list">
 <p className="sr-note">{notice}</p>
 {noticeText&&<small role="status">{noticeText}</small>}
 <button onClick={()=>{say('');reload()}} aria-label="Chatlarni yangilash"><FiRefreshCw/> Yangilash</button>
 {!data&&!error&&<p>Yuklanmoqda…</p>}
 {data&&!data.staff&&<><button onClick={()=>create(!creating)}><FiPlus/>{mine?'A’zo taklif qilish':'Chat yaratish'}</button>
 {creating&&<section className="sr-create"><b>{mine?'Taklif · '+mine.title:'Bitta chat yarata olasiz'}</b>
 {!mine&&<input aria-label="Chat nomi" placeholder="Chat nomi" maxLength={60} value={title} onChange={e=>name(e.target.value)}/>}
 <input type="search" placeholder="Ism yoki @username" aria-label="A’zo izlash" value={filter} onChange={e=>search(e.target.value)}/>
 <div>{data.people.filter(p=>(p.name+' @'+(p.handle||'')).toLowerCase().includes(filter.toLowerCase())).map(p=>
 <label key={p.key}><input type="checkbox" checked={selected.includes(p.key)} onChange={()=>select(old=>old.includes(p.key)?old.filter(k=>k!==p.key):[...old,p.key])}/><MemberPortrait size={40} person={p}/>{p.name} {p.handle?'@'+p.handle:''}</label>)}</div>
 <button className="sr-primary" disabled={busy||(!mine&&!title.trim())||!selected.length||selected.length>50} onClick={()=>change(mine?'invite':'create',mine?.id)}>Taklif yuborish · {selected.length}</button></section>}</>}
 {data?.items.length===0&&<p>Hozircha chatlar yo‘q.</p>}
 {data?.items.map(r=>r.state==='invited'?<section key={r.id} className="sr-create">
 <b className="mp-line"><MemberPortrait size={46} person={r}/>{r.by} sizni «{r.title}» chatiga taklif qildi. Kirasizmi?</b>
 <small>Faqat qo‘shilgandan keyingi xabarlarni ko‘rasiz.</small>
 <button className="sr-primary" disabled={busy} onClick={()=>change('accept',r.id)}>Ha, kiraman</button>
 <button disabled={busy} onClick={()=>change('decline',r.id)}>Rad etish</button></section>:
 <button key={r.id} className="sr-room" onClick={()=>{say('');open(r.id)}}><MemberPortrait size={46} person={r}/><span>{r.title}<small>{r.mine?'Mening chatim':r.by} · {r.members} a’zo</small></span>›</button>)}
 </div>}
 </dialog>
}

function Attachment({path,m}){
 const url=path+'/file/'+m.id
 const src='/api/'+url
 return <>{m.mime.startsWith('image/')?<img loading="lazy" src={src} alt={m.filename}/>:m.mime.startsWith('video/')?<video src={src} controls playsInline preload="metadata"/>:m.mime.startsWith('audio/')?<audio controls preload="none" src={src}/>:null}
 <a href={src+'?download=1'} download>{m.filename} ↓</a></>
}

function Recorder({attach,say,disabled}){
 const rec=useRef(),alive=useRef(true),[mode,set]=useState(''),[stream,preview]=useState(null)
 useEffect(()=>{alive.current=true;return ()=>{alive.current=false;rec.current?.stream.getTracks().forEach(t=>t.stop())}},[])
 async function start(video){
  let s
  set('ask')
  try{
   s=await navigator.mediaDevices.getUserMedia({audio:true,video:video?{width:480,height:360,facingMode:'user'}:false})
   if(!alive.current){s.getTracks().forEach(t=>t.stop());return}
   const r=rec.current=new MediaRecorder(s,video?{videoBitsPerSecond:480000,audioBitsPerSecond:48000}:{audioBitsPerSecond:64000})
   const chunks=[]
   let size=0
   r.ondataavailable=e=>{chunks.push(e.data);size+=e.data.size;if(size>3300000&&r.state==='recording')r.stop()}
   r.onstop=()=>{
    s.getTracks().forEach(t=>t.stop())
    if(!alive.current)return
    preview(null);set('')
    const type=r.mimeType.split(';')[0]||(video?'video/webm':'audio/webm')
    if(size)attach(new File(chunks, (video?'video-xabar.':'ovoz.')+type.split('/')[1],{type}))
   }
   r.start(500);set(video?'video':'audio');if(video)preview(s)
  }catch{set('');s?.getTracks().forEach(t=>t.stop());say('Mikrofon yoki kameraga ruxsat va brauzer qo‘llovini tekshiring.')}
 }
 return mode?<>{stream&&<video playsInline muted autoPlay ref={v=>{if(v)v.srcObject=stream}}/>}
 <button disabled={mode==='ask'} onClick={()=>rec.current?.stop()}><FiSquare/> {mode==='ask'?'Ruxsat kutilmoqda':'Yozishni tugatish'}</button></>:
 <><button disabled={disabled} aria-label="Ovoz yozish" onClick={()=>start(false)}><FiMic/></button>
 <button disabled={disabled} aria-label="Video xabar yozish" onClick={()=>start(true)}><FiVideo/></button></>
}

function Room({info,staff,show,leave}){
 const path='rooms/'+info.id
 const [data,set]=useState(),[error,say]=useState(''),[busy,wait]=useState(false)
 const [content,write]=useState(''),[file,upload]=useState(),[before,older]=useState(0)
 const feed=useRef(),pending=useRef(false),version=useRef(0)
 async function load(force=false){
  if(pending.current&&!force)return
  const id=++version.current
  pending.current=true
  try{
   const next=await api(path+'?before='+before)
   if(id!==version.current)return
   const el=feed.current,follow=!el||el.scrollHeight-el.clientHeight-el.scrollTop<90||force
   set(next)
   if(follow)requestAnimationFrame(()=>{if(feed.current)feed.current.scrollTop=feed.current.scrollHeight})
  }catch(e){if(id===version.current)say(e.message)}
  finally{if(id===version.current)pending.current=false}
 }
 useEffect(()=>{
  load(true)
  const timer=setInterval(()=>{if(!document.hidden)load()},5000)
  return ()=>{clearInterval(timer);version.current++}
 },[before])
 function attach(f){
  if(f?.size>limit){say('Fayl 3,8 MB dan oshmasin.');return}
  say('');upload(f)
 }
 async function send(){
  if(busy||(!content.trim()&&!file))return
  const form=new FormData()
  form.set('content',content)
  if(file)form.set('file',file)
  wait(true);say('')
  try{await api(path+'/send',form);write('');upload(null);if(before)older(0);else await load(true)}
  catch(e){say(e.message)}finally{wait(false)}
 }
 async function remove(m){
  if(!confirm('Xabar barcha a’zolar uchun o‘chirilsinmi?'))return
  try{await api(path+'/delete/'+m.id,{});await load()}catch(e){say(e.message)}
 }
 const ready=(data?.members.filter(x=>x.state==='joined').length??info.members)>1
 return <>
 <details className="sr-about"><summary>A’zolar va qoidalar · Adminlar chatni ko‘ra oladi</summary><small>{notice}</small>
 {data?.members.map(m=><button key={m.key} className="mp-line" onClick={()=>show(m)}><MemberPortrait person={m} size={42}/>{m.name} · {({joined:'A’zo',invited:'Taklif yuborildi',declined:'Rad etdi',left:'Chiqdi'})[m.state]}</button>)}
 {!info.mine&&!staff&&<button onClick={()=>{if(confirm('Chatdan chiqasizmi?'))leave()}}>Chatdan chiqish</button>}</details>
 {ready&&<Suspense fallback={null}><RoomCall path={path} calls={data?.calls||[]}/></Suspense>}
 {error&&<p role="alert">{error}</p>}
 <div className="sr-feed" ref={feed}>
 {!data?<p>Yuklanmoqda…</p>:!ready?<p>Yozish uchun taklif qabul qilinishini kuting.</p>:!data.messages.length?<p>Hozircha xabar yo‘q. Suhbatni boshlang.</p>:null}
 {data?.more&&<button onClick={()=>older(data.messages[0].id)}>Avvalgi xabarlar</button>}
 {data?.messages.map(m=><article key={m.id} className={m.mine?'sr-mine':''}>
 {m.author.role==='student'?<button className="sr-author" disabled={!m.author.key} onClick={()=>show(m.author)}><MemberPortrait person={m.author} size={42}/>{m.author.name}</button>:m.author.role==='owner'?<strong className="sr-owner mp-line"><MemberPortrait person={m.author} size={42}/><Phoenix/> PHOENIX · Yaratuvchi</strong>:<strong>Admin</strong>}
 {m.deleted?<small>Xabar o‘chirildi</small>:<>{m.content&&<p>{m.content}</p>}{m.filename&&<Attachment m={m} path={path}/>}</>}
 <footer>{new Date(m.created*1000).toLocaleString('uz-UZ',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})}
 {!m.deleted&&(m.mine||staff)&&<button aria-label="Xabarni o‘chirish" onClick={()=>remove(m)}><FiTrash2/></button>}</footer>
 </article>)}
 </div>
 {!!before&&<button onClick={()=>older(0)}>So‘nggi xabarlar ↓</button>}
 {ready&&<div className="sr-compose">
 {file&&<button disabled={busy} onClick={()=>upload(null)}>{file.name} ✕</button>}
 <textarea aria-label="Xabar" disabled={busy} rows="2" placeholder="Xabar yozing…" value={content} maxLength={4000} onChange={e=>write(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.nativeEvent.isComposing){e.preventDefault();send()}}}/>
 <label title="Fayl biriktirish"><FiPaperclip/> 3,8 MB<input type="file" aria-label="Fayl biriktirish" disabled={busy} onChange={e=>{attach(e.target.files?.[0]);e.target.value=''}}/></label>
 <Recorder attach={attach} say={say} disabled={busy}/>
 <button disabled={busy||(!content.trim()&&!file)} className="sr-primary" aria-label="Yuborish" onClick={send}><FiSend/></button></div>}
 </>
}

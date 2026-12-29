import {useState,useEffect,useRef} from 'react'
import {api} from './api'
const kinds={post:'Post',announcement:'E’lon',image:'Rasm',video:'Video',poll:'So‘rovnoma'}
function Story({item:i,staff,send,busy}){
 const ref=useRef(),[seen,set]=useState(false)
 useEffect(()=>{
  if(staff||i.mine.reaction!==undefined||seen)return
  const obs=new IntersectionObserver(entries=>{
   if(entries.some(e=>e.isIntersecting)){
    obs.disconnect()
    api('channel',{action:'view',id:i.id}).then(()=>set(true)).catch(()=>{})
   }
  })
  obs.observe(ref.current)
  return ()=>obs.disconnect()
 },[i.id,staff,seen,i.mine.reaction])
 const count=fn=>i.stats.filter(fn).reduce((a,b)=>a+b.n,0)
 const act=(action,value)=>send({action,value,id:i.id})
 return <article ref={ref}>
 <small>{kinds[i.kind]} · {new Date(i.created*1000).toLocaleString('uz-UZ')} · {count(()=>true)+Number(seen&&i.mine.reaction===undefined)} ko‘rish</small>
 <h3>{i.title}</h3><p style={{whiteSpace:'pre-wrap'}}>{i.content}</p>
 {i.kind==='image'&&<img loading="lazy" referrerPolicy="no-referrer" src={i.media} alt={i.title}/>}
 {i.kind==='video'&&<video src={i.media} playsInline controls preload="none"/>}
 {i.choices.map((c,n)=><button key={n} disabled={busy||staff} aria-pressed={i.mine.choice===n} onClick={()=>act('vote',n)}>{c} · {count(s=>s.choice===n)}</button>)}
 <div>{['♥','👏','🔥'].map(v=><button key={v} disabled={staff||busy} aria-pressed={i.mine.reaction===v} onClick={()=>act('react',i.mine.reaction===v?null:v)}>{v} {count(s=>s.reaction===v)}</button>)}</div>
 <details><summary>Izohlar · so‘nggi 50 ta</summary>
 {!staff&&<form onSubmit={async e=>{e.preventDefault();const f=e.currentTarget;if(await send({action:'comment',id:i.id,content:f.elements.content.value}))f.reset()}}>
 <input name="content" required maxLength={500} placeholder="Izoh yozing"/><button disabled={busy}>Yuborish</button></form>}
 {i.comments.map(c=><p key={c.id}><b>{c.handle?'@'+c.handle:'O‘quvchi'}</b> {c.content}
 {(staff||!!c.mine)&&<button disabled={busy} onClick={()=>send({action:'deleteComment',id:c.id,post:i.id})}>O‘chirish</button>}</p>)}</details>
 {staff&&<button disabled={busy} onClick={()=>confirm('Post va izohlar o‘chirilsinmi?')&&act('delete')}>Postni o‘chirish</button>}
 </article>
}
export default function Channel({staff=false}){
 const [items,set]=useState([]),[kind,choose]=useState('post'),[busy,wait]=useState(false),[error,err]=useState(''),[more,next]=useState(false),[off,disable]=useState(false)
 const path=staff?'admin/channel':'channel'
 async function load(body,before=0){
  wait(true);err('')
  try{
   if(body)await api(path,body)
   if(body&&body.action!=='publish'){
    const id=body.post||body.id
    const latest=(await api(path+'?post='+id)).items[0]
    set(old=>old.flatMap(i=>i.id!==id?[i]:latest?[latest]:[]))
    return true
   }
   const d=await api(path+'?before='+before)
   set(old=>before?[...old,...d.items]:d.items);next(d.items.length===10);disable(d.disabled)
   return true
  }catch(e){err(e.message)}finally{wait(false)}
 }
 useEffect(()=>{load()},[])
 return <section className="grad tools plus bulletin"><h2>Yangiliklar</h2>
 {staff&&<form onSubmit={async e=>{e.preventDefault();const f=e.currentTarget;if(await load({...Object.fromEntries(new FormData(f)),action:'publish'})){f.reset();choose('post')}}}>
 <select name="kind" value={kind} onChange={e=>choose(e.target.value)}>{Object.entries(kinds).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select>
 <input required name="title" maxLength={100} placeholder="Sarlavha"/><textarea required name="content" maxLength={3000} placeholder="Matn"/>
 {['video','image'].includes(kind)&&<input required name="media" type="url" pattern="https://.*" placeholder="Faylga bevosita HTTPS havola"/>}
 {kind==='poll'&&<textarea required name="choices" placeholder="2–6 ta variant, har biri alohida qatorda"/>}
 <button disabled={busy}>Chop etish</button></form>}
 {error&&<p role="alert">{error}</p>}
 <button disabled={busy} onClick={()=>load()}>Yangilash</button>
 {!items.length&&!busy&&!error&&<p>{off?'Bo‘lim vaqtincha yopiq.':'Hozircha postlar yo‘q.'}</p>}
 {items.map(i=><Story key={i.id} item={i} staff={staff} send={load} busy={busy}/>)}
 {more&&<button disabled={busy} onClick={()=>load(null,items[items.length-1].id)}>Avvalgi postlar</button>}</section>
}

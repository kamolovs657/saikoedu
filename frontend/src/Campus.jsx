import {useState,useEffect,useRef} from 'react'
import {api} from './api'
import './certificate.css'
const fields=e=>Object.fromEntries(new FormData(e.currentTarget))
function Links({links}){
 return Object.entries(links).map(([name,url])=>url?<a key={name} href={url} rel="noreferrer nofollow" target="_blank">{name} ↗ </a>:null)
}
function Entry({i,send}){
 const [copy,set]=useState('Koddan nusxa olish')
 const act=(action,other={})=>send({id:i.id,action,...other})
 function manage(x){
  return x.mine?<button onClick={()=>confirm('Izohlar bilan o‘chirilsinmi?')&&send({action:'delete',id:x.id})}>O‘chirish</button>:
   <button onClick={()=>send({action:'report',id:x.id})}>Shikoyat</button>
 }
 return <article>
 <a href={'/u/'+i.handle} target="_blank" rel="noreferrer">{i.nickname} · @{i.handle}</a>
 <p><small>{new Date(i.created*1000).toLocaleDateString('uz-UZ')}</small></p>
 <h3>{i.title}</h3><p style={{whiteSpace:'pre-wrap'}}>{i.content}</p>
 {i.code&&<><pre>{i.code}</pre><button onClick={async()=>{try{await navigator.clipboard.writeText(i.code);set('Nusxalandi')}catch{set('Kodni belgilab nusxalang')}}}>{copy}</button></>}
 <p><Links links={{GitHub:i.repo,'Live demo':i.demo}}/></p>
 {send&&<>
 <button onClick={()=>act('like',{off:i.liked})}>{i.liked?'♥':'♡'} {i.likes}</button>
 <button onClick={()=>act('save',{off:i.saved})}>{i.saved?'Saqlangan ✓':'Saqlash'}</button>
 {!i.mine&&<button onClick={()=>act('follow',{off:i.following})}>{i.following?'Obunadan chiqish':'Obuna'}</button>}
 {manage(i)}
 {i.replies.map(x=><div key={x.id}><b>{x.nickname}</b> {x.content} {manage(x)}</div>)}
 <form onSubmit={async e=>{e.preventDefault();const f=e.currentTarget;if(await act('reply',fields(e)))f.reset()}}>
 <input required aria-label="Izoh" name="content" placeholder="Izoh yozing" maxLength={2000}/><button>Izoh yuborish</button></form></>}
 </article>
}
export function Portfolio(){
 const [data,set]=useState(),[error,err]=useState('')
 useEffect(()=>{api('portfolio/'+encodeURIComponent(location.pathname.split('/')[2])).then(set).catch(e=>err(e.message))},[])
 const x=data?.profile
 return <main className="verify-page"><section className="grad"><a href="/">SAIKO EDU</a>
 {x?<><h1>{x.nickname}</h1><b>@{x.handle}</b><p>{x.bio}</p><p>{x.skills}</p>
 <Links links={{GitHub:x.github,Portfolio:x.site}}/><p>{x.followers} obunachi · {x.following} obuna</p>
 {data.items.map(i=><Entry i={i} key={i.id}/>)}</>:<p>{error||'Yuklanmoqda…'}</p>}</section></main>
}
function Community(){
 const [data,set]=useState(),[query,q]=useState(''),[message,say]=useState(''),[filter,choose]=useState('all')
 async function load(body,search=query){
  try{
   if(body)await api('community',body)
   set(await api('community?q='+encodeURIComponent(search)))
   say(body?.action==='report'?'Shikoyat adminga yuborildi.':body?'Saqlandi.':'')
   return true
  }catch(e){say(e.message);return false}
 }
 useEffect(()=>{load()},[])
 const x=data?.profile
 return <><h2>SAIKO Community</h2>
 {data&&<>
 <details><summary>Profil va portfolio sozlamalari</summary>
 <form onSubmit={e=>{e.preventDefault();const d=fields(e);load({...d,action:'profile',visible:!!d.visible})}}>
 <label>Username · keyin o‘zgarmaydi<input required pattern="[a-z][a-z0-9_]{2,23}" name="handle" readOnly={!!x} defaultValue={x?.handle} placeholder="kamolov"/></label>
 <label>Ochiq ism yoki taxallus<input required name="nickname" maxLength={50} defaultValue={x?.nickname}/></label>
 <label>Men haqimda<textarea name="bio" maxLength={600} defaultValue={x?.bio}/></label>
 <label>Ko‘nikmalar<input name="skills" maxLength={180} defaultValue={x?.skills}/></label>
 <label>GitHub<input type="url" name="github" placeholder="https://github.com/…" defaultValue={x?.github}/></label>
 <label>Portfolio<input type="url" name="site" placeholder="https://…" defaultValue={x?.site}/></label>
 <p>Telefon, parol va manzilingizni yozmang. Voyaga yetmagan bo‘lsangiz, ota-onangiz bilan kelishing.</p>
 <label><input type="checkbox" name="visible" defaultChecked={!!x?.visible}/> Profilim va postlarim internetda hammaga ko‘rinsin</label>
 <button>Profilni saqlash</button></form></details>
 {x?.visible?<><p><a href={'/u/'+x.handle} target="_blank" rel="noreferrer">Portfolio · @{x.handle} ↗</a></p>
 <details><summary>Loyiha yoki post joylash</summary>
 <form onSubmit={async e=>{e.preventDefault();const f=e.currentTarget;if(await load({action:'post',...fields(e)},'')){f.reset();q('');choose('all');f.parentElement.open=false}}}>
 <input name="title" required maxLength={90} placeholder="Sarlavha"/><textarea required name="content" maxLength={2000} placeholder="Tavsif va texnologiyalar"/>
 <textarea name="code" maxLength={4000} placeholder="Kod namunasi"/><input name="repo" type="url" placeholder="https://github.com/…"/><input name="demo" type="url" placeholder="Live demo · https://…"/>
 <button>E’lon qilish</button></form></details></>:<p>Post va izoh yozish uchun ochiq profil kerak.</p>}
 <form onSubmit={e=>{e.preventDefault();load()}}><input placeholder="Loyiha yoki muallif" value={query} onChange={e=>q(e.target.value)}/><button>Qidirish</button>
 <button type="button" onClick={()=>choose(filter==='saved'?'all':'saved')}>{filter==='saved'?'Barchasi':'Saqlanganlar'}</button></form></>}
 <p role="status">{message}</p>
 {data?.items.filter(i=>filter==='all'||i.saved).map(i=><Entry i={i} key={i.id} send={load}/>)}
 </>
}
function Notebook(){
 const [data,set]=useState(),[note,edit]=useState(null),[message,say]=useState(''),[q,search]=useState('')
 const pending=useRef(false)
 useEffect(()=>{api('notebook').then(set).catch(e=>say(e.message))},[])
 useEffect(()=>{
  if(!note?.dirty||pending.current)return
  const timer=setTimeout(async()=>{
   pending.current=true
   try{
    const r=await api('notebook',note)
    const saved={...note,...r,dirty:false}
    set(d=>({...d,notes:[saved,...d.notes.filter(x=>x.topic!==note.topic)]}))
    edit(x=>({...x,...r,dirty:x.memo!==note.memo}))
    say('Saqlandi')
   }catch(e){say(e.message)}finally{pending.current=false}
  },550)
  return ()=>clearTimeout(timer)
 },[note])
 return <><h2>Shaxsiy daftar</h2>
 <form onSubmit={e=>{e.preventDefault();const topic=fields(e).topic.trim();if(topic)edit(data.notes.find(i=>i.topic===topic)||{topic,memo:'',revision:0})}}>
 <input name="topic" required placeholder="Mavzu nomi" maxLength={90}/><button disabled={!data||note?.dirty}>Ochish</button></form>
 {note&&<><h3>{note.topic}</h3><textarea rows="9" value={note.memo} maxLength={12000} onChange={e=>{say('Saqlanmoqda…');edit({...note,memo:e.target.value,dirty:true})}}/></>}
 <p role="status">{message}</p><input placeholder="Daftardan qidirish" value={q} onChange={e=>search(e.target.value)}/>
 {data?.notes.filter(n=>(n.topic+n.memo).toLowerCase().includes(q.toLowerCase())).map(n=><button disabled={note?.dirty} key={n.topic} onClick={()=>edit(n)}>{n.topic}</button>)}
 <h3>Testdagi xatolar</h3>
 {data?.mistakes.map(m=><p key={m.topic}>{m.topic} · Savollar {JSON.parse(m.questions).join(', ')}</p>)}
 {data&&!data.mistakes.length&&<p>Hali xatolar qayd etilmagan.</p>}</>
}
export function Chat({staff=false}){
 const [person,pick]=useState(null),[items,set]=useState([]),[error,err]=useState('')
 const latest=useRef(0)
 async function load(content,attachment){
  const id=++latest.current
  try{
   const r=await api('mentor',{content,...attachment,...(staff?{student:person?.student||''}:{})})
   if(id===latest.current){set(r.items);err('')}
   return true
  }catch(e){err(e.message);return false}
 }
 useEffect(()=>{
  load()
  const id=setInterval(()=>{if(!document.hidden)load()},12000)
  return ()=>{clearInterval(id);latest.current++}
 },[person])
 const select=x=>{set([]);pick(x)}
 return <><h2>{staff?person?.name||'Yozishmalar':'Ustozga yozish'}</h2>
 <p>{error}</p>
 {staff&&!person?items.length?items.map(i=><button key={i.student} onClick={()=>select(i)}>{i.name} · {i.unread} yangi</button>):<p>Xabar yo‘q.</p>:<>
 {staff&&<button onClick={()=>select(null)}>Barcha chatlar</button>}
 <form key={person?.student} onSubmit={async e=>{e.preventDefault();const f=e.currentTarget,d=fields(e);let attachment
 if(d.file?.size){
  if(d.file.size>524288){err('Fayl 512 KB dan kichik bo‘lsin.');return}
  const file=await new Promise(resolve=>{const r=new FileReader();r.onload=()=>resolve(r.result.split(',')[1]);r.onerror=()=>resolve(null);r.readAsDataURL(d.file)})
  if(!file){err('Fayl o‘qilmadi.');return}
  attachment={file,filename:d.file.name}
 }
 if(!attachment&&!d.content.trim())return
 if(await load(d.content.trim()||'Fayl',attachment)&&f.elements.content.value===d.content)f.reset()}}>
 <label>Rasm, PDF yoki matn · 512 KB gacha<input type="file" name="file" accept=".jpg,.jpeg,.png,.webp,.txt,.pdf,.md"/></label><textarea name="content" placeholder="Xabar yoki kod" maxLength={4000}/><button>Yuborish</button></form>
 {items.map(i=><article key={i.id}><b>{i.teacher?'Ustoz':'O‘quvchi'} · {new Date(i.created*1000).toLocaleString('uz-UZ')}</b><pre>{i.content}</pre>{i.filename&&<p><a download href={'/api/chat-file/'+i.id}>{i.filename}</a></p>}{!!i.seen&&'O‘qildi'}</article>)}</>}
 </>
}
export function Reports(){
 const [list,set]=useState([]),[error,err]=useState('')
 async function load(body){try{set((await api('admin/reports',body)).items)}catch(e){err(e.message)}}
 useEffect(()=>{load()},[])
 return <><p>{error||(!list.length?'Shikoyat yo‘q.':'')}</p>{list.map(i=><article key={i.id}><b>{i.title}</b><pre>{[i.content,i.code,i.repo,i.demo].join('\n')}</pre>
 <button onClick={()=>confirm('O‘chirilsinmi?')&&load({id:i.id,remove:true})}>O‘chirish</button>
 <button onClick={()=>load({id:i.id})}>Qoldirish</button></article>)}</>
}
export default function Campus(){
 const [page,go]=useState('')
 const pages={'Hamjamiyat':<Community/>,'Daftar':<Notebook/>,'Ustoz':<Chat/>}
 return <section className="grad tools">{Object.keys(pages).map(k=><button key={k} aria-pressed={k===page} onClick={()=>go(k===page?'':k)}>{k}</button>)}{pages[page]}</section>
}

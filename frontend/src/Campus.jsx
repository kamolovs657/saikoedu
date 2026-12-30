import MemberPortrait from './MemberPortrait'
import Showcase from './Showcase'
import {Portrait,Banner} from './AtelierArt'
import Ornament from './Ornament'
import {Studio,Cover,Username} from './Studio'
import {Paint,ReelReports} from './Reels'
import {ProjectActions,SourceInput,SharedProject} from './Gallery'
import {Retry} from "./Control"
import {useState,useEffect,useRef} from 'react'
import {api,prepare} from './api'
import './certificate.css'
import './people.css'
const fields=e=>Object.fromEntries(new FormData(e.currentTarget))
function Links({links}){
 return Object.entries(links).map(([name,url])=>url?<a key={name} href={url} rel="noreferrer nofollow" target="_blank">{name} ↗ </a>:null)
}
function Entry({i,send}){

 const act=(action,other={})=>send({id:i.id,action,...other})
 function manage(x){
  return x.mine?<button onClick={()=>confirm('Izohlar bilan o‘chirilsinmi?')&&send({action:'delete',id:x.id})}>O‘chirish</button>:
   <button onClick={()=>send({action:'report',id:x.id})}>Shikoyat</button>
 }
 return <article>
 <a href={'/u/'+i.handle} target="_blank" rel="noreferrer">{i.nickname} · @{i.handle}</a>
 <p><small>{new Date(i.created*1000).toLocaleDateString('uz-UZ')}</small></p>
 <h3>{i.title}</h3>{i.picture&&<img alt={i.title} className="showpic" loading="lazy" src={'/api/project-image/'+i.id}/>}<small>{[i.category,i.stack].filter(Boolean).join(' · ')}</small><p style={{whiteSpace:'pre-wrap'}}>{i.content}</p>
 {(i.code||i.repo||i.demo||i.picture||i.category||i.stack)&&<ProjectActions item={i}/>}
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
export function PublicCard({handle,interactive=false,showcase=false}){
 return <Member key={handle} handle={handle.toLowerCase()} showcase={showcase} interactive={interactive}/>
}
function Member({handle,interactive,showcase}){
 const [data,set]=useState(),[error,err]=useState(''),[rel,link]=useState(null),[message,tell]=useState(''),[busy,wait]=useState(false)
 const [section,select]=useState('all'),[more,mark]=useState(true)
 const url='/u/'+encodeURIComponent(handle)
 useEffect(()=>{
  let active=true
  api('portfolio/'+encodeURIComponent(handle)).then(x=>{if(active)set(x)}).catch(()=>{if(active)err('Profil yopiq yoki topilmadi.')})
  if(interactive)api('connections/'+handle).then(x=>{if(active)link(x)}).catch(()=>{})
  return ()=>{active=false}
 },[handle,interactive])
 const x=data?.profile
 if(!x)return <p role="status">{error||'Profil yuklanmoqda…'}</p>
 async function follow(){
  wait(true)
  try{
   link(await api('connections/'+handle,{follow:!rel.following}))
   set(await api('portfolio/'+handle))
  }catch(e){tell(e.message)}finally{wait(false)}
 }
 async function share(){
  const address=location.origin+url
  try{
   if(navigator.share)await navigator.share({title:x.nickname,url:address})
   else{await navigator.clipboard.writeText(address);tell('Havola nusxalandi.')}
  }catch(e){if(e.name!=='AbortError')tell(address)}
 }
 const skills=[...new Set([x.languages,x.skills].filter(Boolean).join(',').split(/[,;]+/).map(v=>v.trim()).filter(Boolean))]
 const look=x.equipped||{}
 const projects=data.items.filter(i=>i.code||i.repo||i.demo||i.picture||i.category||i.stack)
 return <div className="person" style={x.color?{"--ink":x.color}:undefined}>
{interactive||showcase?<Showcase who={'@'+handle} avatar={x.avatar?'/api/portfolio/'+handle+'/image/avatar':null} name={x.nickname}><Cover x={x} member={interactive} path={'/api/portfolio/'+handle+'/image/cover'}/></Showcase>:<>
 {look.banner?<Banner id={look.banner}/>:<Cover x={x} member={interactive} path={'/api/portfolio/'+handle+'/image/cover'}/>}
 {look.avatar||look.frame?<div className="at-public">
  <div className="at-icon"><Portrait look={look} name={x.nickname} src={x.avatar?'/api/portfolio/'+handle+'/image/avatar':null}/></div>
 </div>:<div className="face" data-frame={x.outfit?.frame}>{x.avatar?<img alt="" src={'/api/portfolio/'+handle+'/image/avatar'}/>:x.nickname.slice(0,1).toUpperCase()}</div>}
 {look.ornament&&<Ornament id={look.ornament}/>}</>}
 <h2>{x.nickname}</h2><a href={url} target="_blank" rel="noreferrer"><Username x={x}/></a>
 <p>{x.bio}</p>
 <div className="metrics"><span><b>{x.followers}</b>Obunachi</span><span><b>{x.following}</b>Obuna</span><span><b>{x.projects??projects.length}</b>Loyiha</span></div>
 {rel&&!rel.me&&<button disabled={busy} onClick={follow}>{rel.following?'Obunadan chiqish':'Obuna bo‘lish'}</button>}
 <button onClick={share}>Ulashish</button>
 {message&&<p role="status">{message}</p>}
 <p><Links links={{GitHub:x.github,Portfolio:x.site}}/></p>
 {skills.length>0&&<div className="talents">{skills.map(v=><span key={v}>{v}</span>)}</div>}
 {x.achievements&&<><h3>{x.level}-daraja · {['Newbie','Junior Developer','Developer','Senior Developer','Architect','Master','Legendary Developer'][Math.max(0,Math.min(6,x.level-1))]}</h3>
 <p>{x.courses.join(' · ')}</p>
 <div className="metrics"><span><b>{x.achievements.done}</b>Dars</span><span><b>{x.achievements.works}</b>Amaliy ish</span><span><b>{x.awards.length}</b>Sertifikat</span></div>
 {x.awards.length>0&&<><h3>Sertifikatlar</h3>{x.awards.map(a=><p key={a.serial}><a href={'/verify/'+a.serial} target="_blank" rel="noreferrer">{a.title}{a.total?" · "+(100*a.completed/a.total).toFixed(1)+"%":""} ↗</a></p>)}</>}</>}

  {data.items.length>0&&<div className="me-tabs post-filter">{[['all','Barchasi'],['work','Loyihalar'],['posts','Postlar']].map(([k,label])=><button key={k} aria-pressed={section===k} onClick={()=>select(k)}>{label}</button>)}</div>}
 {data.items.filter(i=>section==='all'||(section==='work')===projects.includes(i)).map(i=><Entry i={i} key={i.id}/>)}
 {more&&data.items.length>=40&&<button disabled={busy} onClick={async()=>{wait(true);try{const r=await api('portfolio/'+handle+'?offset='+data.items.length);mark(r.items.length===40);set({...data,items:[...data.items,...r.items]})}catch(e){tell(e.message)}finally{wait(false)}}}>Yana ko‘rsatish</button>}</div>
}
export function Portfolio(){
 const id=new URLSearchParams(location.search).get('project')
 const handle=(location.pathname.split('/')[2]||'').toLowerCase()
 return <main className="verify-page"><section className="grad profile-view"><a href="/">SAIKO EDU</a>{id?<SharedProject handle={handle} id={id} Entry={Entry}/>:<PublicCard handle={handle}/>}</section></main>
}
function Pictures({x,reload}){
 const [message,say]=useState(''),[busy,wait]=useState(false)
 async function save(kind,image){
  const form=new FormData()
  form.set('kind',kind)
  if(image)form.set('image',image)
  else form.set('clear','1')
  wait(true)
  try{await api('profile-image',form);await reload();say('Rasm yangilandi.')}
  catch(e){say(e.message)}finally{wait(false)}
 }
 return <details><summary>Profil rasmi va muqova</summary>
 <p>JPG, PNG yoki WebP · 3 MB gacha. Ochiq profilda bu rasmlar hammaga ko‘rinadi.</p>
 {['avatar','cover'].map(k=><div key={k}><label>{k==='avatar'?'Profil rasmi':'Muqova rasmi'}
 <input disabled={busy} type="file" accept="image/png,image/jpeg,image/webp" onChange={e=>{const f=e.target.files[0];if(f)save(k,f);e.target.value=''}}/></label>
 {!!x[k]&&<button disabled={busy} onClick={()=>save(k,null)}>Rasmni olib tashlash</button>}</div>)}
 <p role="status">{busy?'Yuklanmoqda…':message}</p></details>
}
function Community({page,go,refresh}){
 const settings=page==='Tahrirlash',own=page==='Loyihalarim',gallery=page==='Project Gallery'
 const [saving,save]=useState(false),[revision,resetCode]=useState(0)
 const [data,set]=useState(),[query,q]=useState(''),[message,say]=useState(''),[filter,choose]=useState(own?'mine':gallery?'show':'all')
 const ticket=useRef(0)
 async function load(body,search=query,mode=filter,more=false){
  const id=++ticket.current
  try{
   if(body)await api('community',body)
   const r=settings?await api('my-card'):await api('community?'+new URLSearchParams({q:search,mode,offset:more?data.items.length:0}))
   if(id!==ticket.current)return
   set({...r,more:r.items?.length===40,items:more?[...new Map([...data.items,...r.items].map(i=>[i.id,i])).values()]:r.items})
   say(body?.action==='report'?'Shikoyat adminga yuborildi.':body?'Saqlandi.':'')
   return true
  }catch(e){say(e.message);return false}
 }
 useEffect(()=>{load()},[])
 const x=data?.profile
 return <><h2>{settings?'Profilni tahrirlash':own?'Loyihalarim va postlarim':gallery?'Project Gallery':'SAIKO Community'}</h2>
 {!data&&!message&&<div className="skeleton">Yuklanmoqda…</div>}
 {data&&<>
  {settings?<><button onClick={()=>go('Profilim')}>‹ Profilga qaytish</button>
 {x?<Pictures x={x} reload={()=>load()}/>:<p>Avval ism va username kiriting. Saqlagach rasm qo‘sha olasiz.</p>}
 <form onSubmit={async e=>{e.preventDefault();const d=fields(e);save(true);const ok=await load({...d,action:'profile',visible:!!d.visible,study:!!d.study});save(false);if(ok){refresh();go('Profilim')}}}>
 <label>Username · 3–24 ta kichik lotin harfi, raqam yoki _. Harf bilan boshlang. Keyin o‘zgarmaydi.<input autoCapitalize="none" autoComplete="off" required pattern="[a-z][a-z0-9_]{2,23}" name="handle" readOnly={!!x} defaultValue={x?.handle} placeholder="kamolov"/></label>
 <label>Ism-familiya yoki taxallus<input required name="nickname" maxLength={50} defaultValue={x?.nickname}/></label>
 <Paint initial={x?.color}/>
 <label>Men haqimda<textarea name="bio" maxLength={600} defaultValue={x?.bio}/></label>
 <label>Dasturlash tillari<input name="languages" maxLength={140} defaultValue={x?.languages} placeholder="Python, JavaScript"/></label>
 <label>Ko‘nikmalar<input name="skills" maxLength={180} defaultValue={x?.skills}/></label>
 <label>GitHub<input type="url" name="github" placeholder="https://github.com/…" defaultValue={x?.github}/></label>
 <label>Portfolio<input type="url" name="site" placeholder="https://…" defaultValue={x?.site}/></label>
 <p>Telefon, parol va manzilingizni yozmang. Voyaga yetmagan bo‘lsangiz, ota-onangiz bilan kelishing.</p>
 <label><input type="checkbox" name="visible" defaultChecked={!!x?.visible}/> Profilim va postlarim internetda hammaga ko‘rinsin</label>
 <label><input type="checkbox" name="study" defaultChecked={!!x?.study}/> Darajam, kurslarim, yutuqlarim va sertifikatlarim ochiq profilda ko‘rinsin</label>
 <button disabled={saving}>{saving?'Saqlanmoqda…':'Profilni saqlash'}</button></form></>:<>
 {x?.visible?<><p><a href={'/u/'+x.handle} target="_blank" rel="noreferrer">Portfolio · <Username x={x}/></a></p>
 <details open={own}><summary>+ Loyiha yoki post joylash</summary>
 <form onSubmit={async e=>{e.preventDefault();const f=e.currentTarget;const body=new FormData(f);body.set('action','post');save(true);if(await load(body,'',own?'mine':gallery?'show':'all')){f.reset();resetCode(v=>v+1);q('');choose(own?'mine':gallery?'show':'all');f.parentElement.open=false}save(false)}}>
 <input name="title" required maxLength={90} placeholder="Sarlavha"/><textarea required name="content" maxLength={2000} placeholder="Tavsif va texnologiyalar"/>
 <input name="category" placeholder="Kategoriya · masalan, Web" maxLength={55}/><input name="stack" placeholder="Texnologiyalar" maxLength={150}/>
 <label>Loyiha rasmi · 3 MB gacha<input type="file" accept="image/jpeg,image/png,image/webp" name="image"/></label>
 <SourceInput key={revision}/><input name="repo" type="url" placeholder="https://github.com/…"/><input name="demo" type="url" placeholder="Live demo · https://…"/>
 <button disabled={saving}>E’lon qilish</button></form></details></>:<p>Post va izoh yozish uchun ochiq profil kerak. <button onClick={()=>go('Tahrirlash')}>Sozlash</button></p>}
 {!own&&<form onSubmit={e=>{e.preventDefault();load()}}><input placeholder="Loyiha yoki muallif" value={query} onChange={e=>q(e.target.value)}/><button>Qidirish</button>
 {['all','show','saved'].map((v,j)=><button type="button" key={v} aria-pressed={filter===v} onClick={()=>{choose(v);load(null,query,v)}}>{['Barchasi','Project Gallery','Saqlanganlar'][j]}</button>)}</form>}</>}</>}
 <p role="status">{message}</p>
 {data?.people?.length>0&&<div className="segments">{data.people.map(x=><a key={x.handle} target="_blank" rel="noreferrer" href={'/u/'+x.handle}>{x.nickname} · <Username x={x}/></a>)}</div>}
 {data?.items?.length===0&&!settings&&<p>Hozircha hech narsa topilmadi.</p>}
 {data?.items?.map(i=><Entry i={i} key={i.id} send={load}/>)}{data?.more&&<button onClick={()=>load(null,query,filter,true)}>Yana ko‘rsatish</button>}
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
 {note&&<><h3>{note.topic}</h3>
 {note.revision>0&&<button disabled={note.dirty} aria-pressed={!!note.starred} onClick={async()=>{
  const next={...note,starred:!note.starred}
  try{await api('notebook',{topic:note.topic,favorite:next.starred})
   set(d=>({...d,notes:d.notes.map(v=>v.topic===note.topic?{...v,starred:next.starred}:v)}))
   edit(v=>v?.topic===note.topic?{...v,starred:next.starred}:v)
  }catch(e){say(e.message)}
 }}>{note.starred?'★ Muhimlardan olish':'☆ Muhim deb belgilash'}</button>}<textarea rows="9" value={note.memo} maxLength={12000} onChange={e=>{say('Saqlanmoqda…');edit({...note,memo:e.target.value,dirty:true})}}/></>}
 <p role="status">{message}</p><input placeholder="Daftardan qidirish" value={q} onChange={e=>search(e.target.value)}/>
 {data?.notes.filter(n=>(n.topic+n.memo).toLowerCase().includes(q.toLowerCase())).map(n=><button disabled={note?.dirty} key={n.topic} onClick={()=>edit(n)}>{n.starred?'★ ':''}{n.topic}</button>)}
 <h3>Testdagi xatolar</h3>
 {data?.mistakes.length>0&&<Retry mistakes={data.mistakes}/>}
 {data&&!data.mistakes.length&&<p>Hali xatolar qayd etilmagan.</p>}</>
}
export function Chat({staff=false}){
 const [person,pick]=useState(null),[items,set]=useState([]),[error,err]=useState('')
 const [student,identify]=useState(null)
 const latest=useRef(0)
 async function load(content,attachment){
  const id=++latest.current
  try{
   const r=staff&&!person&&!content&&!attachment?await api('admin/mentor-inbox'):await api('mentor',{content,...attachment,...(staff?{student:person?.student||''}:{})})
   if(id===latest.current){set(r.items);identify(r.student||null);err('')}
   return true
  }catch(e){err(e.message);return false}
 }
 useEffect(()=>{
  load()
  const id=setInterval(()=>{if(!document.hidden)load()},12000)
  return ()=>{clearInterval(id);latest.current++}
 },[person])
 const select=x=>{set([]);identify(null);pick(x)}
 return <><h2 className="mp-line">{staff&&person&&<MemberPortrait person={student||person} size={54}/>}{staff?person?.name||'Yozishmalar':'Ustozga yozish'}</h2>
 <p>{error}</p>
 {staff&&!person?items.length?items.map(i=><button className="mp-line mp-inbox" key={i.student} onClick={()=>select(i)}><MemberPortrait person={i} size={50}/><span>{i.name} · {i.unanswered?"Javob kutilmoqda":i.unread+" yangi"}</span></button>):<p>Xabar yo‘q.</p>:<>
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
 {items.map(i=><article className="mp-mentor" key={i.id}><b className="mp-line">{!i.teacher&&<MemberPortrait person={student||person||{}} size={42}/>}<span>{i.teacher?'Ustoz':student?.name||'O‘quvchi'} · {new Date(i.created*1000).toLocaleString('uz-UZ')}</span></b><pre>{i.content}</pre>{i.filename&&<p><a download href={'/api/chat-file/'+i.id}>{i.filename}</a></p>}{!!i.seen&&'O‘qildi'}</article>)}</>}
 </>
}
export function Reports(){
 const [list,set]=useState([]),[error,err]=useState('')
 async function load(body){try{set((await api('admin/reports',body)).items)}catch(e){err(e.message)}}
 useEffect(()=>{load()},[])
 return <><ReelReports/><p>{error||(!list.length?'Postlarga shikoyat yo‘q.':'')}</p>{list.map(i=><article key={i.id}><b>{i.title}</b><pre>{[i.content,i.code,i.repo,i.demo].join('\n')}</pre>
 <button onClick={()=>confirm('O‘chirilsinmi?')&&load({id:i.id,remove:true})}>O‘chirish</button>
 <button onClick={()=>load({id:i.id})}>Qoldirish</button></article>)}</>
}
function Circle({kind}){
 const [list,set]=useState(),[error,err]=useState('')
 useEffect(()=>{api('my-circle/'+kind).then(r=>set(r.items)).catch(e=>err(e.message))},[kind])
 if(!list)return <p role="status">{error||'Yuklanmoqda…'}</p>
 return <div className="circle-links">{list.map(i=><a href={'/u/'+i.handle} key={i.handle} target="_blank" rel="noreferrer">
 {i.avatar&&<img alt="" width="40" height="40" src={'/api/portfolio/'+i.handle+'/image/avatar'}/>}
 <span>{i.nickname}<small>@{i.handle}</small></span>↗</a>)}<small>{list.length?'Faqat ochiq profillar ko‘rsatilgan.':'Hozircha ochiq profil yo‘q.'}</small></div>
}
function MyCard({me,courses,edit,go,revision,refresh,design}){
 const [data,set]=useState(),[error,err]=useState(''),[circle,see]=useState(''),[message,say]=useState('')
 function load(){err('');prepare('showcase/self');api('my-card').then(set).catch(e=>err(e.message))}
 useEffect(load,[revision])
 if(!data)return error?<p>{error} <button onClick={load}>Qayta urinish</button></p>:<div className="skeleton" role="status">Profil yuklanmoqda…</div>
 const x=data.profile||{}
 const skills=[...new Set([x.skills,x.languages].filter(Boolean).join(',').split(/[,;]+/).map(s=>s.trim()).filter(Boolean))]
 const url=x.visible?location.origin+'/u/'+x.handle:''
 async function share(){
  try{if(navigator.share)await navigator.share({title:x.nickname,url})
   else{await navigator.clipboard.writeText(url);say('Havola nusxalandi.')}}
  catch(e){if(e.name!=='AbortError')say(url)}
 }
 return <section className="person my-card" style={x.color?{"--ink":x.color}:undefined}>
<Showcase design={design} avatar={x.avatar?'/api/my-card/image/avatar?v='+revision:me.photo?'/api/avatar/'+me.photo:null} name={x.nickname||me.name}><Cover x={x} member path={'/api/my-card/image/cover?v='+revision}/></Showcase>
 <div className="identity"><h2>{x.nickname||me.name}</h2><span>{x.visible?'Ochiq':'Yopiq'}</span></div>
 {x.handle&&<small><Username x={x}/></small>}
 {x.bio&&<p>{x.bio}</p>}
 <div className="talents">{skills.map(i=><span key={i}>{i}</span>)}</div>
 <div className="metrics">{[['followers','Obunachi'],['following','Obuna'],['projects','Loyiha']].map(([key,label])=><button key={key} aria-pressed={circle===key} onClick={()=>key==='projects'?go('Loyihalarim'):see(circle===key?'':key)}><b>{x[key]||0}</b>{label}</button>)}</div>
 {circle&&<Circle key={circle} kind={circle}/>}
 <div className="me-actions"><button onClick={edit}>{x.handle?'Rasm va ma’lumotlar':'Profil yaratish'}</button>
 {url?<button onClick={share}>Ulashish</button>:<button onClick={()=>go('Daftar')}>Daftarim</button>}</div>
 {message&&<p role="status">{message}</p>}
 {url?<a className="view-as" href={url} target="_blank" rel="noreferrer">Portfolio · <Username x={x}/></a>:<p className="privacy-note">Portfolio yopiq. Ism-familiyangiz va Coin natijangiz ichki reytingda ko‘rinadi.</p>}
 <p><Links links={{GitHub:x.github,Portfolio:x.site}}/></p>
 <Studio x={x} reload={load} refresh={refresh}/>
 <div className="me-study"><strong>{me.name} · {me.xp} XP · #{me.rank}</strong>
 <small>{courses.map(c=>c.title).join(' · ')}</small><small>Ustoz · {me.mentor}</small></div>

 </section>
}
export default function Campus({settings=false,me,courses,refresh}){
 const [page,change]=useState(settings?'Tahrirlash':'Profilim')
 const [rev,bump]=useState(0)
 const [design,customize]=useState(0)
 const go=k=>{customize(0);change(k);window.scrollTo(0,0)}
 const links=['Profilim','Project Gallery','Hamjamiyat','Daftar','Ustoz']
 return <section className="grad tools account-tools">
 <div className="me-tabs">{links.map(k=><button key={k} aria-pressed={page===k} onClick={()=>go(k)}>{k}</button>)}</div>
 {page==='Profilim'?<><div className="profile-actions">
 <button onClick={()=>go('Tahrirlash')}>Profilni tahrirlash</button>
 <button onClick={()=>customize(n=>n+1)}>Dizayn va ramka</button>
 </div><MyCard design={design} refresh={refresh} me={me} courses={courses} edit={()=>go('Tahrirlash')} go={go} revision={rev}/>
 <button className="my-work" onClick={()=>go('Project Gallery')}>Project Gallery · Kod ulashish →</button>
 <button className="my-work" onClick={()=>go('Loyihalarim')}>Loyihalarim va postlarim →</button></>:
 page==='Daftar'?<Notebook/>:page==='Ustoz'?<Chat/>:
 <Community key={page} page={page} go={go} refresh={()=>{bump(n=>n+1);refresh?.()}}/>}
 </section>
}

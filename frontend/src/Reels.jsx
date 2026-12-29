import {useState,useRef,useEffect} from 'react'
import {FiHeart,FiFlag,FiTrash2,FiPlus,FiVolumeX,FiVolume2,FiPlay,FiPause,FiFilm} from 'react-icons/fi'
import {api} from './api'
import './reels.css'
const MB=1048576
export function Paint({initial}){
 const [color,set]=useState(initial||'#2858ca')
 return <fieldset className="paint"><legend>Profil foni</legend>
 <div className="skyline" style={{'--ink':color}}><span>SAIKO EDU</span></div>
 <div>{['#2858ca','#007c72','#8847cd','#c73d77','#bb541e','#253454'].map((v,i)=><button key={v} type="button" aria-label={['Ko‘k','Zumrad','Binafsha','Pushti','Zarg‘aldoq','Tun'][i]} aria-pressed={color===v} onClick={()=>set(v)} style={{background:v}}/>)}
 <input type="color" aria-label="Boshqa rang" name="color" value={color} onChange={e=>set(e.target.value)}/></div></fieldset>
}
function Upload({done}){
 const [progress,set]=useState(null),[error,err]=useState(''),[preview,show]=useState('')
 const ref=useRef()
 useEffect(()=>()=>{if(preview)URL.revokeObjectURL(preview)},[preview])
 async function send(e){
  e.preventDefault()
  const f=e.currentTarget,file=f.elements.clip.files[0]
  if(!ref.current?.videoWidth)return err('Video ochilmadi. H.264 MP4 yoki WebM tanlang.')
  let id
  set(0);err('')
  try{
   id=(await api('reels',{caption:f.elements.caption.value,size:file.size})).id
   for(let pos=0;pos<file.size;pos+=MB){
    const body=new FormData();body.set('clip',file.slice(pos,pos+MB),'clip')
    await api('reels/'+id+'/part/'+pos/MB,body)
    set(Math.min(99,Math.round((pos+MB)/file.size*100)))
   }
   await api('reels/'+id,{action:'publish'});done()
  }catch(e){err(e.message)}finally{set(null)}
 }
 return <form className="clip-upload" onSubmit={send}><b>Video joylash</b>
 <small>MP4 yoki WebM · 32 MB gacha. Ochiq profil kerak. Videoni platformadagi o‘quvchilar ko‘radi. Faqat o‘zingizga tegishli, shaxsiy ma’lumotsiz video joylang.</small>
 <input type="file" required aria-label="Video tanlang" name="clip" accept="video/mp4,video/webm" disabled={progress!==null} onChange={e=>{
  const f=e.target.files[0];show('');err('')
  if(!f)return
  if(f.size>32*MB||f.size<16){e.target.value='';return err('Video hajmini tekshiring. Eng ko‘pi 32 MB.')}
  show(URL.createObjectURL(f))
 }}/>
 {preview&&<video ref={ref} src={preview} controls muted playsInline onError={()=>err('Video ochilmadi. H.264 MP4 yoki WebM tanlang.')}/>}
 <input name="caption" maxLength={240} placeholder="Videoga izoh" disabled={progress!==null}/>
 {error&&<p role="alert">{error}</p>}
 <button disabled={progress!==null||!preview}>{progress===null?'Videoni joylash':'Yuklanmoqda · '+progress+'%'}</button></form>
}
function Clip({item,remove}){
 const video=useRef(),[playing,play]=useState(false),[muted,mute]=useState(true),[liked,like]=useState(!!item.liked),[busy,lock]=useState(false),[error,err]=useState('')
 useEffect(()=>{
  const v=video.current
  function stop(){v.pause();v.muted=true;mute(true)}
  const watch=new IntersectionObserver(([e])=>{
   if(e.intersectionRatio<0.65||document.hidden)stop()
   else if(!navigator.connection?.saveData&&!matchMedia('(prefers-reduced-motion: reduce)').matches)v.play().catch(()=>{})
  },{threshold:[0,.65]})
  watch.observe(v)
  document.addEventListener('visibilitychange',stop)
  return ()=>{watch.disconnect();document.removeEventListener('visibilitychange',stop);v.pause()}
 },[])
 async function act(action){
  if(action==='delete'&&!confirm('Videoni butunlay o‘chirasizmi?'))return
  if(action==='report'&&!confirm('Videoni yashirib, adminga shikoyat yuborasizmi?'))return
  lock(true)
  try{await api('reels/'+item.id,{action})
   if(action==='delete'||action==='report')remove()
   else like(action==='like')
  }catch(e){err(e.message)}finally{lock(false)}
 }
 function toggle(){const v=video.current;if(!v.paused)v.pause();else v.play().catch(()=>err('Bu video ochilmadi.'))}
 return <article className="short-video">
 <video ref={video} src={'/api/reels/'+item.id+'/video'} loop muted={muted} playsInline preload="none" onClick={toggle} onPlay={()=>play(true)} onPause={()=>play(false)} onError={()=>err('Video yuklanmadi yoki yashirilgan.')}/>
 <div className="short-actions">
 <button aria-label={playing?'To‘xtatish':'Ijro etish'} onClick={toggle}>{playing?<FiPause/>:<FiPlay/>}</button>
 <button aria-label={muted?'Ovoz yoqish':'Ovozni o‘chirish'} onClick={()=>mute(!muted)}>{muted?<FiVolumeX/>:<FiVolume2/>}</button>
 <button disabled={busy} aria-label="Yoqdi" aria-pressed={liked} onClick={()=>act(liked?'unlike':'like')}><FiHeart fill={liked?'#ff477a':'none'}/><small>{item.likes+Number(liked)-Number(!!item.liked)}</small></button>
 <button disabled={busy} aria-label={item.mine?'Videoni o‘chirish':'Shikoyat'} onClick={()=>act(item.mine?'delete':'report')}>{item.mine?<FiTrash2/>:<FiFlag/>}</button></div>
 <div className="short-credit"><a href={'/u/'+item.handle} target="_blank" rel="noreferrer">{!!item.avatar&&<img loading="lazy" alt="" src={'/api/portfolio/'+item.handle+'/image/avatar'}/>}@{item.handle}</a>
 <div>{error||item.caption}</div></div></article>
}
export function Reels({handle='',own=false,setup}){
 const [data,set]=useState(null),[more,next]=useState(false),[open,show]=useState(false),[error,err]=useState(''),[busy,wait]=useState(false)
 const mine=own||!handle
 async function load(before=0){
  err('');wait(true)
  try{const {items}=await api('reels?user='+encodeURIComponent(handle)+'&before='+before)
   set(prev=>before?[...prev,...items]:items);next(items.length===10)
  }catch(e){err(e.message)}finally{wait(false)}
 }
 useEffect(()=>{load()},[handle])
 return <section className="clips">
 <div className="clip-bar"><b><FiFilm/> {own?'Videolarim':'Reels'}</b>{mine&&<button onClick={()=>show(!open)}>{open?'Yopish':<><FiPlus/>Video</>}</button>}</div>
 {open?<><Upload done={()=>{show(false);load()}}/>{setup&&<button onClick={setup}>Profilni sozlash</button>}</>:<>
 {error?<button onClick={()=>load()}>{error} · Qayta urinish</button>:data===null?<p>Yuklanmoqda…</p>:!data.length?<p>Hozircha video yo‘q.</p>:null}
 {!!data?.length&&<div className="clip-feed">{data.map(i=><Clip key={i.id} item={i} remove={()=>set(d=>d.filter(x=>x.id!==i.id))}/>)}</div>}
 {more&&<button disabled={busy} onClick={()=>load(data?.[data.length-1]?.id)}>Yana ko‘rsatish</button>}</>}
 </section>
}
export function ReelReports(){
 const [items,set]=useState([]),[error,err]=useState('')
 async function load(body){try{set((await api('admin/reels',body)).items)}catch(e){err(e.message)}}
 useEffect(()=>{load()},[])
 return <>{error}{items.map(x=><article key={x.id}><b>{x.nickname} · Reels</b><p>{x.caption}</p>
 <video controls playsInline preload="none" style={{width:'100%',maxHeight:'50vh'}} src={'/api/admin/reels/'+x.id+'/video'}/>
 <button onClick={()=>load({id:x.id})}>Shikoyatni yopish</button><button onClick={()=>confirm('Videoni o‘chirasizmi?')&&load({remove:true,id:x.id})}>Videoni o‘chirish</button></article>)}</>
}

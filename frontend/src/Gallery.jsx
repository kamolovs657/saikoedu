import {useState,useEffect} from 'react'
import {api} from './api'
import './gallery.css'

export function SourceInput(){
 const [info,set]=useState('')
 async function read(e){
  const input=e.target,file=input.files[0],form=input.form
  if(!file)return
  input.value=''
  if(file.size>32768||!/[.](html?|css|js|jsx|ts|tsx|py|sql|json|java|cpp|c|txt)$/i.test(file.name)){
   set('32 KB gacha bo‘lgan kod faylini tanlang.');return
  }
  try{
   const code=new TextDecoder('utf-8',{fatal:true}).decode(await file.arrayBuffer())
   if(!code.trim()||code.includes('\0'))throw Error()
   if(!input.isConnected)return
   if(form.elements.code.value&&!confirm('Yozilgan kod fayl mazmuni bilan almashtirilsinmi?'))return
   form.elements.code.value=code
   if(!form.elements.stack.value)form.elements.stack.value=file.name.split('.').pop().toUpperCase()
   set(file.name+' · Yuklandi. E’lon qilishdan oldin kodni tekshiring.')
  }catch{set('Faylni UTF-8 matn ko‘rinishida saqlang.')}
 }
 return <div className="project-box"><label>Kod yuklash · 32 KB gacha
 <input type="file" accept=".html,.htm,.css,.js,.jsx,.ts,.tsx,.py,.sql,.json,.java,.cpp,.c,.txt" onChange={read}/></label>
 <textarea name="code" maxLength={32768} spellCheck={false} placeholder="Yoki kodni shu yerga yozing" aria-label="Loyiha kodi"/>
 <small>Ochiq profilda kodni hamma ko‘radi. Parol, token va shaxsiy ma’lumotlarni olib tashlang.</small>
 <div role="status">{info}</div></div>
}

export function ProjectActions({item}){
 const [status,say]=useState(''),[source,set]=useState(''),[busy,wait]=useState(false)
 const url=location.origin+'/u/'+encodeURIComponent(item.handle)+'?project='+item.id
 async function share(){
  try{
   if(navigator.share)await navigator.share({title:item.title,url})
   else{await navigator.clipboard.writeText(url);say('Loyiha havolasi nusxalandi.')}
  }catch(e){if(e.name!=='AbortError')say(url)}
 }
 async function reveal(){
  if(source){set('');return}
  wait(true);say('')
  try{set(item.extended?(await api('gallery/'+item.id)).item.code:item.code)}
  catch(e){say(e.message)}finally{wait(false)}
 }
 return <div className="project-box">
 {item.code&&<button disabled={busy} onClick={reveal}>{source?'Kodni yopish':busy?'Yuklanmoqda…':'Kodni ochish'}</button>}
 <button onClick={share}>Ulashish ↗</button>
 {source&&<><pre tabIndex={0}><code>{source}</code></pre>
 <button onClick={async()=>{try{await navigator.clipboard.writeText(source);say('Kod nusxalandi.')}catch{say('Kodni belgilab nusxalang.')}}}>Kodni nusxalash</button>
 <button onClick={()=>{
  const link=document.createElement('a')
  link.href=URL.createObjectURL(new Blob([source],{type:'text/plain;charset=utf-8'}))
  link.download='SAIKO-'+item.id+'.txt';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),30000)
 }}>TXT yuklash</button></>}
 <div role="status">{status}</div></div>
}

export function SharedProject({id,handle,Entry}){
 const [item,set]=useState(null),[error,say]=useState('')
 useEffect(()=>{
  let active=true
  api('gallery/'+encodeURIComponent(id)).then(r=>{
   if(r.item.handle!==handle)throw Error()
   if(active)set(r.item)
  }).catch(()=>{if(active)say('Loyiha topilmadi yoki profil yopilgan.')})
  return ()=>{active=false}
 },[id,handle])
 return <><h1>Project Gallery</h1>{item?<Entry i={item}/>:<p>{error||'Yuklanmoqda…'}</p>}
 <a href={'/u/'+encodeURIComponent(handle)}>Portfolio →</a></>
}

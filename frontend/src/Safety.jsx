import {useState} from 'react'
import {api} from './api'
import './safety.css'

export default function Safety({admin=false,bump}){
 const [data,set]=useState(),[archive,list]=useState([]),[msg,say]=useState('')
 const [password,pw]=useState(''),[code,otp]=useState(''),[secret,key]=useState(''),[recovery,save]=useState('')
 const [busy,wait]=useState(false)
 async function update(fn){
  if(busy)return
  wait(true);say('')
  try{
   if(fn)await fn()
   set(await api('devices'))
   if(admin)list((await api('admin/archive')).items)
  }catch(e){say(e.message)}finally{wait(false)}
 }
 async function factor(){
  const r=await api('admin/factor',{mode:secret?'confirm':'start',password,code})
  if(r.secret)key(r.secret)
  if(r.recovery){save(r.recovery);key('');pw('');otp('')}
 }
 return <details className="edu-safe" onToggle={e=>{if(e.currentTarget.open)update();else{pw('');key('');otp('');save('')}}}>
  <summary>{admin?'Himoya, qurilmalar va arxiv':'Hisobga kirgan qurilmalar'}</summary>
  {msg&&<p role="alert">{msg}</p>}
  {busy&&<small>Tekshirilmoqda…</small>}
  {admin&&data&&<><h3>Ikki bosqichli himoya · {data.mfa?'yoqilgan':'o‘chiq'}</h3>
   {!data.mfa&&<form onSubmit={e=>{e.preventDefault();update(factor)}}>
   <input required type="password" autoComplete="current-password" aria-label="Joriy parol" placeholder="Joriy parol" value={password} onChange={e=>pw(e.target.value)}/>
   {secret&&<><p>Autentifikator ilovasiga vaqtga asoslangan yangi kalit kiriting. Kalitni hech kimga bermang.</p><code>{secret}</code>
   <input required inputMode="numeric" pattern="[0-9]{6}" aria-label="Tasdiqlash kodi" placeholder="6 xonali kod" value={code} onChange={e=>otp(e.target.value)}/></>}
   <button disabled={busy}>{secret?'Kodni tasdiqlash':'Autentifikator ulash'}</button></form>}
   {recovery&&<div role="alert">Tiklash kodini hozir xavfsiz joyga saqlang. U bir marta ko‘rsatiladi. Parol bilan ishlatilsa, himoyani qayta ulash kerak.<code>{recovery}</code></div>}</>}
  {data&&<h3>Qurilmalar · {data.items.length}</h3>}
  {data?.items.map(d=><div key={d.id}><small>{d.agent||'Noma’lum qurilma'}</small><p>{new Date(d.started*1000).toLocaleString()} · {d.id===data.current?'Shu qurilma':<button disabled={busy} onClick={()=>update(()=>api('devices/revoke',{id:d.id}))}>Chiqarish</button>}</p></div>)}
  {admin&&<><h3>O‘quvchilar arxivi · 30 kun</h3>
  {!archive.length&&<p>Tiklash mumkin bo‘lgan hisob yo‘q.</p>}
  {archive.map(x=><div key={x.phone}>{x.name} · {x.phone} · {new Date((x.archived+2592000)*1000).toLocaleDateString()} gacha <button disabled={busy} onClick={()=>update(async()=>{await api('admin/archive/restore',{phone:x.phone});bump()})}>Tiklash</button></div>)}</>}
 </details>
}

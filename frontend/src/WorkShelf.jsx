import {useState} from 'react'
import {api} from './api'
export default function WorkShelf({card,path,own,update}){
 const [busy,wait]=useState(false),[error,say]=useState(''),[kind,choose]=useState('link')
 async function save(data,form){
  if(busy)return
  wait(true);say('')
  try{await api('profile-work',data);form?.reset();update(await api(path))}
  catch(e){say(e.message)}finally{wait(false)}
 }
 if(!own&&!card.work?.length)return null
 return <section className="sc-work">
 <strong>Saytlar va sertifikatlar</strong>
 {card.work?.map(w=><div key={w.id}>
 <a href={w.link||'/api/'+path+'/certificate/'+w.id} target="_blank" rel="noopener noreferrer">
 {!w.link&&<img loading="lazy" alt="" src={'/api/'+path+'/certificate/'+w.id}/>}{w.title} ↗</a>
 {own&&<button type="button" disabled={busy} aria-label={w.title+' ni olib tashlash'} onClick={()=>{if(confirm('Profilingizdan olib tashlansinmi?')){const d=new FormData();d.set('remove',w.id);save(d)}}}>×</button>}</div>)}
 {own&&<details><summary>+ Ish qo‘shish · {card.work?.length||0}/{card.premium?30:3}</summary>
 <form onSubmit={e=>{e.preventDefault();save(new FormData(e.currentTarget),e.currentTarget)}}>
 <small>Profilni ko‘ra oladiganlarga ochiq. Shaxsiy ma’lumotli hujjat yuklamang.</small>
 <select aria-label="Ish turi" value={kind} onChange={e=>choose(e.target.value)}><option value="link">Sayt</option><option value="image">Sertifikat · 3 MB gacha</option></select>
 <input required name="title" maxLength={75} placeholder="Nomi"/>
 {kind==='link'?<input required type="url" name="link" placeholder="https://" maxLength={500}/>:<input required type="file" name="file" accept="image/png,image/jpeg,image/webp"/>}
 <button disabled={busy}>{busy?'Yuklanmoqda…':'Saqlash'}</button></form></details>}
 {error&&<p role="alert">{error}</p>}</section>
}

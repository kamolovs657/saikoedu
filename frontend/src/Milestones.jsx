import {useState,useEffect} from 'react'
import Certificate from './Certificate'
import {api} from './api'
import './milestones.css'

export default function Milestones({courses,preview,section}){
 const [items,set]=useState(null),[award,show]=useState(null),[busy,wait]=useState(false),[error,err]=useState('')
 const available=courses.filter(c=>c.sections.length>1)
 const ready=available.flatMap(c=>c.sections.filter(s=>(!section||section.id===s.id)&&s.topics.length&&s.topics.every(t=>t.status==='done')))
 useEffect(()=>{
  if(preview||(!ready.length&&section))return
  let active=true
  api('section-awards').then(r=>{if(active)set(r.items)}).catch(e=>{if(active)err(e.message)})
  return ()=>{active=false}
 },[preview,section?.id,ready.length])
 if(preview||(!ready.length&&section)||(!available.length&&!items?.length&&!error))return null
 async function issue(e){
  e.preventDefault()
  const d=Object.fromEntries(new FormData(e.currentTarget))
  if(busy||!confirm(d.first+' '+d.last+' — ism va familiyangiz to‘g‘rimi? Sertifikat shu nom bilan bir marta beriladi.'))return
  wait(true);err('')
  try{
   const a=await api('section-awards',d)
   set(list=>[a,...list.filter(x=>x.section!==a.section)])
   show(a)
  }catch(e){err(e.message)}finally{wait(false)}
 }
 return <div className="mini-awards">
 <h3>Bo‘lim sertifikatlari</h3>
 {!section&&available.map(c=>{
   const topics=c.sections.flatMap(s=>s.topics).filter(t=>!t.is_final)
   const n=topics.filter(t=>t.status==='done').length
   return <div key={c.id}><b>{c.title} · {+(100*n/(topics.length||1)).toFixed(1)}%</b>
   <progress max={topics.length||1} value={n}/><small>{n} / {topics.length} dars</small></div>
 })}
 {!items&&!error&&<p>Yuklanmoqda…</p>}
 {items&&ready.filter(s=>!items.some(a=>a.section===s.id)).map(s=><details key={s.id} open={!!section||ready.length===1}>
  <summary>{s.title} · Sertifikat olish</summary>
  <form onSubmit={issue}>
   <input type="hidden" name="section" value={s.id}/>
   <label>Ism<input required name="first" minLength={2} maxLength={40} autoComplete="given-name"/></label>
   <label>Familiya<input required name="last" minLength={2} maxLength={40} autoComplete="family-name"/></label>
   <small>QR orqali ismingiz, familiya bosh harfi va sertifikat berilgan paytdagi natija ko‘rinadi.</small>
   <button disabled={busy}>Sertifikat yaratish</button>
  </form></details>)}
 {items?.filter(a=>!section||a.section===section.id).map(a=><button key={a.serial} onClick={()=>show(a)}>{a.title} · {a.percent}% ↗</button>)}
 {items&&!items.length&&!ready.length&&<p>Bo‘limni to‘liq yakunlaganingizda shu yerda ism va familiyangizni kiritasiz.</p>}
 {error&&<p role="alert">{error}</p>}
 {award&&<Certificate award={award} close={()=>show(null)}/>}
 </div>
}

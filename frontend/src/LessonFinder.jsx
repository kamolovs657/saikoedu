import {useState} from 'react'
import {FiSearch,FiChevronRight,FiLock} from 'react-icons/fi'
import {prepare} from './api'
import './lessonFinder.css'

const normalize=s=>s.toLowerCase().replace(/[‘’ʻʼ`']/g,'').trim()
export default function LessonFinder({courses,open}){
 const [query,set]=useState(''),[limit,show]=useState(6)
 const q=normalize(query)
 const results=q?courses.flatMap(c=>c.sections.flatMap(s=>s.topics
  .filter(t=>normalize([t.title,t.id,s.title,c.title].join(' ')).includes(q))
  .map(t=>({t,c,s})))).sort((a,b)=>Number(a.t.status==='locked')-Number(b.t.status==='locked')):[]
 return <section className="edu-finder">
 <label><FiSearch/><input type="search" aria-label="Dars qidirish" placeholder="Dars nomi yoki kodi bo‘yicha qidiring" value={query}
 onChange={e=>{set(e.target.value);show(6)}}/></label>
 {q&&<><p role="status">{results.length?results.length+' ta dars topildi':'Mos dars topilmadi. Boshqa nom bilan qidiring.'}</p>
 {results.slice(0,limit).map(({t,c,s})=>{
  const locked=t.status==='locked'
  return <button key={t.id} disabled={locked} onPointerEnter={()=>!locked&&prepare('lesson/'+t.id)}
   onClick={()=>open({page:'lesson',courseId:c.id,sectionId:s.id,topicId:t.id})}>
   <span><small>{s.title} · {locked?'Qulflangan':t.status==='done'?'Tugatilgan':t.id}</small>{t.title}</span>
   {locked?<FiLock/>:<FiChevronRight/>}</button>
 })}
 {results.length>limit&&<button onClick={()=>show(n=>n+10)}>Yana ko‘rsatish</button>}</>}
 </section>
}

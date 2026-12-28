import {useState,lazy,Suspense} from 'react'
import {FiAward,FiBookOpen,FiCheckCircle,FiLock,FiArrowRight,FiSun,FiStar,FiTrendingUp,FiZap} from 'react-icons/fi'
import {api} from './api'
import './journey.css'
const Certificate=lazy(()=>import('./Certificate'))
const days=['Ya','Du','Se','Ch','Pa','Ju','Sh']
const total=d=>d.read+d.test+d.work
export default function Journey({courses,data,open,refresh,preview,profile}){
 const [busy,setBusy]=useState(false)
 const [error,setError]=useState('')
 const [award,setAward]=useState(null)
 const [chosen,select]=useState(null)
 const [goalOverride,setGoal]=useState(null)
 const stats=data.learning
 if(!stats||!courses.length)return null
 const {week,last_topic}=stats
 const goal=goalOverride??stats.goal
 const today=week[6]
 const score=total(today)
 const day=week.find(d=>d.day===chosen)||today
 const sections=courses.flatMap(c=>c.sections.map(s=>({...s,course:c.id,done:s.topics.filter(t=>t.status==='done').length})))
 const all=sections.flatMap(s=>s.topics.map(t=>({...t,section:s})))
 const available=all.filter(t=>t.status!=='locked')
 const last=available.find(t=>t.id===last_topic)
 const next=available.find(t=>['open','passed'].includes(t.status))
 const topic=last||next||available[0]
 const done=available.filter(t=>t.status==='done').length
 const complete=sections.filter(s=>s.done===s.topics.length&&s.done)
 const medals=[
  [FiStar,'Ilk qadam',done,1,'dars'],
  [FiZap,'Marom',data.streak,3,'ketma-ket kun'],
  [FiBookOpen,'Bilimdon',done,10,'dars'],
  [FiAward,'Bitiruvchi',complete.length,1,'kurs']
 ]
 const max=Math.max(1,...week.map(total))
 async function save(path,body){
  setError('');setBusy(true)
  try{
   const result=await api(path,body)
   if(path==='learning'){setGoal(result.goal);await refresh();setGoal(null)}
   else setAward({...result,title:complete.find(s=>s.id===body.section).title})
  }catch(e){setError(e.message)}finally{setBusy(false)}
 }
 return <div className="journey">
 {!profile&&topic&&<button className="resume" onClick={()=>open({page:'lesson',courseId:topic.section.course,sectionId:topic.section.id,topicId:topic.id})}>
   <span><small>{last?'OXIRGI DARS':'NAVBATDAGI DARS'} · {topic.section.id}</small>
   <b>{topic.title}</b><span>{last?'Davom ettirish':'Darsni boshlash'} <FiArrowRight/></span></span>
   <img src={'/course-icons/'+topic.section.course+'.png'} alt=""/>
 </button>}
 {!profile&&<div className="weekly">
  <section className="jr-box"><h2><FiSun/> Bugungi maqsad</h2>
   <div className="jr-target">
    <div className="jr-ring" style={{'--arc':Math.min(1,score/goal)*360+'deg'}}><b>{score}/{goal}</b></div>
    <div><b>{score>=goal?'Maqsadga yetdingiz!':(goal-score)+' ta vazifa qoldi'}</b>
    <label>Kunlik reja <select aria-label="Kunlik reja" value={goal} disabled={preview||busy} onChange={e=>save('learning',{goal:+e.target.value})}>{[1,2,3,4,5].map(n=><option key={n} value={n}>{n} ta</option>)}</select></label></div>
   </div>
   {[[today.read,'Darsni o‘qib, belgilang'],[today.test,'Testdan o‘ting'],[today.work,'Amaliy ish yuboring']].map(([n,label])=>
    <div key={label} className={'jr-task'+(n?' hit':'')}><FiCheckCircle/>{label}<b>{n}</b></div>)}
   <small>Har bir mavzuda har bir vazifa kuniga bir marta hisoblanadi.</small>
  </section>
  <section className="jr-box"><h2><FiTrendingUp/> Oxirgi 7 kun</h2><small>Jami {week.reduce((n,d)=>n+total(d),0)} ta vazifa · Toshkent vaqti</small>
   <div className="jr-chart">{week.map(d=><button key={d.day} aria-label={d.day+', '+total(d)+' ta vazifa'} aria-pressed={d===day} onClick={()=>select(d.day)}>
    <b>{total(d)}</b><span><i style={{height:Math.max(4,total(d)*100/max)+'%'}}/></span>
    {days[new Date(d.day).getUTCDay()]}</button>)}</div>
   <small aria-live="polite">{day===today?'Bugun':day.day.slice(5).split('-').reverse().join('.')} · {day.read} dars · {day.test} test · {day.work} amaliy ish</small>
  </section>
 </div>}
 <section className="jr-box"><h2><FiAward/> Yutuqlarim</h2>
 <div className="jr-medals">{medals.map(([Icon,name,value,target,label])=><div key={name} className={value>=target?'earned':''}>
 <span><Icon/></span><b>{name}</b><small>{Math.min(value,target)}/{target} {label}</small></div>)}</div></section>
 <section className="jr-box"><h2><FiCheckCircle/> Sertifikatlar</h2>
 {complete.map(s=><button key={s.id} className="jr-award" disabled={preview||busy} onClick={()=>save('certificate',{section:s.id})}>{s.title} <FiArrowRight/></button>)}
 {!complete.length&&<><small>Bir kursning barcha mavzularini yakunlang.</small>
 {sections.filter(s=>s.topics.some(t=>t.status!=='locked')).sort((a,b)=>b.done/b.topics.length-a.done/a.topics.length).slice(0,1).map(s=><div key={s.id} className="jr-task"><FiLock/>{s.title}<b>{s.done}/{s.topics.length}</b></div>)}</>}
 {preview&&<small>Admin ko‘rinishida maqsadni o‘zgartirish va sertifikat olish yopiq.</small>}
 </section>
 {error&&<p role="alert">{error}</p>}
 {award&&<Suspense fallback="Tayyorlanmoqda…"><Certificate award={award} close={()=>setAward(null)}/></Suspense>}
 </div>
}

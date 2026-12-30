import CourseIcon from './CourseIcon'
import {MedalArt} from './MedalLab'
import {useState} from 'react'
import {FiAward,FiBookOpen,FiCheckCircle,FiLock,FiArrowRight,FiSun,FiStar,FiTrendingUp,FiZap} from 'react-icons/fi'
import {api} from './api'
import './journey.css'

const days=['Ya','Du','Se','Ch','Pa','Ju','Sh']
const total=d=>d.read+d.test+d.work
export default function Journey({awards,courses,data,open,refresh,preview,profile}){
 const [busy,setBusy]=useState(false)
 const [error,setError]=useState('')

 const [chosen,select]=useState(null)
 const [goalOverride,setGoal]=useState(null)
 const stats=data.learning
 if(!courses.length)return null
 const last_topic=stats?.last_topic||data.resume_topic
 const sections=courses.flatMap(c=>c.sections.map(s=>({...s,course:c.id,done:s.topics.filter(t=>t.status==='done').length})))
 const all=sections.flatMap(s=>s.topics.map(t=>({...t,section:s})))
 const available=all.filter(t=>t.status!=='locked')
 const last=available.find(t=>t.id===last_topic&&['passed','open'].includes(t.status))
 const next=available.find(t=>['open','passed'].includes(t.status))
 const topic=last||next
 const resume=!profile&&topic&&<button className="resume" onClick={()=>open({page:'lesson',courseId:topic.section.course,sectionId:topic.section.id,topicId:topic.id})}>
   <span><small>{last?'OXIRGI DARS':'NAVBATDAGI DARS'} · {topic.section.id}</small>
   <b>{topic.title}</b><span>{last?'Darsni davom ettirish':'Darsni boshlash'} <FiArrowRight/></span></span>
   <CourseIcon id={topic.section.course}/>
 </button>
 if(!stats)return <div className="journey">{resume}</div>
 const {week}=stats
 const goal=goalOverride??stats.goal
 const today=week[6]
 const score=total(today)
 const day=week.find(d=>d.day===chosen)||today
 const done=available.filter(t=>t.status==='done').length
 const progress=courses.map(c=>{
  const units=sections.filter(s=>s.course===c.id)
  const total=units.reduce((sum,s)=>sum+s.topics.length,0)
  const done=units.reduce((sum,s)=>sum+s.done,0)
  return {id:c.id,title:c.title,done,total,units:units.length,finished:units.filter(s=>s.done===s.topics.length).length}
 })
 const complete=progress.filter(c=>data.graduation?.[c.id]?.status==='issued')
 const medals=[
  ...[7,15,30,100].map(n=>[FiZap,n+' kun',data.streak||0,n,'kun']),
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

  }catch(e){setError(e.message)}finally{setBusy(false)}
 }
 return <div className="journey">
 {resume}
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
 {profile&&<><section className="jr-box"><h2><FiAward/> Yutuqlarim</h2>
 <div className="jr-medals">{medals.map(([Icon,name,value,target,label],i)=><div key={name} className={value>=target?'earned':''}>
 <MedalArt item={{id:[18,14,49,51,21,17,59,75][i],level:[0,1,4,5,3,2,1,6][i]}}/><b>{name}</b><small>{Math.min(value,target)}/{target} {label}</small></div>)}</div></section>
 <section className="jr-box"><h2><FiCheckCircle/> Sertifikatlar</h2>
 <small>Sertifikat butun yo‘nalishni yakunlaganingizdan keyin beriladi.</small>
 <button className="jr-award" onClick={awards}>Sertifikat olish <FiArrowRight/></button>
 {preview&&<small>Admin ko‘rinishida maqsadni o‘zgartirish va sertifikat olish yopiq.</small>}
 </section>
 </>}
 {error&&<p role="alert">{error}</p>}

 </div>
}

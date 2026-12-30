import {useState} from 'react'
import {FiArrowUpRight,FiPlayCircle} from 'react-icons/fi'
import {activities, tools} from './aiPractice'
import {Sample} from './LessonSample'
import './lessonBrief.css'

const groups=[...new Set(activities.map(a=>a.group))]

function Activity({item}) {
  return <article className="eduActivity">
    <h3>{item.title}</h3>
    <p>{item.step}</p>
    <Sample key={item.id} text={item.sample} label={item.label} editable/>
    <div className="eduAnswer"><b>Tekshiring</b><p>{item.check}</p></div>
    <a target="_blank" rel="noopener noreferrer" href={tools[item.tool]}>{item.tool} ochish <FiArrowUpRight/></a>
    <small>Namuna tahrirlanadi. Matn avtomatik yuborilmaydi. Vosita yosh, hudud yoki tarif bo‘yicha cheklangan bo‘lsa, mashqni yozma bajaring.</small>
  </article>
}

function Picker({items,selected,choose}){
  if (items.length<2) return null
  return <label className="eduPick">Vosita va mashq
    <select value={selected} onChange={e=>choose(e.target.value)}>
      {items.map(a=><option key={a.id} value={a.id}>{a.tool} · {a.title}</option>)}
    </select>
  </label>
}

export function LessonTool({id}) {
  const [selected,choose]=useState(id)
  const activity=activities.find(a=>a.id===selected)
  if(!activity) return null
  const related={
    'AI-3-004':['script','motion','camera','scene','voice','captions'],
    'AI-3-003':['cover'],'AI-2-005':['research']
  }[id] || []
  return <>
    <Picker items={activities.filter(a=>a.id===id||related.includes(a.id))} selected={selected} choose={choose}/>
    <Activity item={activity}/>
  </>
}

export function AiLab() {
  const [selected,choose]=useState(activities[0].id)
  const current=activities.find(a=>a.id===selected)
  const items=activities.filter(a=>a.group===current.group)
  return <section className="eduLab eduBrief" aria-label="AI bilan amaliy mashqlar">
    <h2>Qaysi AI nima qiladi?</h2>
    <p>Vazifani tanlang, namunani o‘zgartiring va nusxalang.</p>
    {current.group==='Prompt' && <div className="eduAnswer"><b>Prompt qanday yoziladi?</b><p>Kim uchun? Nima qilish kerak? Qanday cheklov bor? Javob qaysi shaklda bo‘lsin?</p></div>}
    <div role="group" aria-label="Mashq yo‘nalishi" className="eduGroups">
      {groups.map(g=><button type="button" key={g} aria-pressed={current.group===g}
        onClick={()=>choose(activities.find(a=>a.group===g).id)}>
        {g==='Video'&&<FiPlayCircle/>}{g}
      </button>)}
    </div>
    <Picker items={items} selected={selected} choose={choose}/>
    <details className="eduPreview" key={current.id} open={current.id!==activities[0].id}>
      <summary>{current.tool} bilan mashq qilish</summary>
      <Activity item={current}/>
    </details>
  </section>
}

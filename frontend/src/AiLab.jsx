import {useState} from 'react'
import {FiArrowUpRight,FiPlayCircle} from 'react-icons/fi'
import {activities, tools} from './aiPractice'
import Video from './Video'
import {tutorials} from './aiTutorials'
import {Sample} from './LessonSample'
import './lessonBrief.css'

const groups=[...new Set(activities.map(a=>a.group))]

// Match the demonstration first. Keep the original exercises in the topic tabs.
const demonstrations={
  scene:{
    title:'Logotipdan reklama rasmi yaratish',
    step:'Firefly’da o‘zingiz chizgan belgini namuna sifatida tanlang. Uning qaysi buyumda ko‘rinishini yozing.',
    sample:'Oq krujka ustidagi ko‘k belgi. Deraza yonidagi yog‘och stol, yumshoq tong nuri. Belgining shakli saqlansin. Fotosurat uslubi.',
    check:'Belgini asliga solishtiring. Keyin krujkani daftar bilan almashtirib ko‘ring.'
  },
  motion:{
    title:'Matndan harakatli lavha yaratish',
    step:'Runway’da matndan video yaratish rejimini tanlang. Avval bitta harakatni tasvirlang.',
    sample:'Deraza yonidagi sariq mushukcha sekin ko‘zini ochadi. Kamera joyida turadi. Ertalabki tabiiy yorug‘lik.',
    check:'Kamera qimirlamayaptimi? Faqat harakatni «esnaydi» deb o‘zgartiring va natijalarni solishtiring.'
  },
  'AI-2-003':{
    title:'Gemini Canvas’da reja tuzish',
    step:'Gemini’da Canvas’ni tanlang. Yangi hujjatga qisqa reja yozdiring.',
    sample:'HTML o‘rganish uchun uch kunlik reja tuz. Har kuni bitta mavzu va bitta o‘n daqiqalik mashq bo‘lsin.',
    check:'Ikkinchi kunni havolalar mavzusiga almashtiring. Qolgan ikki kun saqlandimi?'
  },
  'AI-3-001':{
    title:'Copilot’dan formula so‘rash',
    step:'Microsoft Copilot’da yangi suhbat oching. Javobni keyin Excel’da sinang.',
    url:'https://copilot.microsoft.com/'
  },
  research:{
    title:'Qachon Perplexity tanlanadi?',
    step:'Videodagi vositalarni solishtiring. Manba kerak bo‘lgan savolni Perplexity’da sinang.'
  }
}
const videoItems=activities.filter(a=>tutorials[a.id]).map(a=>({...a,...demonstrations[a.id]}))

function Tutorial({item,initial}) {
  const [open,setOpen]=useState(initial)
  if (!tutorials[item.id]) return null
  const [video,title,start]=tutorials[item.id]
  return <div className="eduTutorial">
    <button type="button" aria-expanded={open} onClick={()=>setOpen(!open)}>
      <FiPlayCircle/> {open?'Videoni yopish':'Videodarsni ko‘rish'} · {item.tool}
    </button>
    <p>{title}</p>
    {open && <Video src={'https://www.youtube-nocookie.com/embed/'+video} title={title} start={start}/>}
  </div>
}

function Activity({item,watch=false}) {
  return <article className="eduActivity">
    <h3>{item.title}</h3>
    <Tutorial key={"video-"+item.id} item={item} initial={watch}/>
    <p>{item.step}</p>
    <Sample draft={"ai-"+item.id} key={item.id} text={item.sample} label={item.label} editable/>
    <div className="eduAnswer"><b>Tekshiring</b><p>{item.check}</p></div>
    <a target="_blank" rel="noopener noreferrer" href={item.url||tools[item.tool]}>{item.url?'Microsoft Copilot':item.tool} ochish <FiArrowUpRight/></a>
    <small>Namuna tahrirlanadi. Matn avtomatik yuborilmaydi. Vosita yosh, hudud yoki tarif bo‘yicha cheklangan bo‘lsa, mashqni yozma bajaring.</small>
  </article>
}

function Picker({items,selected,choose,watch=false}){
  if (items.length<2) return null
  return <label className="eduPick">{watch?'Videodarsni tanlang' : "Vosita va mashq"}
    <select value={selected} onChange={e=>choose(e.target.value)}>
      {items.map(a=><option key={a.id} value={a.id}>{tutorials[a.id] && !watch ? "▶ " : ""}{a.tool} · {a.title}</option>)}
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
  const [watch,setWatch]=useState(false)
  const current=activities.find(a=>a.id===selected)
  const items=activities.filter(a=>a.group===current.group)
  return <section className="eduLab eduBrief" aria-label="AI bilan amaliy mashqlar">
    <h2>Qaysi AI nima qiladi?</h2>
    <p>Videodarsni tomosha qiling, keyin namunani o‘zgartirib sinang.</p>
    {!watch && current.group==='Prompt' && <div className="eduAnswer"><b>Prompt qanday yoziladi?</b><p>Kim uchun? Nima qilish kerak? Qanday cheklov bor? Javob qaysi shaklda bo‘lsin?</p></div>}
    <div role="group" aria-label="Mashq yo‘nalishi" className="eduGroups">
      <button type="button" aria-pressed={watch} onClick={()=>{
        choose(videoItems.find(a=>a.tool===current.tool).id)
        setWatch(true)
      }}><FiPlayCircle/>Videodarslar ({videoItems.length})</button>
      {groups.map(g=><button type="button" key={g} aria-pressed={!watch && current.group===g}
        onClick={()=>{setWatch(false);choose(activities.find(a=>a.group===g).id)}}>
        {g==='Video'&&<FiPlayCircle/>}{g}
      </button>)}
    </div>
    <Picker watch={watch} items={watch?videoItems:items} selected={selected} choose={choose}/>
    {watch?<Activity item={videoItems.find(a=>a.id===selected)} watch/>:<details className="eduPreview" key={current.id} open={current.id!==activities[0].id}>
      <summary>{current.tool} bilan mashq qilish</summary>
      <Activity item={current}/>
    </details>}
  </section>
}

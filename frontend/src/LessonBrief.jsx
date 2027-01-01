import {Sample} from './LessonSample'
import {shortLesson} from './shortLesson'
import {LessonTool} from './AiLab'
import {activities} from './aiPractice'
import './lessonBrief.css'

function FullText({blocks}){
  return blocks.map((b,i)=>b.type==='code'?<pre key={i} className="code"><code>{b.text}</code></pre>
    : b.type==='heading'?<h3 key={i} style={{marginTop:18}}>{b.text}</h3>:<p className="lesson-p" key={i}>{b.text}</p>)
}

export default function LessonBrief({id,blocks=[]}) {
  const brief=shortLesson(id,blocks)
  if (!brief) return <FullText blocks={blocks||[]}/>
  const {intro,code,explain,result,example,label}=brief
  const ai=id.startsWith('AI-') && activities.some(a=>a.id===id)
  return <section className="eduBrief" aria-label="Darsning qisqa izohi">
    <h2>Qisqacha</h2>
    <p>{intro}</p>
    {ai ? <LessonTool id={id}/> : <>
      {code && <Sample editable draft={id} key={code} text={code} label={id.startsWith('CL-EXCEL')?'Formula':'Namuna'}/>}
      {explain && <p>{explain}</p>}
      {(result||example) && <div className="eduAnswer"><b>{result?'Natija':label}</b><p>{result||example}</p></div>}
    </>}
    <details className="eduFull"><summary>To‘liq dars va qo‘shimcha misollar</summary>
      <FullText blocks={blocks}/>
    </details>
  </section>
}

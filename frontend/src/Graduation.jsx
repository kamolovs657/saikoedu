import Milestones from './Milestones'
import {useState,useEffect} from 'react'
import {api} from './api'
import Certificate from './Certificate'

function Exam({paper,send,busy,exit}){
 const [index,go]=useState(0),[answers,set]=useState(Array(40).fill(null)),[seconds,tick]=useState(paper.seconds)
 useEffect(()=>{
  const id=setInterval(()=>tick(Math.max(0,Math.ceil((paper.end-Date.now())/1000))),500)
  return ()=>clearInterval(id)
 },[paper])
 const q=paper.questions[index]
 const count=answers.filter(a=>a!==null).length
 if(!seconds)return <button onClick={exit}>Vaqt tugadi · Qayta boshlash</button>
 return <div>
 <b>{index+1} / 40 · {Math.floor(seconds/60)}:{String(seconds%60).padStart(2,'0')}</b>
 <progress max="40" value={count}/>
 <h3>{q.q}</h3>
 {q.o.map((o,i)=><button key={i} className="option" aria-pressed={answers[index]===i} disabled={busy} onClick={()=>set(answers.map((a,j)=>index===j?i:a))}>{o}</button>)}
 <button disabled={!index} onClick={()=>go(index-1)}>Oldingi</button>
 {index<39?<button disabled={answers[index]===null} onClick={()=>go(index+1)}>Keyingi</button>:
 <button disabled={busy||count!==40} onClick={()=>send('finish',{answers,token:paper.token})}>Yakunlash</button>}
 <p>Sahifadan chiqsangiz vaqt davom etadi va javoblarni qayta belgilaysiz.</p>
 </div>
}

function Program({course,state:g,refresh,preview}){
 const [busy,wait]=useState(false),[error,err]=useState(''),[award,show]=useState(null),[paper,start]=useState(null),[result,score]=useState(null)
 async function send(action,extra={}){
  if(busy||preview)return
  wait(true);err('')
  try{
   const r=await api(action==='certificate'?action:'graduation',{course:course.id,action,...extra})
   if(action==='certificate')show(r)
   else if(action==='start')start({...r,end:Date.now()+r.seconds*1000})
   else{start(null);score(r.score);await refresh()}
  }catch(e){err(e.message)}finally{wait(false)}
 }
 if(!g)return null
 const status=g.status
 const total=course.sections.flatMap(s=>s.topics).length
 return <article>
 <h3>{course.title}</h3>
 <progress max={total||1} value={Math.max(0,total-g.left)}/>
 {status==='issued'?<><p className="issued">Tasdiqlangan · {g.serial}</p>
 <button disabled={busy||preview} onClick={()=>send('certificate')}>Sertifikatni ochish</button>
 <a href={'/verify/'+g.serial}>Tekshirish</a></>:
 status==='revoked'?<p>Sertifikat bekor qilingan. Administrator bilan bog‘laning.</p>:
 status==='pending'?<p>Loyihangiz ustoz tekshiruvida.</p>:
 g.left?<p>{g.left} ta mavzu qoldi. Ulardan {g.tasks} tasida amaliy vazifa bor.</p>:
 g.score<32?<>{result!=null||g.score>0?<p>Natija {result??g.score}/40. Yana urinib ko‘ring.</p>:null}
 {g.external?<p>Kursdagi yakuniy testni topshiring.</p>:paper?<Exam paper={paper} send={send} busy={busy} exit={()=>{start(null);refresh()}}/>:
 <button disabled={busy||preview} onClick={()=>send('start')}>{g.until*1000>Date.now()?'Imtihonni davom ettirish':'Yakuniy imtihonni boshlash'}</button>}</>:
 <form onSubmit={e=>{e.preventDefault();send('submit',{project:e.currentTarget.elements.project.value.trim()})}}>
 <p>Imtihondan o‘tdingiz · {g.score}/40</p>
 {g.note&&<p>Ustoz izohi · {g.note}</p>}
 <label>Yakuniy loyiha havolasi<input name="project" type="url" defaultValue={g.project} required placeholder="https://github.com/ism/loyiha"/></label>
 <p>Ustoz ochib ko‘ra oladigan havolani yuboring. Tasdiqlangach, QR orqali ismingiz va familiyangiz bosh harfi, kurs, sana va ID ko‘rinadi.</p>
 <button disabled={busy||preview}>Loyihani yuborish</button></form>}
 {busy&&<p role="status">Yuklanmoqda…</p>}{error&&<p role="alert">{error}</p>}
 {award&&<Certificate award={award} close={()=>show(null)}/>}
 </article>
}
export default function Graduation({courses,data,...rest}){
 return <section className="grad"><h2>Sertifikatlar</h2><Milestones courses={courses} preview={rest.preview}/><h3>Yo‘nalish diplomi</h3>
 <p>Barcha bo‘limlarni tugating. Yakuniy imtihonda 30 daqiqada 40 savoldan kamida 32 tasiga to‘g‘ri javob bering. Ustoz loyihangizni tasdiqlagach, sertifikatni yuklab olasiz.</p>
 <a href="/verify/DEMO" target="_blank" rel="noreferrer">Sertifikat namunasi ↗</a>
 {!courses.length&&<p>Hozircha kurs biriktirilmagan.</p>}
 {courses.map(c=><Program key={c.id} course={c} state={data.graduation?.[c.id]} {...rest}/>)}</section>
}

export function AwardDesk(){
 const [list,set]=useState(null),[error,err]=useState(''),[busy,wait]=useState(false)
 async function load(item,action){
  if(busy)return
  wait(true);err('')
  try{
   if(item){
    const note=action==='reject'?prompt('O‘quvchiga izoh yozing')?.trim():''
    if(action==='reject'?!note:!confirm(item.name+' · '+item.course+' — '+(action==='approve'?'sertifikat berilsinmi?':'sertifikat bekor qilinsinmi?')))return
    await api('admin/graduation',{...item,action,note})
   }
   set((await api('admin/graduation')).items)
  }catch(e){err(e.message)}finally{wait(false)}
 }
 useEffect(()=>{load()},[])
 return <section className="grad"><h2>Bitiruv loyihalari</h2>
 <button disabled={busy} onClick={()=>load()}>Sertifikatlarni tekshirish</button>
 {list?.length===0&&<p>Hozircha loyihalar yo‘q.</p>}
 {list?.map(i=><article key={i.phone+i.course}><h3>{i.name} · {i.course}</h3>
 <p><a href={i.project} target="_blank" rel="noreferrer">{i.project} ↗</a></p>
 {i.status==='pending'?<><button disabled={busy} onClick={()=>load(i,'approve')}>Tasdiqlash</button><button disabled={busy} onClick={()=>load(i,'reject')}>Qaytarish</button></>:
 i.status==='issued'?<><a href={'/verify/'+i.serial} target="_blank" rel="noreferrer">{i.serial}</a> <button disabled={busy} onClick={()=>load(i,'revoke')}>Bekor qilish</button></>:<p>Bekor qilingan</p>}</article>)}
 {error&&<p role="alert">{error}</p>}</section>
}

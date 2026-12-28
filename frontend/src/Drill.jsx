import {useState} from 'react'
import {api} from './api'
export default function Drill({topic}){
 const [items,set]=useState(),[p,go]=useState(0),[answers,pick]=useState([]),[result,show]=useState(),[busy,wait]=useState(false),[msg,say]=useState('')
 async function send(check){
  wait(true);say('')
  try{
   const r=await api('drill',check?{topic,answers}:{topic})
   if(check)show(r)
   else{set(r.items);pick([]);go(0);show(null)}
  }catch(e){say(e.message)}finally{wait(false)}
 }
 const q=items?.[p]
 return <section className="self-check">
 <h3>Bilimni sinash · 10 savol</h3>
 <small>Maqsad 80%. Bu mashq Coin, jon va dars bahosiga ta’sir qilmaydi.</small>
 {msg&&<p role="alert">{msg}</p>}
 {!items?<button disabled={busy} onClick={()=>send(false)}>Mashqni boshlash</button>:result?<div>
 <h3 role="status">{result.score}/10 · {result.score>=8?'Maqsadga erishdingiz':'Mavzuni takrorlang'}</h3>
 {result.items.map((r,i)=><details key={i} open={r.answer!==answers[i]}><summary>{i+1}. {r.answer===answers[i]?'To‘g‘ri':'Xato'}</summary>
 <p>{items[i].q}</p><p>Javobingiz — {items[i].o[answers[i]]}</p><b>To‘g‘ri javob — {items[i].o[r.answer]}</b><p>{r.why}</p></details>)}
 <button disabled={busy} onClick={()=>send(false)}>Qayta ishlash</button></div>:<>
 <p aria-live="polite">{p+1}/10 · {q.q}</p>
 {q.o.map((o,i)=><button key={p+'-'+i} disabled={busy} aria-pressed={answers[p]===i} onClick={()=>pick(a=>{const next=[...a];next[p]=i;return next})}>{'ABCD'[i]} · {o}</button>)}
 <div className="segments"><button disabled={!p||busy} onClick={()=>go(p-1)}>Oldingi</button>
 <button disabled={answers[p]==null||busy} onClick={()=>p===9?send(true):go(p+1)}>{busy?'Tekshirilmoqda…':p===9?'Tekshirish':'Keyingi'}</button></div></>}
 </section>
}

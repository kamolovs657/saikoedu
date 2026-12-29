import {useEffect,useState} from 'react'
import {FiActivity,FiCalendar,FiCheckSquare,FiMessageCircle,FiCreditCard,FiClock,FiRefreshCw,FiDownload,FiDatabase,FiChevronRight} from 'react-icons/fi'
import {api} from './api'
import {STUDENT_COURSES} from './catalog'
import './dailyOverview.css'

const courses=Object.fromEntries(STUDENT_COURSES.map(c=>[c.id,c.title]))
const stamp=new Intl.DateTimeFormat('uz-UZ',{timeZone:'Asia/Tashkent',day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit',hour12:false})
const date=t=>stamp.format(new Date(t*1000))
const money=n=>String(n).replace(/\B(?=(\d{3})+(?!\d))/g,' ')
const day=86400

function Backups({tick}){
 const [today,setToday]=useState(""),[list,set]=useState([]),[msg,say]=useState(''),[busy,wait]=useState(false),[version,reload]=useState(0)
 useEffect(()=>{
  let live=true
  api('admin/daily').then(d=>{if(live){set(d.items);setToday(d.today);say('')}}).catch(e=>{if(live)say(e.message)})
  return ()=>{live=false}
 },[tick,version])
 async function create(){
  wait(true);say('')
  try{await api('admin/daily',{});reload(v=>v+1)}catch(e){say(e.message)}finally{wait(false)}
 }
 async function save(item){
  wait(true);say('')
  try{
   const parts=[]
   for(let i=0;i<item.parts;i++){
    const res=await fetch('/api/admin/daily/'+item.day+'/'+i,{cache:'no-store'})
    if(!res.ok)throw Error()
    parts.push(await res.arrayBuffer())
   }
   const blob=new Blob(parts,{type:'application/octet-stream'})
   if(blob.size!==item.size)throw Error()
   const hash=await crypto.subtle.digest('SHA-256',await blob.arrayBuffer())
   if(Array.from(new Uint8Array(hash),v=>v.toString(16).padStart(2,'0')).join('')!==item.digest)throw Error()
   const a=document.createElement('a')
   a.href=URL.createObjectURL(blob);a.download='SAIKO-'+item.day+'.db';a.click()
   setTimeout(()=>URL.revokeObjectURL(a.href),60000)
  }catch{say('Nusxa yuklanmadi yoki tekshiruvdan o‘tmadi. Qayta urinib ko‘ring.')}finally{wait(false)}
 }
 const last=list[0]
 return <details className="do-backup">
 <summary><FiDatabase/>Kundalik zaxira <span>{last?.state==='ready'?date(last.finished):last?.state==='running'?'Saqlanmoqda':last?'Xatolik':'Hali nusxa yo‘q'}</span></summary>
 <p>Har kuni 02:00 atrofida · Toshkent. Oxirgi 7 nusxa shu bazada saqlanadi. Mustaqil nusxa uchun faylni xavfsiz joyga yuklab oling.</p>
 {msg&&<p role="alert">{msg}</p>}
 {!(last?.day===today&&last?.state==='ready')&&<button disabled={busy||last?.state==='running'} onClick={create}>Bugungi nusxani yaratish</button>}
 {list.filter(i=>i.state==='ready').map(i=><button key={i.day} disabled={busy} onClick={()=>save(i)}><FiDownload/>{i.day} · {(i.size/1048576).toFixed(1)} MB</button>)}
 </details>
}

export default function DailyOverview({ov,students,openStudent,go,showBills,owner,tick,bump}){
 const [tab,pick]=useState(''),[days,period]=useState(3),[query,search]=useState(''),[limit,more]=useState(12)
 const now=ov.server_time||Math.floor(Date.now()/1000)
 const people=students.filter(s=>!s.blocked&&!s.phone.startsWith('qa-'))
 const seen=s=>Math.max(s.last_seen||0,s.live_seen||0,s.created||0)
 const live=people.filter(s=>s.live_seen>=now-75).sort((a,b)=>b.live_seen-a.live_seen)
 const quiet=people.filter(s=>now-seen(s)>=days*day).sort((a,b)=>seen(a)-seen(b))
 const ending=people.flatMap(s=>Object.entries(s.deadlines||{}).filter(([,end])=>end>now&&end<=now+3*day).map(([code,end])=>({...s,code,end}))).sort((a,b)=>a.end-b.end)
 const groups=[['live','Onlayn',FiActivity,live],['end','3 kun ichida tugaydi',FiCalendar,ending],['idle','Faol emas',FiClock,quiet]]
 const selected=groups.find(g=>g[0]===tab)
 const matches=selected?.[3].filter(s=>((s.name||'')+' '+s.phone).toLowerCase().includes(query.trim().toLowerCase()))||[]
 const tasks=[['Amaliy ishlar',FiCheckSquare,ov.pending,()=>go(2)],...(owner?[['Cheklar',FiCreditCard,ov.receipts?.n,showBills]]:[]),['Javobsiz chatlar',FiMessageCircle,ov.unanswered,()=>go(8)]]
 return <section className="do-panel">
 <div className="do-top"><div><h1>Bugungi ishlar</h1><small>Toshkent · {date(now)} · har 30 soniyada</small></div><button onClick={bump} aria-label="Ma’lumotlarni yangilash"><FiRefreshCw/></button></div>
 <div className="do-tasks">{tasks.map(([label,Icon,count,open])=><button key={label} onClick={open}><Icon/><b>{count??'—'}</b><span>{label}</span></button>)}</div>
 {owner&&ov.income&&<div className="do-cash"><div><strong>Tushum</strong><small>So‘m · tasdiqlangan to‘lovlar</small></div>
 {['today','week','month'].map((key,i)=><div key={key}><small>{['Bugun','Shu hafta','Shu oy'][i]}</small><b>{money(ov.income[key])}</b></div>)}</div>}
 <h2>O‘quvchilar</h2>
 <div className="do-groups">{groups.map(([id,label,Icon,items])=><button key={id} aria-expanded={id===tab} onClick={()=>{pick(id===tab?'':id);search('');more(12)}}>
 <Icon/><span>{label}{id==='idle'?' · '+days+' kun':''}</span><b>{items.length}</b><FiChevronRight/></button>)}</div>
 {selected&&<div className="do-list">
 {tab==='idle'&&<div>{[3,7,15].map(n=><button key={n} aria-pressed={days===n} onClick={()=>{period(n);more(12)}}>{n}+ kun</button>)}</div>}
 <p>{tab==='live'?'Oxirgi 75 soniyada ochiq sahifadan signal kelganlar.':tab==='end'?'Keyingi 72 soat ichida tugaydigan kurslar.':'Kamida '+days+' kundan beri kirmaganlar.'}</p>
 <input type="search" value={query} onChange={e=>search(e.target.value)} placeholder="Ism yoki telefon" aria-label="O‘quvchini qidirish"/>
 {matches.slice(0,limit).map(s=><button className="do-person" key={s.phone+'-'+(s.code||'')} onClick={()=>openStudent(s.phone)}>
 <span>{s.name||s.phone}<small>{tab==='live'?s.live_title||s.live_topic||'Kabinetda':tab==='end'?(courses[s.code]||s.code)+' · '+date(s.end):Math.floor((now-seen(s))/day)+' kun · '+((s.last_seen||s.live_seen)?'Oxirgi faollik '+date(seen(s)):'Hali kirmagan')}</small></span><FiChevronRight/></button>)}
 {!matches.length&&<p>Mos o‘quvchi yo‘q.</p>}
 {matches.length>limit&&<button onClick={()=>more(limit+12)}>Yana ko‘rsatish</button>}
 </div>}
 {owner&&<Backups tick={tick}/>}
 </section>
}
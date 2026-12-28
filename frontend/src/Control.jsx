import {useEffect,useState} from 'react'
import {api} from './api'
import './control.css'
const money=n=>n.toLocaleString('uz-UZ')+' so‘m'
function Summary({x}){
 return <div className="summary">{[['Faol kun',x.active],['O‘qish',x.lessons],['Testdan o‘tdi',x.tests],['Ish yubordi',x.works],['Qabul qilindi',x.approved],['Coin',x.coins]].map(([k,n])=><span key={k}><b>{n}</b>{k}</span>)}</div>
}
export function Family(){
 const [data,set]=useState(),[error,err]=useState('')
 useEffect(()=>{api('guardian',{token:location.hash.slice(1)}).then(set).catch(()=>err('Havola topilmadi yoki muddati tugadi.'))},[])
 return <main className="family"><strong>SAIKO EDU</strong><h1>O‘quv hisoboti</h1>{data?<><p>{data.date} · oxirgi {data.days} kun</p><Summary x={data}/><p>Bu hisobot 24 soat amal qiladi. Havolani boshqalarga yubormang.</p></>:error||'Yuklanmoqda…'}</main>
}
export function Control(){
 const [days,period]=useState(7),[month,date]=useState(''),[data,set]=useState(),[q,search]=useState(''),[slow,filter]=useState(false)
 const [busy,wait]=useState(false),[msg,say]=useState(''),[link,url]=useState(''),[current,pick]=useState('')
 async function load(update){
  wait(true);say('');url('')
  const args={days,...(month?{month}:{})}
  try{
   if(update){
    const r=await api('admin/control',{...args,...update})
    if(r.link)url({text:location.origin+'/family#'+r.link,owner:update.phone})
    if(update.op==='calendar')window.dispatchEvent(new Event('datesChanged'))
    say(update.op==='message'?'Bildirishnoma yuborildi.':'Saqlandi.')
   }
   set(await api('admin/control?'+new URLSearchParams(args)))
  }catch(e){say(e.message)}finally{wait(false)}
 }
 useEffect(()=>{load()},[days,month])
 if(!data)return <p>{msg||'Hisobot tayyorlanmoqda…'}</p>
 const list=data.items.filter(x=>(x.name+' '+x.phone).toLowerCase().includes(q.toLowerCase())&&(!slow||!x.active))
 const x=list.find(v=>v.phone===current)
 const form=(op,extra)=>e=>{
  e.preventDefault()
  const v=Object.fromEntries(new FormData(e.currentTarget))
  load({op,...v,...extra?.(v)})
 }
 return <div className="control">
 <details><summary>Hayit sanalari</summary><form onSubmit={form('calendar')}>
 {['Ro‘za','Qurbon'].map(k=><label key={k}>{k} hayiti<input type="date" name={k} defaultValue={Object.keys(data.dates).find(v=>data.dates[v]===k)}/></label>)}
 <button disabled={busy}>Sanalarni saqlash</button></form></details>
 <details><summary>Yangi kurslar · qoralamalar</summary>
 {drafts.map(([name,plan,result])=><details key={name}><summary>{name}</summary><p>{plan}</p><p>Yakuniy loyiha — {result}</p></details>)}
 <small>Material va imtihonlar tayyor bo‘lguncha o‘quvchilarga ko‘rinmaydi.</small></details>
 <h3>Faollik va to‘lovlar</h3>
 <div className="segments">{[7,30].map(v=><button key={v} disabled={busy} aria-pressed={days===v} onClick={()=>period(v)}>{v} kun</button>)}<button aria-pressed={slow} onClick={()=>filter(!slow)}>Faollik yo‘q</button></div>
 <input placeholder="Ism yoki telefon" value={q} onChange={e=>search(e.target.value)}/>
 <select disabled={busy} aria-label="O‘quvchi" value={x?.phone||''} onChange={e=>{pick(e.target.value);url('');say('')}}><option value="">O‘quvchini tanlang ({list.length})</option>{list.map(v=><option key={v.phone} value={v.phone}>{v.name} · {v.phone}</option>)}</select>
 <p role="status">{busy?'Yuklanmoqda…':msg}</p>
 {x&&<section key={x.phone}>
 <h3>{x.name} · {days} kun</h3><Summary x={x}/>
 <details><summary>Ota-ona uchun hisobot</summary>
 <form onSubmit={form('share',v=>({phone:x.phone,consent:!!v.consent}))}><label><input required type="checkbox" name="consent"/> Ulashishga ruxsat olingan. Havolani olgan kishi 24 soat statistikani ko‘ra oladi.</label><button disabled={busy}>Yangi havola yaratish</button></form>
 {link?.owner===x.phone&&<input aria-label="Hisobot havolasi" readOnly onFocus={e=>e.target.select()} value={link.text}/>}
 {x.until>data.now&&<button disabled={busy} onClick={()=>load({op:'revoke',phone:x.phone})}>Havolani bekor qilish</button>}</details>
 <details><summary>To‘lov daftari · {data.month}</summary>
 <input aria-label="To‘lov oyi" type="month" disabled={busy} value={month||data.month} onChange={e=>date(e.target.value)}/>
 <form key={data.month} onSubmit={form('payment',v=>({phone:x.phone,paid:+v.paid,due:+v.due}))}>
 {['due','paid'].map(k=><label key={k}>{k==='due'?'Belgilangan summa':'To‘langan summa'}<input required type="number" min="0" max="100000000" name={k} defaultValue={x[k]??''}/></label>)}
 <button disabled={busy}>Hisobni saqlash</button></form>
 {x.due!=null&&<p>Qoldiq · {money(x.due-x.paid)}</p>}</details>
 <form onSubmit={form('message',()=>({phone:x.phone}))}><textarea required maxLength={240} name="message" placeholder="O‘quvchiga bildirishnoma"/><button disabled={busy}>Yuborish</button></form>
 </section>}</div>
}
const drafts=[
 ['TypeScript','Turlar → union → generics → API javobini tekshirish','Turlangan buyurtma moduli'],
 ['Next.js','Routing → server komponentlari → formalar → kesh','Mahsulotlar katalogi'],
 ['Telegram bot','Buyruqlar → tugmalar → holatlar → xabarnomalar','Navbatga yozilish boti'],
 ['Freelancing','Brif → ish hajmi → muddat → topshirish','Mijoz taklifi va topshirish paketi'],
 ['IT English','Hujjat → issue → commit → taqdimot','Inglizcha README va loyiha taqdimoti'],
 ['Linux va terminal','Fayllar → ruxsatlar → oqimlar → skriptlar','Loglardan kunlik hisobot'],
 ['Docker','Image → Dockerfile → tarmoq → volume','Compose orqali ilova va baza'],
 ['DevOps asoslari','Build → test → CI → monitoring → tiklash','Sinov muhitiga avtomatik deploy'],
 ['Flutter','Dart → widget → state → lokal saqlash','Oflayn reja ilovasi']]
export function Retry({mistakes}){
 const [test,set]=useState(),[results,score]=useState({}),[msg,say]=useState(''),[busy,wait]=useState(false)
 async function run(topic,n,choice){
  wait(true);say('')
  try{
   const r=await api('review',{topic,n,choice})
   if(n){const i=r.items.find(i=>i.n===n);score(v=>({...v,[n]:{...i,choice}}))}
   else{set({...r,topic});score({})}
  }catch(e){say(e.message)}finally{wait(false)}
 }
 return <>{[...mistakes].sort((a,b)=>JSON.parse(b.questions).length-JSON.parse(a.questions).length).map(m=><button key={m.topic} disabled={busy} onClick={()=>run(m.topic)}>{m.topic} · {JSON.parse(m.questions).length} xato</button>)}
 <p role="status">{msg}</p>
 {test&&<><h3>{test.title}</h3><p>Mashq · {Object.values(results).filter(v=>v.choice===v.correct).length}/{test.items.length} to‘g‘ri. Rasmiy ball o‘zgarmaydi.</p>
 {test.items.map(i=><article key={i.n}><b>{i.q}</b>{i.o.map((o,j)=><button key={j} disabled={busy||!!results[i.n]} onClick={()=>run(test.topic,i.n,j)}>{o}</button>)}
 {results[i.n]&&<p>{results[i.n].choice===results[i.n].correct?'To‘g‘ri!':'Qayta ko‘ring.'} {i.o[results[i.n].correct]} · {results[i.n].explanation}</p>}</article>)}
 <p>Bugun xatolarni tahlil qiling. Ertaga javoblarni yoddan ayting va uch kundan so‘ng yana mashq qiling.</p>
 <button onClick={()=>score({})}>Qayta ishlash</button></>}</>
}

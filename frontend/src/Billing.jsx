import {useEffect,useRef,useState} from 'react'
import {createPortal} from 'react-dom'
import {FiX,FiCreditCard,FiArrowUpRight,FiCopy,FiBell} from 'react-icons/fi'
import {api} from './api'
import './billing.css'

const sum=n=>Number(n).toLocaleString('ru-RU')+' so‘m'
const date=t=>new Date(t*1000).toLocaleString('uz-UZ',{day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit',timeZone:'Asia/Tashkent'})
const states={pending:'Tekshiruvda',approved:'Tasdiqlandi',rejected:'Rad etildi',all:'Barchasi'}
const title=(data,k)=>k==='premium'?'Premium':data.programs[k]||k
const digits=s=>s.replace(/(.{4})(?=.)/g,'$1 ')
function Window({heading,close,children}){
 const ref=useRef()
 useEffect(()=>{const el=ref.current;el.showModal();return()=>el.close()},[])
 return createPortal(<dialog className="pay pay-window" aria-label={heading} onCancel={close} ref={ref}>
 <header><b>{heading}</b><button type="button" aria-label="Yopish" onClick={close}><FiX/></button></header>
 <section>{children}</section></dialog>,document.body)
}

const account=p=>p?.startsWith('qa-reel-')?'SAIKO QA '+p.slice(-1):p

function ReceiptInput(){
 const [image,set]=useState('')
 useEffect(()=>()=>{if(image)URL.revokeObjectURL(image)},[image])
 return <>
 <label>Chek rasmi · JPG, PNG, WebP, 3 MB gacha<input type="file" name="receipt" required accept="image/jpeg,image/png,image/webp" onChange={e=>{
  const file=e.target.files[0]
  set(file&&file.size<=3200000?URL.createObjectURL(file):'')
 }}/></label>
 {image&&<img className="pay-preview" src={image} alt="Tanlangan chek"/>}
 </>
}

function Record({item:i,data,children}){
 return <article className="pay-entry">
 <div className="pay-line"><b>{!!i.is_test&&<em className="pay-test">Sinov</em>}#{i.id} · {title(data,i.product)}</b><small data-state={i.state}>{states[i.state]}</small></div>
 <strong>{sum(i.amount)} · {i.days} kun</strong>
 <small>{date(i.created)} {i.target&&' · '+account(i.target)}</small>
 {i.reviewed&&<small>Tekshirildi · {date(i.reviewed)}</small>}
 {i.reason&&<p>Sabab — {i.reason}</p>}
 {i.expires&&<p>{date(i.expires)} gacha</p>}
 {children}</article>
}

export function Checkout({initial='',refresh,locked=false,startHistory=false}){
 const [data,set]=useState(),[plan,choose]=useState(initial),[other,toggle]=useState(false),[number,write]=useState('')
 const [offer,show]=useState(),[error,say]=useState(''),[busy,wait]=useState(false),[message,note]=useState('')
 const [history,view]=useState(startHistory)
 async function load(){
  const result=await api('payments')
  set(result)
 }
 useEffect(()=>{load().catch(e=>say(e.message))},[])
 useEffect(()=>{
  if(!data?.history.some(i=>i.state==='pending'))return
  const id=setInterval(()=>{if(!document.hidden&&!busy)load().catch(()=>{})},20000)
  return()=>clearInterval(id)
 },[data,busy])
 async function act(fn){
  if(busy)return
  wait(true);say('');note('')
  try{await fn()}catch(e){say(e.message)}finally{wait(false)}
 }
 if(!data)return <div className="pay">{error?<><p role="alert">{error}</p><button onClick={()=>act(load)}>Qayta urinish</button></>:'Yuklanmoqda…'}</div>
 const options=Object.keys(data.prices).filter(k=>initial==='premium'?k==='premium':!locked||k!=='premium')
 const k=plan&&plan!=='account'?plan:options.find(id=>data.deadlines[id]&&data.deadlines[id]*1000<=Date.now())||options[0]
 const price=data.prices[k],phone=other?(data.is_test?data.phone.slice(0,-1)+(data.phone.endsWith('1')?'2':'1'):number):data.phone
 const digitsOnly=phone.replace(/[^0-9]/g,'')
 const normalized=data.is_test?phone:'+'+(digitsOnly.length===9?'998':'')+digitsOnly
 const pending=data.history.find(i=>i.state==='pending'&&i.target===normalized&&i.product===k)
 const end=k==='premium'?data.premium:data.deadlines[k]
 return <div className="pay">
 {data.is_test&&<p className="pay-demo"><em className="pay-test">Sinov</em>Pul yubormang. Chek o‘rniga oddiy rasm tanlang. Sinov summalari daromadga qo‘shilmaydi.</p>}
 {initial==='premium'&&data.premium*1000>Date.now()&&<p className="pay-note">Premium faol · {date(data.premium)} gacha</p>}
 <div className="pay-tabs">{['To‘lov qilish','Tarix'].map((label,index)=><button key={label} disabled={busy} aria-pressed={history===!!index} onClick={()=>{view(!!index);say('');note('')}}>{label}</button>)}</div>
 {message&&<p className="pay-note" role="status">{message}</p>}
 {data.is_test&&locked&&history&&<p>Admin panelga qayting va To‘lovlar bo‘limida chekni tasdiqlang. So‘ng shu sinov hisobini qayta oching.</p>}
 {history?<><button disabled={busy} onClick={()=>act(async()=>{await load();refresh?.()})}>Yangilash</button>
 {!data.history.length&&<p>Hali to‘lovlar yo‘q.</p>}{data.history.map(i=><Record key={i.id} data={data} item={i}/>)}</>:
 !price||!data.ready?<p>Admin hali {!data.ready?'to‘lov kartasini':k?title(data,k)+' kursi narxini':'kurs narxlarini'} kiritmagan. Hozircha pul yubormang.</p>:
 offer?<><div className="pay-bank">
 <small>{title(data,offer.product)} · {offer.days} kun · {account(offer.target)}</small>
 <h2>{sum(offer.amount)}</h2>
 {!offer.is_test&&<><b>{digits(offer.card)}</b><p>{offer.recipient}</p>
 <button type="button" onClick={async()=>{try{await navigator.clipboard.writeText(offer.card);note('Karta raqami nusxalandi.')}catch{say('Karta raqamini belgilab nusxalang.')}}}><FiCopy/> Kartani nusxalash</button></>}</div>
 {!offer.is_test&&<><p>Click’da karta raqami orqali o‘tkazmani tanlang. Qabul qiluvchi va summani tekshiring. So‘ng shu oynaga qaytib, chek rasmini yuboring.</p>
 <a href="https://my.click.uz/" target="_blank" rel="noopener noreferrer">Click’ni ochish <FiArrowUpRight/></a></>}
 <form onSubmit={e=>{e.preventDefault();const f=new FormData(e.currentTarget);f.set('token',offer.token)
 act(async()=>{
  if(f.get('receipt').size>3200000)throw Error('Chek rasmini 3 MB gacha kichraytiring.')
  await api('payments/receipt',f);show(null);view(true);note('Chek yuborildi. Admin tekshirib tasdiqlaydi.');await load()
 })}}>
 <ReceiptInput/>
 {!offer.is_test&&<small>Chekda summa, sana va tranzaksiya raqami ko‘rinsin. PIN, SMS kodi, CVV yoki karta suratini yubormang.</small>}
 <button className="pay-primary" disabled={busy}>{busy?'Yuborilmoqda…':'Chekni yuborish'}</button>
 <button type="button" disabled={busy} onClick={()=>{show(null);note('');say('')}}>Ma’lumotlarni o‘zgartirish</button></form></>:
 <form onSubmit={e=>{e.preventDefault();act(async()=>show(await api('payments/quote',{product:k,phone})))}}>
 <label>Kurs yoki tarif<select value={k} onChange={e=>{choose(e.target.value);say('')}}>{options.map(id=><option value={id} key={id}>{title(data,id)}</option>)}</select></label>
 <div className="pay-bank"><small>{title(data,k)} · {price.days} kun</small><h2>{sum(price.amount)}</h2>
 {!other&&!!end&&<small>{end*1000>Date.now()?'Amal qiladi':'Tugagan'} · {date(end)}</small>}
 {k==='premium'&&<p>Premium profil uchun. Kurs muddatini uzaytirmaydi.</p>}</div>
 <label>Kim uchun?<select value={other?'other':'me'} onChange={e=>{toggle(e.target.value==='other');say('')}}>
 <option value="me">O‘zim uchun</option><option value="other">Boshqa o‘quvchi uchun</option></select></label>
 {data.is_test?<strong>{account(phone)}</strong>:<label>SaikoEdu hisobining telefon raqami<input key={String(other)} type="tel" required autoComplete="off" maxLength={22} readOnly={!other} value={phone} placeholder="+998 90 123 45 67" onChange={e=>write(e.target.value)}/></label>}
 {pending?<p className="pay-note">#{pending.id} chek tekshiruvda. Qayta pul yubormang.</p>:<button className="pay-primary" disabled={busy}>To‘lov ma’lumotlarini ko‘rish</button>}
 </form>}
 {error&&<p role="alert">{error}</p>}</div>
}

export function PayButton({initial='',label='To‘lovlar',refresh,preview=false,startHistory=false}){
 const [open,toggle]=useState(false)
 return <><button className="pay-launch" onClick={()=>toggle(true)}><FiCreditCard/>{label}</button>
 {open&&<Window heading="To‘lovlar" close={()=>toggle(false)}>{preview?<p>Admin ko‘rish rejimida to‘lov o‘chirilgan.</p>:<Checkout startHistory={startHistory} initial={initial} refresh={refresh}/>}</Window>}</>
}

function Settings(){
 const [data,set]=useState(),[error,say]=useState(''),[busy,wait]=useState(false),[saved,mark]=useState(false)
 useEffect(()=>{api('admin/transfers/settings').then(set).catch(e=>say(e.message))},[])
 if(!data)return <p>{error||'Yuklanmoqda…'}</p>
 function patch(change){mark(false);set({...data,...change})}
 async function save(e){
  e.preventDefault();say('')
  if(!confirm('Karta raqami va qabul qiluvchi ismi to‘lov qilayotgan o‘quvchilarga ko‘rsatiladi. Saqlansinmi?'))return
  wait(true)
  try{set(await api('admin/transfers/settings',data));mark(true)}
  catch(e){say(e.message)}finally{wait(false)}
 }
 return <form onSubmit={save}><fieldset disabled={busy}>
 <label>To‘lov qabul qiluvchi karta<input value={data.card} autoComplete="off" inputMode="numeric" required placeholder="16 xonali karta raqami" onChange={e=>patch({card:e.target.value.replace(/\D/g,'').slice(0,16)})}/></label>
 <label>Qabul qiluvchi ismi<input value={data.recipient} autoComplete="off" required maxLength={65} onChange={e=>patch({recipient:e.target.value})}/></label>
 <p>Premium · 10 000 so‘m / 7 kun</p>
 <small>To‘lov qabul qilinadigan kurslarni belgilang. Narx o‘zgarishi oldingi cheklarga ta’sir qilmaydi.</small>
 {Object.entries(data.programs).map(([k,name])=>{
  const price=data.prices[k]
  return <article key={k}><label className="pay-check"><input type="checkbox" checked={!!price} onChange={e=>{
   const prices={...data.prices}
   if(e.target.checked)prices[k]={amount:'',days:''};else delete prices[k]
   patch({prices})
  }}/>{name}</label>
  {price&&<div className="pay-two">{[['amount','Narx (so‘m)',1000000000],['days','Kun',3650]].map(([field,label,max])=>
   <label key={field}>{label}<input type="number" min="1" max={max} required value={price[field]} onChange={e=>patch({prices:{...data.prices,[k]:{...price,[field]:e.target.value?Number(e.target.value):''}}})}/></label>)}</div>}</article>
 })}
 <button className="pay-primary">Sozlamalarni saqlash</button>
 {saved&&<p role="status">Saqlandi ✓</p>}{error&&<p role="alert">{error}</p>}</fieldset></form>
}
function Review({item:i,data,reload}){
 const [verified,verify]=useState(false),[reason,write]=useState(''),[error,say]=useState(''),[busy,wait]=useState(false)
 async function act(state){
  if(busy)return
  if(!confirm(state==='approved'?account(i.target)+' · '+title(data,i.product)+' · '+i.days+' kun · '+sum(i.amount)+' tasdiqlansinmi?':'Chek rad etilsinmi?'))return
  wait(true)
  try{await api('admin/transfers/'+i.id,{state,target:i.target,verified,reason});await reload()}
  catch(e){say(e.message)}finally{wait(false)}
 }
 return <Record item={i} data={data}><p>{i.name||'Hisob topilmadi'} {i.is_test?'· Sinov to‘lovi':'· karta ••'+i.last4}</p>
 <small>Yuboruvchi hisob · {account(i.payer)||'O‘chirilgan'}</small>
 {i.has_receipt&&<details><summary>Chekni ko‘rish</summary><a href={'/api/admin/transfers/'+i.id+'/receipt'} target="_blank" rel="noopener noreferrer">
 <img loading="lazy" alt={'Chek #'+i.id} src={'/api/admin/transfers/'+i.id+'/receipt'}/></a></details>}
 {i.state==='pending'&&<fieldset disabled={busy}>
 <label className="pay-check"><input type="checkbox" checked={verified} onChange={e=>verify(e.target.checked)}/>{i.is_test?'Sinov chekini ko‘rdim. Daromadga qo‘shilmaydi.':'Pul tushganini, summa va tranzaksiya raqamini bankda tekshirdim.'}</label>
 <button className="pay-primary" disabled={!verified||!i.target} onClick={()=>act('approved')}>Tasdiqlash</button>
 <input placeholder="Rad etish sababi" maxLength={240} value={reason} onChange={e=>write(e.target.value)}/>
 <button disabled={!reason.trim()} onClick={()=>act('rejected')}>Rad etish</button>
 {error&&<p role="alert">{error}</p>}</fieldset>}</Record>
}
function Desk({count,bump}){
 const [tab,open]=useState('Cheklar'),[status,pick]=useState('pending'),[data,set]=useState(),[error,say]=useState('')
 const seq=useRef(0)
 async function load(before=0){
  const id=++seq.current
  try{
   const r=await api('admin/transfers?state='+status+'&before='+before)
   if(id===seq.current){set(before?{...r,items:[...data.items,...r.items]}:r);say('')}
  }catch(e){if(id===seq.current)say(e.message)}
 }
 useEffect(()=>{set(null);load()},[status])
 useEffect(()=>{if(data&&tab==='Cheklar'&&status==='pending'&&count>0&&data.items[0]?.id!==count)load()},[count])
 return <><div className="pay-tabs">{['Cheklar','Daromad','Sozlamalar'].map(n=><button key={n} aria-pressed={tab===n} onClick={()=>open(n)}>{n}</button>)}</div>
 {tab==='Sozlamalar'?<Settings/>:<>
 {error&&<p role="alert">{error}</p>}
 {tab==='Cheklar'&&<div className="pay-line"><select aria-label="Chek holati" value={status} onChange={e=>pick(e.target.value)}>{Object.entries(states).map(([k,v])=><option value={k} key={k}>{v}</option>)}</select><button onClick={()=>load()}>Yangilash</button></div>}
 {!data?<p>Yuklanmoqda…</p>:tab==='Daromad'?<>
 <h2>Tasdiqlangan tushum</h2><small>Toshkent vaqti · tasdiqlangan cheklar · sinovlar hisobga olinmaydi</small>
 <div className="pay-stats">{[['today','Bugun'],['month','Shu oy'],['total','Jami']].map(([k,label])=><article key={k}><small>{label}</small><strong>{sum(data.stats.reduce((n,s)=>n+s[k],0))}</strong></article>)}</div>
 {data.stats.map(s=><article key={s.product} className="pay-line"><b>{title(data,s.product)} · {s.n} ta</b><span>{sum(s.total)}</span></article>)}</>:
 <>{!data.items.length&&<p>Bu bo‘limda cheklar yo‘q.</p>}{data.items.map(i=><Review key={i.id} item={i} data={data} reload={async()=>{bump();await load()}}/>)}
 {data.more&&<button onClick={()=>load(data.items[data.items.length-1].id)}>Yana ko‘rsatish</button>}</>}</>}</>
}
export function BillingAdmin({receipts,bump,say,buttonRef}){
 const [open,toggle]=useState(false)
 const last=useRef(0)
 useEffect(()=>{
  const update=()=>{if(!document.hidden)bump()}
  document.addEventListener('visibilitychange',update)
  return ()=>document.removeEventListener('visibilitychange',update)
 },[bump])
 useEffect(()=>{if(receipts?.latest>last.current){last.current=receipts.latest;say('Yangi to‘lov cheki · '+receipts.n+' ta tekshiruvda')}},[receipts?.latest])
 return <><button ref={buttonRef} className="pay-alert" aria-label="To‘lovlar" title="To‘lovlar" onClick={()=>toggle(true)}><FiBell/><span>To‘lovlar</span>{!!receipts?.n&&<b>{receipts.n}</b>}</button>
 {open&&<Window heading="To‘lovlar" close={()=>toggle(false)}><Desk count={receipts?.latest} bump={bump}/></Window>}</>
}

function TestExpiry({refresh}){
 const [busy,wait]=useState(false),[error,say]=useState('')
 async function expire(){
  if(busy||!confirm('Shu sinov hisobidagi barcha kurslar muddati tugaydi. Chek tasdiqlangach tanlangan kurs ochiladi. Davom etasizmi?'))return
  wait(true);say('')
  try{
   await api('payments/test-expire',{})
   await refresh()
   window.scrollTo(0,0)
  }catch(e){say(e.message)}finally{wait(false)}
 }
 return <div className="pay-demo">
 <em className="pay-test">Sinov</em>Barcha kurslar qulflanadi. Premium va natijalar saqlanadi.
 <button style={{width:'100%',marginTop:10}} disabled={busy} onClick={expire}>{busy?'Qulflanmoqda…':'Kurs muddatini tugatish'}</button>
 {error&&<p role="alert">{error}</p>}</div>
}

export function Deadlines({data,catalog,refresh,preview,test}){
 const ends=Object.entries(data.deadlines||{})
 if(!ends.length&&data.access_end)ends.push(['account',data.access_end])
 if(data.premium_end>0)ends.push(['premium',data.premium_end])
 ends.sort((a,b)=>(a[1]||Infinity)-(b[1]||Infinity))
 const time=Date.now()/1000
 return <section className="pay pay-dates">
 {test&&<TestExpiry refresh={refresh}/>}
 {ends.map(([k,end])=>{
  const name=k==='premium'?'Premium':catalog.find(c=>c.id===k)?.title||'Kirish'
  const remaining=end-time
  const warn=end&&remaining<=259200
  return <div key={k} className="pay-line" data-warn={!!warn}><span><b>{name}</b><small>{!end?'Muddatsiz':remaining<=0?'Muddat tugagan · '+date(end):(warn&&remaining<86400?'Tugashiga '+Math.ceil(remaining/3600)+' soat qoldi · ':warn?'Tugashiga '+Math.ceil(remaining/86400)+' kun qoldi · ':'')+date(end)}</small></span>
  {!!warn&&<PayButton label="Uzaytirish" initial={k} refresh={refresh} preview={preview}/>}</div>
 })}
 {data.latest_payment&&<div className="pay-line"><span>Oxirgi chek<small data-state={data.latest_payment}>{states[data.latest_payment]}</small></span>
 <PayButton preview={preview} label="Tarix" startHistory refresh={refresh}/></div>}
 <PayButton preview={preview} label="To‘lovlar va tarix" refresh={refresh}/></section>
}

export function Locked({data,admin,preview,refresh,exit}){
 const future=data.access_start*1000>Date.now()
 return <main className="pay-block"><section className="pay">
 <img width="54" height="54" src="/saiko.png" alt="Saiko Edu"/>
 <h1>{future?'Kurs hali boshlanmadi':'Kirish muddati tugadi'}</h1>
 <p>{future?date(data.access_start)+' dan kirishingiz mumkin.':'Natijalaringiz saqlandi. Kursni tanlang va to‘lov chekini yuboring. Tasdiqlangach, shu kurs ochiladi.'}</p>
 {!future&&!preview&&<Checkout locked refresh={refresh}/>}
 <div className="pay-line"><button onClick={refresh}>Holatni tekshirish</button><button onClick={exit}>{admin?'Admin panelga qaytish':'Chiqish'}</button></div>
 </section></main>
}

import {useEffect,useState} from 'react'
import {FiChevronLeft,FiChevronRight,FiRefreshCw} from 'react-icons/fi'
import {api} from './api'
import './adminActivity.css'

const periods={day:'Kunlik',week:'Haftalik',month:'Oylik',year:'Yillik'}
const metrics={people:'Kirgan o‘quvchilar',logins:'Jami kirishlar',active:'Faol o‘quvchilar',joined:'Yangi hisoblar',authors:'Ish yuborganlar',works:'Amaliy ishlar',tests:'Test urinishlari'}
const states={approved:'Qabul qilingan',pending:'Kutilmoqda',rejected:'Qaytarilgan'}
const labels={...metrics,...states}
const months='Yan Fev Mar Apr May Iyn Iyl Avg Sen Okt Noy Dek'.split(' ')
const date=s=>s.split('-').reverse().join('.')
function slot(s){
 if(s.length===2)return s+':00'
 const [,m,d]=s.split('-')
 return d?Number(d)+' '+months[m-1]:months[m-1]
}
export default function AdminActivity({visible}){
 const [period,choose]=useState('week'),[anchor,jump]=useState(''),[metric,select]=useState('people')
 const [report,set]=useState(null),[error,fail]=useState(false),[reload,refresh]=useState(0)
 const [picked,pick]=useState(null)
 useEffect(()=>{
  if(!visible)return
  let live=true
  set(null);fail(false);pick(null)
  api('admin/activity?period='+period+(anchor?'&date='+anchor:'')).then(result=>{
   if(live)set(result)
  }).catch(()=>{if(live)fail(true)})
  return ()=>{live=false}
 },[visible,period,anchor,reload])
 const points=report?.points||[]
 const high=Math.max(1,...points.map(p=>p[metric]||0))
 const point=points.find(p=>p.slot===picked)||points.at(-1)
 const tile=([k,title])=><button type="button" key={k} aria-pressed={metric===k}
  onClick={()=>{select(k);pick(null)}}><span>{title}</span><strong>{report.total[k].toLocaleString('uz-UZ')}</strong></button>
 return <section className="ax-card ax-gl edu-report" aria-label="O‘quvchilar statistikasi">
  <div className="er-head"><h2>Statistika</h2>
   <button aria-label="Statistikani yangilash" onClick={()=>refresh(r=>r+1)}><FiRefreshCw/> Yangilash</button></div>
  <div className="er-tabs">{Object.entries(periods).map(([k,title])=>
   <button key={k} aria-pressed={period===k} onClick={()=>{choose(k);jump('');pick(null)}}>{title}</button>)}</div>
  {error?<p role="alert">Statistika yuklanmadi. Yangilashni bosing.</p>:!report?<p role="status">Hisobot yuklanmoqda…</p>:<>
   <div className="er-nav">
    <button aria-label="Oldingi davr" disabled={!report.previous} onClick={()=>jump(report.previous)}><FiChevronLeft/></button>
    <b>{date(report.start)}{report.start!==report.last?' – '+date(report.last):''}</b>
    <button aria-label="Keyingi davr" disabled={!report.following} onClick={()=>jump(report.following)}><FiChevronRight/></button>
    <input aria-label="Davr ichidan sana tanlash" type="date" min="2000-01-01" max={report.today} value={anchor||report.today}
     onChange={e=>{if(e.target.validity.valid&&e.target.value)jump(e.target.value)}}/>
    {anchor&&<button onClick={()=>jump('')}>Bugun</button>}
   </div>
   <div className="er-grid">{Object.entries(metrics).map(tile)}</div>
   <h3>Amaliy ishlar · {report.total.works}</h3>
   <div className="er-strip">{Object.keys(states).map(k=><i key={k} style={{flexGrow:report.total[k]}}/>)}</div>
   <div className="er-grid er-review">{Object.entries(states).map(tile)}</div>
   <p>Tanlangan davrda yuborilgan ishlarning hozirgi holati. Grafikni o‘zgartirish uchun ko‘rsatkichni tanlang.</p>
   <div className="er-head"><h3>{labels[metric]}</h3>
    {point&&point[metric]!=null&&<b aria-live="polite">{slot(point.slot)} · {point[metric]}</b>}</div>
   {period==='day'&&metric==='active'?<p>Faollik kun bo‘yicha saqlanadi. Soatlik grafik uchun «Kirgan o‘quvchilar»ni tanlang.</p>:
    points.every(p=>!p[metric])?<p>Bu davrda ushbu ko‘rsatkich bo‘yicha qayd yo‘q.</p>:
    <div className="er-scroll"><div className="er-bars" style={{minWidth:points.length*52}}>
     {points.map(p=><button key={p.slot} aria-pressed={point?.slot===p.slot} onClick={()=>pick(p.slot)}>
      <strong>{p[metric]}</strong><i style={{height:Math.max(2,120*p[metric]/high)}}/><span>{slot(p.slot)}</span>
     </button>)}
    </div></div>}
   <p>Toshkent vaqti · Hafta dushanbadan boshlanadi. Bir o‘quvchi davr bo‘yicha bir marta sanaladi. Jami kirishlarga takroriy kirishlar ham kiradi.</p>
   <p>Faol o‘quvchilar — kabinetni ochganlar, jumladan avval kirganlar. Admin va sinov hisoblari chiqarib tashlangan.</p>
  </>}
 </section>
}

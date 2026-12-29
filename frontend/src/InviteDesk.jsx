import {useEffect,useState} from 'react'
import {FiGift,FiRefreshCw,FiChevronDown,FiArrowRight} from 'react-icons/fi'
import {api} from './api'
import './inviteDesk.css'

const fmt=new Intl.DateTimeFormat('uz-UZ',{timeZone:'Asia/Tashkent',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hour12:false})
const date=t=>t?fmt.format(t*1000):'—'
const status={approved:'Tasdiqlangan',pending:'Tekshiruvda',rejected:'Rad etilgan'}
const filters=[['Barchasi',()=>true],['To‘langan',x=>x.state==='approved'],['Tekshiruvda',x=>x.state==='pending'],['Rad etilgan',x=>x.state==='rejected'],['To‘lanmagan',x=>!x.state],['Mukofot berilgan',x=>x.paid],['Kunlar qo‘shilgan',x=>x.applied],['Kunlar saqlangan',x=>x.rewarded&&!x.applied],['To‘langan, bonussiz',x=>x.state==='approved'&&!x.paid]]
function Person({title,name,suffix}){
 return <div><small>{title}</small><strong>{name||(suffix?'Ism kiritilmagan':'Hisob o‘chirilgan')}</strong>{suffix&&<small>••• {suffix}</small>}</div>
}
function Record({x}){
 const legacy=x.paid&&!x.rewarded
 const old=x.old_notice?.includes('+300 Coin')
 return <article>
 <div className="iv-pair"><Person title="Taklif qilgan" name={x.host} suffix={x.host_suffix}/><FiArrowRight/><Person title="Taklif qilingan" name={x.guest} suffix={x.guest_suffix}/></div>
 <div className="iv-facts">
 <div><small>Kurs to‘lovi</small><b data-tone={x.state}>{status[x.state]||'To‘lanmagan'}</b>
 {x.receipt&&<small>{x.product} · {Number(x.amount).toLocaleString('uz-UZ')} so‘m · #{x.receipt}</small>}</div>
 <div><small>Coin</small><b data-tone={x.rewarded||old?'approved':''}>{x.rewarded?'+'+x.coins+' Coin berildi':old?'+300 Coin berildi':legacy?'Eski mukofot':'Berilmagan'}</b></div>
 <div><small>Kurs muddati</small><b data-tone={x.applied?'approved':x.rewarded?'pending':''}>{x.rewarded?'+'+x.days+(x.applied?' kun qo‘shildi':' kun saqlandi'):legacy?'Eski yozuv':'Qo‘shilmagan'}</b>
 {x.rewarded&&<small>{x.applied?<>{x.course}<br/>{date(x.expires)} gacha</>:'Keyingi pullik kurs uchun'}</small>}</div>
 </div>
 {legacy&&<p>{x.old_notice||'Eski mukofot qayd etilgan. Miqdori va muddati alohida saqlanmagan.'}</p>}
 {!x.paid&&x.state==='approved'&&<p>{x.own_payment?'Mukofot qayd etilmagan. Hisob holatini tekshiring.':'Boshqa kishi to‘lagan. Bonus uchun o‘quvchi o‘zi to‘lashi kerak.'}</p>}
 <details><summary>Sanalar · Toshkent vaqti</summary>
 <small>Kod kiritildi · {date(x.accepted)}</small>
 {x.receipt&&<small>Chek yuborildi · {date(x.created)}</small>}
 {x.reviewed&&<small>Chek tekshirildi · {date(x.reviewed)}</small>}
 {x.rewarded&&<small>Coin berildi · {date(x.rewarded)}</small>}
 {x.applied&&<small>Kurs uzaytirildi · {date(x.applied)}</small>}
 </details></article>
}
export default function InviteDesk({tick}){
 const [open,toggle]=useState(false),[items,set]=useState(null),[error,say]=useState(''),[reload,refresh]=useState(0)
 const [query,search]=useState(''),[filter,choose]=useState(0),[limit,show]=useState(12)
 useEffect(()=>{
  if(!open)return
  let active=true
  api('admin/invitations').then(d=>{if(active){set(d.items);say('')}}).catch(e=>{if(active)say(e.message)})
  return ()=>{active=false}
 },[open,tick,reload])
 const q=query.trim().toLowerCase()
 const list=items?.filter(x=>filters[filter][1](x)&&[x.host,x.guest,x.host_suffix,x.guest_suffix,x.receipt].some(v=>String(v??'').toLowerCase().includes(q)))
 return <section className="iv-desk">
 <button className="iv-open" aria-expanded={open} onClick={()=>toggle(v=>!v)}><FiGift/><span>Takliflar<small>Do‘stlar, to‘lovlar va mukofotlar</small></span><FiChevronDown/></button>
 {open&&<div className="iv-body">
 <div className="iv-tools"><input type="search" placeholder="Ism, oxirgi 4 raqam yoki chek №" aria-label="Takliflarni qidirish" value={query} onChange={e=>{search(e.target.value);show(12)}}/>
 <select aria-label="Taklif holati" value={filter} onChange={e=>{choose(+e.target.value);show(12)}}>{filters.map(([name],i)=><option key={name} value={i}>{name}</option>)}</select>
 <button aria-label="Yangilash" onClick={()=>refresh(n=>n+1)}><FiRefreshCw/></button></div>
 {error&&<p role="alert">Yangilanmadi. {error}</p>}
 {items?<><div className="iv-totals">{[['Taklif',items.length],['To‘langan',items.filter(filters[1][1]).length],['Mukofot',items.filter(x=>x.paid).length]].map(([label,n])=><span key={label}><b>{n}</b>{label}</span>)}</div>
 <small>{list.length} ta natija · Premium va sinov cheklari hisobga olinmaydi</small>
 {list.slice(0,limit).map(x=><Record key={x.id} x={x}/>)}
 {!list.length&&<p>{items.length?'Mos taklif topilmadi.':'Hozircha taklif yo‘q.'}</p>}
 {list.length>limit&&<button onClick={()=>show(limit+12)}>Yana ko‘rsatish</button>}
 </>:!error&&<p>Yuklanmoqda…</p>}
 </div>}
 </section>
}
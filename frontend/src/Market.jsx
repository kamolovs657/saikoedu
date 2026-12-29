import {useEffect,useState} from 'react'
import {api} from './api'
import Ornament from './Ornament'
import './market.css'

export default function Market(){
 const [wallet,set]=useState(null),[busy,wait]=useState(false),[message,tell]=useState('')
 const [confirm,choose]=useState(null)
 async function load(action,item){
  wait(true);tell('')
  try{
   set(await api('market',action?{action,item:item.id}:undefined))
   choose(null)
   tell(action==='buy'?item.name+' olindi. Profilga qo‘yishingiz mumkin.':action?'Profil yangilandi.':'')
  }catch(e){tell(e.message)}finally{wait(false)}
 }
 useEffect(()=>{load()},[])
 return <section className="sc-market">
 <div className="sc-wallet">
 <button disabled={busy} onClick={()=>load()}>Yangilash</button>
 <small>SAIKO COIN · HAMYON</small>
 <h2>{wallet?wallet.balance+' Coin':'…'}</h2>
 {wallet&&<div>Jami ball {wallet.earned} · Sarflangan {wallet.spent}</div>}
 <p>Darsni o‘qing, test va amaliy ishlarni bajaring. Xaridlar reytingdagi balingizni kamaytirmaydi.</p>
 </div>
 <p role="status">{busy?'Yuklanmoqda…':message}</p>
 {wallet&&<><h3>Profil bezaklari</h3><p>Tanlagan bezagingiz profilingizda ismingiz ostida ko‘rinadi.</p>
 <div className="sc-shelf">{wallet.items.map(i=>{
 const missing=i.price-wallet.balance
 return <article key={i.id}>
 <Ornament id={i.id}/>
 {i.owned?<button disabled={busy} onClick={()=>load(i.active?'remove':'wear',i)}>{i.active?'✓ Profilda · Olib tashlash':'Profilga qo‘yish'}</button>:
 confirm===i.id?<div><button disabled={busy} onClick={()=>load('buy',i)}>{i.price} Coin sarflash</button> <button disabled={busy} onClick={()=>choose(null)}>Bekor</button></div>:
 <button disabled={busy||missing>0} onClick={()=>choose(i.id)}>{i.price} Coin · {missing>0?missing+' yetmaydi':'Sotib olish'}</button>}
 </article>
 })}</div>
 <h3>Oxirgi operatsiyalar</h3>
 {!wallet.history.length&&<p>Hozircha operatsiyalar yo‘q.</p>}
 {wallet.history.map((h,i)=><div className="sc-line" key={i}><span>{h.reason}<br/><small>{new Date(h.created*1000).toLocaleString('uz-UZ')}</small></span><b>{h.delta>0?'+':''}{h.delta} Coin</b></div>)}</>}
 </section>
}

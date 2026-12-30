import {memo,useEffect,useRef,useState} from 'react'
import {createPortal} from 'react-dom'
import {FiCheck,FiChevronDown,FiClock,FiFilm,FiImage,FiMaximize2,FiPlay,FiRefreshCw,FiRotateCcw,FiShoppingBag,FiStar,FiUser,FiX} from 'react-icons/fi'
import {api} from './api'
import {formatCoins} from './Display'
import {Banner,Frame,Portrait} from './AtelierArt'
import Ornament from './Ornament'
import './market.css'

const slots = [
  ['frame','Ramkalar',FiStar],['avatar','Avatarlar',FiUser],
  ['banner','Bannerlar',FiImage],['ornament','Bezaklar',FiShoppingBag]
]
const filters=['Barchasi','Animatsiyali','Oddiy','Menda bor']
function Coin({amount}) {
  return <span className="am-price"><i aria-hidden="true">S</i>{formatCoins(amount)} Coin</span>
}
const Sample=memo(function Sample({item}){
  if(item.slot==='banner')return <Banner id={item.id} thumbnail/>
  if(item.slot==='ornament')return <Ornament id={item.id}/>
  return item.slot==='frame'?<div className="am-ring"><Frame id={item.id}/></div>:
    <div className="am-avatar"><Portrait look={{avatar:item.id}}/></div>
})

function Shelf({onClose,onChange,name,photo,cover,originalFrame,still}){
  const [wallet,set]=useState(null), [busy,wait]=useState(true), [message,tell]=useState('')
  const [slot,changeSlot]=useState('frame'), [filter,filterBy]=useState(0)
  const [limit,showMore]=useState(12)
  const [query,search]=useState('')
  const [wide,expand]=useState(false),[profile,withProfile]=useState(false)
  const [trials,tryOn]=useState({}), [pending,confirm]=useState(null)
  const [history,showHistory]=useState(false), [cheap,sort]=useState(false)
  const [fallback,setFallback]=useState(null)
  const grid=useRef(null), lock=useRef(false)
  async function load(action,item){
    if(lock.current)return
    lock.current=true
    wait(true);tell('')
    try{
      const d=await api('market',action?{action,item:item.id,expected:item.price}:undefined)
      set(d)
      if(action){
        onChange?.(d.equipped)
        if(!d.creator)window.dispatchEvent(new CustomEvent('saiko-appearance',{detail:d.equipped}))
        window.dispatchEvent(new CustomEvent('saiko-wallet',{detail:d.balance}))
      }
      if(action==='remove'){
        tryOn(prev=>({...prev,[item.slot]:null}))
        tell(item.name+' olib tashlandi. Inventarda saqlandi.')
      }
      if(action==='wear')tell(item.name+' profilga o‘rnatildi.')
      if(action==='buy')tell(item.name+' olindi. Endi profilga o‘rnating.')
    }catch(e){tell(e.message)}
    finally{lock.current=false;wait(false);confirm(null)}
  }
  useEffect(()=>{
    load()
    if(!onClose)api('my-card').then(r=>setFallback(r.profile)).catch(()=>{})
  },[])
  useEffect(()=>{showMore(12);if(grid.current)grid.current.scrollTop=0},[slot,filter,cheap,query])
  if(!wallet)return <div className="am-loading" role="status">{busy?'Do‘kon yuklanmoqda…':message}
    {!busy&&<button onClick={()=>load()}>Qayta urinish</button>}{onClose&&<button onClick={onClose}>Yopish</button>}</div>

  const equipped=wallet.equipped||{}
  const list=wallet.items.filter(i=>(i.slot||'ornament')===slot&&i.name.toLowerCase().includes(query.trim().toLowerCase())&&[true,i.motion,!i.motion,i.owned][filter])
  list.sort((a,b)=>cheap?a.price-b.price:Number(!!b.fresh)-Number(!!a.fresh))
  const selected=trials[slot]===null?null:list.find(i=>i.id===(trials[slot]||equipped[slot]))||list[0]
  const look={...equipped,...trials}
  if(selected)look[slot]=selected.id
  const different=Object.keys(look).some(k=>look[k]!==equipped[k]&&look[k])
  const missing=selected?selected.price-wallet.balance:0
  const image=fallback?.avatar?'/api/my-card/image/avatar':photo
  const title=fallback?.nickname||name||'Profilim'
  const inventory=wallet.items.filter(i=>i.owned).length
  function choose(i){
    tryOn(old=>({...old,[i.slot]:i.id}))
    tell('');confirm(null)
  }
  function reset(){
    tryOn(equipped[slot]?{}:{[slot]:null});tell('');confirm(null);filterBy(0)
  }
  function tab(k){
    search('');changeSlot(k);tell('');confirm(null)
    if(k==='ornament'&&[1,2].includes(filter))filterBy(0)
  }
  const bannerTab=slot==='banner'&&!!look.banner
  return <>
    <header className="am-head">
      <div><FiShoppingBag/><h2>Profil do‘koni</h2></div>
      <div>
        {wallet.creator?<span className="am-owner">Yaratuvchi</span>:
          <button type="button" className="am-balance" aria-label="Hamyon va xaridlar" onClick={()=>showHistory(!history)}>
            <Coin amount={wallet.balance}/><FiChevronDown/>
          </button>}
        {!wallet.creator&&<button className="am-round am-history" type="button" aria-label="Operatsiyalar" onClick={()=>showHistory(!history)}><FiClock/></button>}
        {onClose&&<button className="am-round" type="button" aria-label="Do‘konni yopish" disabled={busy} onClick={onClose}><FiX/></button>}
      </div>
    </header>
    {history?<section className="am-ledger">
      <button type="button" onClick={()=>showHistory(false)}>← Do‘konga qaytish</button>
      <button type="button" disabled={busy} onClick={()=>load()}><FiRefreshCw/> Yangilash</button>
      <h3>SAIKO Coin</h3><Coin amount={wallet.balance}/>
      <p>Jami ball {formatCoins(wallet.earned)} · Sarflangan {formatCoins(wallet.spent)} Coin</p>
      <p>Dars, test va amaliy ishlar uchun coin olasiz. Do‘kon va Market umumiy hamyondan foydalanadi. Xarid reytingdagi ballni kamaytirmaydi.</p>
      <h3>Oxirgi operatsiyalar</h3>
      {!wallet.history.length&&<p>Hozircha operatsiyalar yo‘q.</p>}
      {wallet.history.map((h,i)=><div className="am-line" key={i}><span>{h.reason}<br/><small>{new Date(h.created*1000).toLocaleString('uz-UZ')}</small></span><b>{h.delta>0?'+':''}{formatCoins(h.delta)} Coin</b></div>)}
      <p role="status">{message}</p>
    </section>:
    <div className="am-body">
      <section className="am-preview" aria-label="Profilda sinab ko‘rish">
        <div className="am-scene" data-art-only={bannerTab&&!profile} data-paused={!!still}>
          {look.banner?<Banner key={look.banner} id={look.banner} still={still||wide}/>:
            cover||<div className="am-default" style={{backgroundImage:fallback?.cover?'url(/api/my-card/image/cover)':undefined}}/>}
          {bannerTab&&<div className="am-zoom">
            <button type="button" aria-label="Bannerni kengaytirish" onClick={()=>expand(true)}><FiMaximize2/></button>
            <button type="button" aria-pressed={profile} aria-label={profile?'Faqat banner':'Profil bilan ko‘rish'} onClick={()=>withProfile(!profile)}>{profile?<FiImage/>:<FiUser/>}</button>
          </div>}
          <div className="am-shade"/>
          <div className="am-who">
            <div className={'am-icon '+(look.frame?'am-framed':'')}>
              <Portrait look={look} name={title} src={image}>{originalFrame}</Portrait>
            </div>
            <div><small>{different?'SINOV':'PROFILDA'}</small><strong>{title}</strong>
              {look.ornament&&<Ornament id={look.ornament}/>}</div>
          </div>
          {Object.values(trials).some(Boolean)&&different&&<button type="button" className="am-reset" aria-label="Sinovni qaytadan boshlash" disabled={busy} onClick={reset}><FiRotateCcw/></button>}
        </div>
        {selected&&<div className="am-details">
          <div><strong>{selected.name}</strong>
            <small>{selected.active?'Profilga o‘rnatilgan':selected.owned?'Inventarda':missing>0?formatCoins(missing)+'\u00a0Coin yetmaydi':selected.motion?selected.slot==='banner'?'Video-banner':'Animatsiyali':'Oddiy'}</small>
          </div>
          {selected.owned?<button type="button" className={'am-buy '+(selected.active?'am-takeoff':'')} disabled={busy}
            onClick={()=>load(selected.active?'remove':'wear',selected)}>{selected.active?'Yechish':'Profilga o‘rnatish'}</button>:
            <button type="button" className="am-buy" disabled={busy||missing>0} onClick={()=>confirm(selected)}>
              {missing<=0&&'Sotib\u00a0olish '}{formatCoins(selected.price)}&nbsp;Coin
            </button>}
        </div>}
        {!selected&&<div className="am-rest">{list.length?'Sinash uchun buyumni tanlang.':'Boshqa bo‘lim yoki filtr tanlang.'}</div>}
        <div className="am-feedback" role="status">{busy?'Yangilanmoqda…':message}</div>
        <p className="am-tip">Ramka, avatar va bannerni birga sinab ko‘ring. Faqat tanlangan buyum o‘rnatiladi. Yechsangiz, avvalgi ko‘rinish qaytadi.</p>
        <div className="am-inventory"><FiShoppingBag/> Inventar <b>{inventory} / {wallet.items.length}</b></div>
      </section>
      <section className="am-browse" aria-label="Bezaklar katalogi">
        <div className="am-tabs">
          {slots.map(([id,label,Icon])=><button key={id} type="button" disabled={busy} onClick={()=>tab(id)} aria-pressed={slot===id}>
            <Icon/>{label}</button>)}
        </div>
        <div className="am-filters">
          <input className="am-search" value={query} type="search" aria-label="Buyum qidirish" placeholder="Qidirish…" onChange={e=>{search(e.target.value);confirm(null)}}/>
          {filters.map((label,i)=>slot==='ornament'&&[1,2].includes(i)?null:<button type="button" key={i} disabled={busy} onClick={()=>{filterBy(i);tell('')}} aria-pressed={filter===i}>{label}</button>)}
          <button type="button" aria-label="Arzondan boshlab saralash" aria-pressed={cheap} onClick={()=>sort(!cheap)}>Narx {cheap?'✓':'↑'}</button>
        </div>
        <div className="am-grid" ref={grid} onScroll={e=>{
           const el=e.currentTarget
           if(limit<list.length&&el.scrollHeight-el.scrollTop-el.clientHeight<160)showMore(limit+12)
         }} data-slot={slot}>
          {list.slice(0,limit).map(i=><button key={i.id} data-new={!!i.fresh} type="button" className="am-card" disabled={busy} aria-pressed={selected?.id===i.id}
              onClick={()=>choose(i)} data-item={i.id}>
            <div className="am-sample"><Sample item={i}/></div>
            {i.active&&<i className="am-worn" aria-label="Profilda"><FiCheck/></i>}
            {i.motion&&<i className="am-motion" aria-label={i.slot==='banner'?'Video':'Animatsiyali'}>{i.slot==='banner'?<FiFilm/>:<FiPlay/>}</i>}
            <strong>{i.name}</strong>
            {i.owned?<span className="am-have">{i.active?'Profilda':'Inventarda'}</span>:<Coin amount={i.price}/>}
          </button>)}
          {limit<list.length&&<button type="button" style={{gridColumn:'1/-1',minHeight:44}} onClick={()=>showMore(limit+12)}>Yana ko‘rsatish · {limit} / {list.length}</button>}
          {!list.length&&<div className="am-empty">Mos buyum topilmadi.<button type="button" onClick={()=>{search('');filterBy(0)}}>Barchasini ko‘rish</button></div>}
        </div>
      </section>
    </div>}
    {wide&&look.banner&&<WideBanner id={look.banner} name={wallet.items.find(i=>i.id===look.banner)?.name} still={still} close={()=>expand(false)}/>}
    {pending&&<Purchase item={pending} balance={wallet.balance} busy={busy} cancel={()=>confirm(null)} buy={()=>load('buy',pending)}/>}
  </>
}
function WideBanner({id,name,still,close}){
  const ref=useRef(null)
  useEffect(()=>{const dialog=ref.current;dialog.showModal();return ()=>dialog.close()},[])
  return <dialog ref={ref} aria-label="Keng banner" className="am-wide"
    onCancel={e=>{e.preventDefault();e.stopPropagation();close()}}
    onClick={e=>{if(e.target===ref.current)close()}}>
    <header><strong>{name}</strong><button type="button" aria-label="Keng ko‘rinishni yopish" onClick={close}><FiX/></button></header>
    <Banner id={id} still={still}/>
  </dialog>
}
function Purchase({item,balance,busy,cancel,buy}){
  const ref=useRef(null)
  useEffect(()=>{const d=ref.current;d.showModal();return ()=>d.close()},[])
  return <dialog className="am-confirm" ref={ref} aria-label="Xaridni tasdiqlash" onCancel={e=>{e.preventDefault();if(!busy)cancel()}}>
    <div className="am-sample"><Sample item={item}/></div>
    <h3>{item.name}</h3>
    <p>{formatCoins(item.price)} Coin evaziga sotib olasizmi?</p>
    <p>Qoldiq <b>{formatCoins(balance)} → {formatCoins(balance-item.price)} Coin</b></p>
    <div><button type="button" disabled={busy} onClick={cancel}>Bekor qilish</button>
      <button className="am-buy" type="button" disabled={busy} onClick={buy}>{busy?'Kuting…':'Tasdiqlash'}</button></div>
  </dialog>
}
export default function Market(props){
  const modal=useRef(null)
  useEffect(()=>{
    const d=modal.current
    if(!d)return
    d.showModal()
    const before=document.body.style.overflow
    document.body.style.overflow='hidden'
    return ()=>{d.close();document.body.style.overflow=before}
  },[])
  if(!props.onClose)return <section className="am-shop am-page"><Shelf {...props}/></section>
  return createPortal(<dialog ref={modal} className="am-shop" aria-label="Profil do‘koni"
    onCancel={e=>{e.preventDefault();if(!e.currentTarget.querySelector('.am-head .am-round:disabled'))props.onClose()}}><Shelf {...props}/></dialog>,document.body)
}

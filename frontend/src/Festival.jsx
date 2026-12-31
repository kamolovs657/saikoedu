import {preferences} from './preferences'
import {useState,useEffect,createContext,useContext} from 'react'
import {festivalDay,override} from './calendar'
const Events=createContext(null)
export function Festival({children,initialPublic=false}){
 const [look,setLook]=useState(()=>initialPublic?{}:preferences())
 useEffect(()=>{
  const update=e=>setLook(e.detail)
  window.addEventListener('saiko-look',update)
  return ()=>window.removeEventListener('saiko-look',update)
 },[])
 const [day,setDay]=useState(()=>initialPublic?null:festivalDay())
 useEffect(()=>{if(initialPublic){setLook(preferences());setDay(festivalDay())}},[initialPublic])
 useEffect(()=>{
   let id
   const refresh=()=>{
     clearTimeout(id)
     const next=festivalDay()
     setDay(next)
     const midnight=Date.parse(next.today+'T00:00:00+05:00')+86400000
     id=setTimeout(refresh,Math.max(50,midnight-Date.now()+20))
   }
   refresh()
   const sync=()=>fetch('/api/calendar').then(r=>r.json()).then(r=>{if(r.dates){override(r.dates);refresh()}}).catch(()=>{})
   sync();window.addEventListener('datesChanged',sync);const renew=setInterval(sync,3600000)
   document.addEventListener('visibilitychange',refresh)
   return ()=>{clearTimeout(id);clearInterval(renew);window.removeEventListener('datesChanged',sync);document.removeEventListener('visibilitychange',refresh)}
 },[])
 const [name,title,mark,color]=day?.theme||['normal','','','#91baff']
 const on=name!=='normal'
 return <Events.Provider value={{name,title,mark,on,look,day}}>
  <div className="campus" data-theme={on?name:'normal'} data-custom={!!look.color} style={{'--fest':look.color||(on?color:'#91baff')}}>
   {children}
   {day?.newYear&&<Celebration key={day.newYear} year={day.newYear}/>}
  </div>
 </Events.Provider>
}
export function Greeting(){
 const {day}=useContext(Events)
 if(!day)return null
 return <span className="holiday-chip" style={{'--accent':day.color}}>
  <span aria-hidden="true">{day.mark}</span>
  {day.days===0?day.greeting:<>{day.label}<Countdown day={day}/></>}
 </span>
}
function Countdown({day}){
 const [now,setNow]=useState(Date.now)
 useEffect(()=>{
  if(day.days!==1)return
  const timer=setInterval(()=>setNow(Date.now()),1000)
  return ()=>clearInterval(timer)
 },[day])
 const remaining=Math.max(0,Math.ceil((Date.parse(day.target+'T00:00:00+05:00')-now)/1000))
 const clock=[remaining/3600,remaining/60%60,remaining%60].map(n=>String(Math.floor(n)).padStart(2,'0')).join(':')
 return <time dateTime={day.target}>{day.days===1?clock:day.days+' kun qoldi'}</time>
}
const colors=['#ffbb69','#69dfff','#fe7899','#6cfdbe','#fbe496','#ae9eff']
const flurries=Array.from({length:32},(_,i)=>({
 left:(i*37%100)+'%',fontSize:(i%3===0?12:5+i%3)+'px',
 animationDuration:(5+i%6)+'s',animationDelay:-(i*1.37%10)+'s','--wind':(i%2?-1:1)*(12+i%22)+'px'
}))
function Flag(){
 return <svg viewBox="0 0 100 50" width="34" height="17" fill="white">
  <path fill="#ce1126" d="M0 0H100V50H0z"/>
  <path fill="#0099b5" d="M0 0H100V16H0z"/>
  <path d="M0 17H100V33H0z"/>
  <path fill="#1eb53a" d="M0 34H100V50H0z"/>
  <circle cx="14" cy="8" r="6"/><circle cx="16" cy="8" r="6" fill="#0099b5"/>
  {[3,4,5].map((n,i)=>Array.from({length:n},(_,j)=>
   <path key={j} transform={'translate('+(40-j*4.5)+' '+(3.5+i*4.5)+')'} d="M0-2 .45-.6 1.9-.6 .7.25 1.2 1.6 0 .8-1.2 1.6-.7.25-1.9-.6-.45-.6Z"/>))}
 </svg>
}
function Trim({name,mark}){
 const national=['flag','shield','freedom','anthem','crest'].includes(name)
 return <div className="occasion-row">
  {Array.from({length:25},(_,i)=><span key={i}>
  {national && (i%2 || name==='flag')?<Flag/>:name==='shield'?
   <svg viewBox="0 0 24 26" width="20" height="22">
    <path d="M2 5L12 1L22 5V12Q22 20 12 25Q2 20 2 12Z" fill="#124f50" stroke="#f8d486" strokeWidth="1.5"/>
    <path d="M12 5L14 10H19L15 13L16 18L12 15L8 18L9 13L5 10H10Z" fill="#ffdc88"/>
   </svg>:mark}
  </span>)}
 </div>
}
export function Garland(){
 const {name,on,mark,look,day}=useContext(Events)
 if(!on)return null
 const winter=day.season==='winter',spring=day.season==='spring'
 const lights=winter&&look.lights!=='off'
 const snow=look.snow!=='off'&&(winter||spring||['joy','freedom','youth','eid','autumn'].includes(name))
 return <div aria-hidden="true" className="festival-trim">
 {lights&&<div className="lights">{Array.from({length:typeof window!=='undefined'?Math.min(10,Math.ceil(window.innerWidth/216)+1):10},(_,i)=>
 <svg key={i} viewBox="0 0 216 32" width="216" height="32">
   <path d="M0 1Q108 27 216 1" fill="none" stroke="#869ebe" strokeWidth="1.2"/>
   {colors.map((_,j)=>{
    const t=(j+.5)/6
    return <g key={j} transform={'translate('+216*t+' '+(1+52*t*(1-t))+') rotate('+(t-.5)*28+')'}>
    <rect x="-2.5" y="-1" width="5" height="5" rx="1" fill="#506888"/>
    <ellipse cx="0" cy="7" rx="3.1" ry="4.8" fill={colors[(j+i)%6]} style={{color:colors[(j+i)%6],animationDelay:-(i*3+j*1.3)+'s'}}/>
    </g>
   })}
 </svg>)}</div>}
 {day.days===0&&name!=='winter'&&<Trim name={name} mark={mark}/> }
 {snow&&<div className={'flakes '+day.season}>{flurries.map((style,i)=><span key={i} style={style}>{spring?(i%2?'✿':'❀'):i%3===0?(winter?'❄':name==='autumn'?'🍂':mark):'•'}</span>)}</div>}
 </div>
}

// Decorative satellites move on independent paths, outside the interactive layer.
export function Satellites(){
 return <div aria-hidden="true" className="edu-sky">
   {['web','python','blender'].map(id=><span key={id}><img src={'/course-icons/'+id+'.png'} alt=""/></span>)}
 </div>
}

function Celebration({year}){
 const [visible,show]=useState(false)
 useEffect(()=>{
  let timer,retry,started=false
  function start(){
   if(document.hidden||started)return
   clearTimeout(retry)
   if(document.querySelector("dialog[open], .sx-boot")){
    retry=setTimeout(start,350)
    return
   }
   const key='saiko:new-year:'+year
   try{
    const count=Number(localStorage.getItem(key)||0)
    if(!(count>=0&&count<3))return
    localStorage.setItem(key,String(count+1))
   }catch{return}
   started=true
   show(true)
   timer=setTimeout(()=>show(false),5000)
  }
  retry=setTimeout(start,300)
  document.addEventListener('visibilitychange',start)
  return ()=>{
   clearTimeout(retry)
   clearTimeout(timer)
   document.removeEventListener('visibilitychange',start)
  }
 },[year])
 if(!visible)return null
 return <div className="new-year-show" role="status" onClick={()=>show(false)}>
  {['#6adfff','#ff93cd','#ffd986'].map((color,i)=>
   <div className="skyburst" aria-hidden="true" key={color} style={{color,'--delay':(.15+i*.95)+'s'}}>
    {Array.from({length:36},(_,j)=><i key={j} style={{'--angle':j*10+'deg','--reach':(j%2?10:16)+j%3+'vmin'}}/>)}
   </div>)}
  <div className="year-wish">
   <span>SAIKO EDU</span>
   <strong>{year}</strong>
   <div>Yangi yil muborak!</div>
   <button type="button" onClick={()=>show(false)}>Yopish</button>
  </div>
 </div>
}

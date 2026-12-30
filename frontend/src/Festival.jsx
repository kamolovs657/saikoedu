import {preferences} from './preferences'
import {useState,useEffect,createContext,useContext} from 'react'
import {occasion,override} from './calendar'
const Events=createContext(null)
export function Festival({children,initialPublic=false}){
 const [look,setLook]=useState(()=>initialPublic?{}:preferences())
 useEffect(()=>{
  const update=e=>setLook(e.detail)
  window.addEventListener('saiko-look',update)
  return ()=>window.removeEventListener('saiko-look',update)
 },[])
 const [event,setEvent]=useState(()=>initialPublic?['normal','','','#91baff']:occasion())
 useEffect(()=>{if(initialPublic){setLook(preferences());setEvent(occasion())}},[initialPublic])
 useEffect(()=>{
   const refresh=()=>setEvent(current=>{
     const next=occasion()
     return next[1]===current[1]?current:next
   })
   const sync=()=>fetch('/api/calendar').then(r=>r.json()).then(r=>{if(r.dates){override(r.dates);refresh()}}).catch(()=>{})
   sync();window.addEventListener('datesChanged',sync);const renew=setInterval(sync,3600000)
   const id=setInterval(refresh,60000)
   document.addEventListener('visibilitychange',refresh)
   return ()=>{clearInterval(id);clearInterval(renew);window.removeEventListener('datesChanged',sync);document.removeEventListener('visibilitychange',refresh)}
 },[])
 const [name,title,mark,color]=event
 const on=name!=='normal'
 return <Events.Provider value={{name,title,mark,on,look}}>
  <div className="campus" data-theme={on?name:'normal'} data-custom={!!look.color} style={{'--fest':look.color||(on?color:'#91baff')}}>
   {children}
  </div>
 </Events.Provider>
}
export function Greeting(){
 const {on,title,mark}=useContext(Events)
 return on?<span className="greeting"><span aria-hidden="true">{mark}</span> {title}</span>:null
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
 const {name,on,mark,look}=useContext(Events)
 const lights=look.lights==='on'||(look.lights!=='off'&&name==='winter')
 const snow=look.snow==='on'||(look.snow!=='off'&&['winter','bloom','spring','joy','freedom','youth','eid'].includes(name))
 if(!on&&!lights&&!snow)return null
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
 {on&&name!=='winter'&&!lights&&<Trim name={name} mark={mark}/> }
 {snow&&<div className="flakes">{flurries.map((style,i)=><span key={i} style={style}>{i%3===0?(look.snow==='on'?'❄':mark):'•'}</span>)}</div>}
 </div>
}

// Decorative satellites move on independent paths, outside the interactive layer.
export function Satellites(){
 return <div aria-hidden="true" className="edu-sky">
   {['web','python','blender'].map(id=><span key={id}><img src={'/course-icons/'+id+'.png'} alt=""/></span>)}
 </div>
}

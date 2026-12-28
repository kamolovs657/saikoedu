import {useState,useEffect,createContext,useContext} from 'react'
import {occasion} from './calendar'
const Events=createContext(null)
export function Festival({children}){
 const [event,setEvent]=useState(()=>occasion())
 const [quiet,setQuiet]=useState(()=>{try{return localStorage.getItem('saiko-calm')==='1'}catch{return false}})
 useEffect(()=>{
   const refresh=()=>setEvent(current=>{
     const next=occasion()
     return next[1]===current[1]?current:next
   })
   const id=setInterval(refresh,60000)
   document.addEventListener('visibilitychange',refresh)
   return ()=>{clearInterval(id);document.removeEventListener('visibilitychange',refresh)}
 },[])
 const [name,title,mark,color]=event
 const toggle=()=>{try{localStorage.setItem('saiko-calm',quiet?'0':'1')}catch{}setQuiet(!quiet)}
 const on=name!=='normal'&&!quiet
 return <Events.Provider value={{name,title,mark,on,quiet,toggle}}>
  <div className={'campus'+(quiet?' calm':'')} data-theme={on?name:'normal'} style={{'--fest':on?color:'#91baff'}}>
   {children}
  </div>
 </Events.Provider>
}
export function Greeting(){
 const {on,title,mark}=useContext(Events)
 return on?<span className="greeting"><span aria-hidden="true">{mark}</span> {title}</span>:null
}
export function EffectsSwitch(){
 const {quiet,toggle}=useContext(Events)
 return <button type="button" className="effects-switch" onClick={toggle} aria-pressed={!quiet}
 title={quiet?'Effektlarni yoqish':'Effektlarni o‘chirish'} aria-label="Bayram va harakat effektlari">
 <span aria-hidden="true">{quiet?'○':'✦'}</span></button>
}
const colors=['#ffbb69','#69dfff','#fe7899','#6cfdbe','#fbe496','#ae9eff']
const flurries=Array.from({length:32},(_,i)=>({
 left:(i*37%100)+'%',fontSize:(i%3===0?12:5+i%3)+'px',
 animationDuration:(5+i%6)+'s',animationDelay:-(i*1.37%10)+'s','--wind':(i%2?-1:1)*(12+i%22)+'px'
}))
export function Garland(){
 const {name,on,mark}=useContext(Events)
 if(!on)return null
 return <div aria-hidden="true" className="festival-trim">
 {name==='winter'&&<div className="lights">{Array.from({length:10},(_,i)=>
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
 {name!=='memory'&&<div className="flakes">{flurries.map((style,i)=><span key={i} style={style}>{i%3===0?mark:'•'}</span>)}</div>}
 </div>
}

import {useEffect,useState} from 'react'
import './display.css'

export const formatCoins = value => String(value).replace(/\B(?=(?:\d{3})+(?!\d))/g, '\u00a0')

export function Display(){
 const [light,toggle]=useState(()=>document.documentElement.dataset.mode==='light')
 return <button className="switch-mode" onClick={()=>{
  const mode=light?'dark':'light'
  document.documentElement.dataset.mode=mode
  toggle(!light)
  try{localStorage.setItem('edu-display',mode)}catch{}
 }}>{light?'Tungi rejim':'Yorug‘ rejim'}</button>
}
export function Counter({value}){
 const [n,set]=useState(value)
 useEffect(()=>{
  if(matchMedia('(prefers-reduced-motion: reduce)').matches){set(value);return}
  let id,start=performance.now()
  function tick(t){
   const f=Math.max(0,Math.min(1,(t-start)/550))
   set(Math.round(value*(1-(1-f)**3)))
   if(f<1)id=requestAnimationFrame(tick)
  }
  id=requestAnimationFrame(tick)
  return ()=>cancelAnimationFrame(id)
 },[value])
 return n
}

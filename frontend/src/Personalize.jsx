import {useState} from 'react'
import {FiSettings} from 'react-icons/fi'
import {Display} from './Display'
import {colors} from './Showcase'

import {preferences} from './preferences'
export default function Personalize(){
 const [prefs,set]=useState(preferences)
 function update(change){
  const next={...prefs,...change}
  set(next)
  try{localStorage.setItem('saiko-look',JSON.stringify(next))}catch{}
  window.dispatchEvent(new CustomEvent('saiko-look',{detail:next}))
 }
 return <details className="sk sk-settings">
 <summary><FiSettings/> Sayt sozlamalari</summary>
 <Display/>
 <div className="sk-colors">{colors.map(color=><button key={color} type="button" style={{background:color}} aria-label={color} aria-pressed={prefs.color===color} onClick={()=>update({color})}/>)}</div>
 {Object.entries({snow:'Qor',lights:'Osma chiroqlar'}).map(([k,label])=><label key={k}>{label}
 <select value={prefs[k]??'auto'} onChange={e=>update({[k]:e.target.value})}>
 <option value="auto">Mavsumga mos</option><option value="on">Yoqilgan</option><option value="off">O‘chirilgan</option>
 </select></label>)}
 <button type="button" onClick={()=>update({color:null,snow:'auto',lights:'auto'})}>Mavsum rangini va bezaklarni tiklash</button>
 </details>
}

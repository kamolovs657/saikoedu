import {useEffect,useState} from 'react'
export default function Loading({label='Yuklanmoqda…'}){
 const [slow,set]=useState(false)
 useEffect(()=>{const id=setTimeout(()=>set(true),12000);return()=>clearTimeout(id)},[])
 return <div className="saiko-start" role="status"><div className="splash-core">
 <div className="splash-mark"><span className="sc-loader"><b>S</b></span></div>
 <strong>SAIKO <span>EDU</span></strong><i/><small>{slow?'Ulanish kutilmoqda…':label}</small>
 {slow&&<button onClick={()=>location.reload()}>Qayta yuklash</button>}</div></div>
}

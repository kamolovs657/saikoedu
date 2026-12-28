import {useEffect,useState} from 'react'
import {api} from './api'
export default function MobileNews(){
 const [data,set]=useState(null),[busy,wait]=useState(false),[info,say]=useState('')
 async function load(value){
  wait(true);say('')
  try{set(await api('admin/mobile-news',value));if(value)say('Bildirishnoma sozlamalari saqlandi.')}
  catch(e){say(e.message)}finally{wait(false)}
 }
 useEffect(()=>{load()},[])
 return <details><summary>Android yangiliklari · har 3 kunda</summary>
 {data?<form onSubmit={e=>{e.preventDefault();load(data)}}>
 <label><input type="checkbox" checked={data.enabled} onChange={e=>set({...data,enabled:e.target.checked})}/> Bildirishnomalar yoqilgan</label>
 <label>Telefon ekranidagi xabar<textarea required={data.enabled} maxLength={180} value={data.message} onChange={e=>set({...data,message:e.target.value})}/></label>
 <small>Matn ochiq. Ruxsat bergan telefonlar har 3 kunda oxirgi saqlangan xabarni ko‘rsatadi. Shaxsiy ma’lumot kiritmang.</small>
 <button disabled={busy}>Saqlash</button></form>:<button disabled={busy} onClick={()=>load()}>Yangilash</button>}
 <p role="status">{info}</p></details>
}

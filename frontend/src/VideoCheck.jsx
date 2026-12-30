import {useState,useRef,useEffect} from 'react'
import {api} from './api'

export default function VideoCheck({all,topics,choose}){
 const [results,setResults]=useState({})
 const [running,setRunning]=useState(false)
 const [error,setError]=useState('')
 const [filter,setFilter]=useState('issues')
 const stop=useRef(false)
 useEffect(()=>()=>{stop.current=true},[])
 const byCode=new Map()
 for(const t of topics){
   const code=all[t.id]?.video?.match(/^https:\/\/www\.youtube-nocookie\.com\/embed\/([\w-]{11})$/)?.[1]
   if(!code)continue
   if(!byCode.has(code))byCode.set(code,[])
   byCode.get(code).push(t)
 }
 const missing=topics.filter(t=>all[t.id]&&!t.is_final&&!t.id.endsWith('-FINAL')&&!all[t.id].video)
 const ids=[...byCode.keys()]
 const done=ids.filter(k=>results[k]).length
 const issues=ids.filter(k=>results[k]&&results[k].status!==200)
 const repeats=ids.reduce((n,k)=>n+byCode.get(k).length-1,0)
 async function run(){
   stop.current=false
   setRunning(true);setError('')
   try{
     const queue=ids.filter(k=>!results[k]||results[k].status!==200)
     while(queue.length&&!stop.current){
       const {items}=await api('admin/video-check',{codes:queue.splice(0,12)})
       setResults(prev=>({...prev,...Object.fromEntries(items.map(x=>[x.code,x]))}))
       if(items.length>=4&&items.every(x=>!x.status||x.status===403)){
         setError('YouTube ma’lumot bermadi. Tekshiruv to‘xtatildi.');break
       }
     }
   }catch(e){setError(e.message)}finally{setRunning(false)}
 }
 function download(){
   const data=ids.map(code=>({code,...results[code],topics:byCode.get(code).map(t=>t.id)}))
   const url=URL.createObjectURL(new Blob([JSON.stringify(data)],{type:'application/json'}))
   const a=document.createElement('a');a.href=url;a.download='video-check.json';a.click()
   setTimeout(()=>URL.revokeObjectURL(url),1500)
 }
 return <details className="ax-card">
  <summary>Video tekshiruvi · {ids.length} alohida video · {repeats} takror · {missing.length} videosiz dars</summary>
  <p>YouTube sarlavhasi va kanalini tekshiradi. Ijroni tasdiqlash uchun darsni oching.</p>
  <button type="button" className="ax-btn" disabled={!ids.length} onClick={running?()=>{stop.current=true}:run}>{running?'To‘xtatish':'Havolalarni tekshirish'}</button>
  <p role="status">{done} / {ids.length} tekshirildi · {issues.length} ta javobni ko‘rib chiqing</p>
  {error&&<p role="alert">{error}</p>}
  {!!done&&<button className="ax-btn" onClick={download}>Tekshiruvni saqlash</button>}
  <select aria-label="Video filtri" className="ax-input" value={filter} onChange={e=>setFilter(e.target.value)}>
    <option value="missing">Video kerak ({missing.length})</option>
    <option value="issues">Javob olinmadi yoki cheklangan</option>
    <option value="repeat">Takrorlanganlar</option>
    <option value="all">Barcha havolalar</option>
  </select>
  <div style={{maxHeight:360,overflow:'auto'}}>
   {filter==='missing'?missing.map(t=>
     <button type="button" key={t.id} className="ax-btn" style={{display:'block',textAlign:'left',marginBottom:6}} onClick={()=>choose(t.id)}>{t.id} · {t.title}</button>
   ):ids.filter(k=>filter==='all'||(filter==='repeat'?byCode.get(k).length>1:issues.includes(k))).map(k=>
     <details key={k}><summary>{results[k]?.title||k} · {results[k]?.author||results[k]?.status||'—'} · {byCode.get(k).length} dars</summary>
       {byCode.get(k).map(t=><button type="button" className="ax-btn" key={t.id} onClick={()=>choose(t.id)}>{t.id} · {t.title}</button>)}
     </details>)}
  </div>
 </details>
}

import {useState} from "react"
export default function Video({src,title,start}){
 if(!src)return null
 return <LessonPlayer key={src+":"+start} src={src} start={start} title={title}/>
}
function LessonPlayer({src,title,start}){
 const [failed,fail]=useState(false)
 const yt=src.match(/^https:\/\/www\.youtube-nocookie\.com\/embed\/([\w-]{11})$/)
 const guide=yt && Number.isInteger(start)
 const offset=guide && start>0?start:0
 const time=offset?new Date(offset*1000).toISOString().slice(offset>=3600?11:14,19):''
 return <section className="videoBox">
 <div><b>{guide?'Bo‘lim videosi':'Video dars'}{time&&' · '+time}</b>
  {yt&&<a href={'https://www.youtube.com/watch?v='+yt[1]+(offset?'&t='+offset+'s':'')} target="_blank" rel="noopener noreferrer">YouTube’da ochish ↗</a>}
 </div>
 {yt?<iframe src={src+"?playsinline=1&rel=0"+(offset?"&start="+offset:"")} title={title||"Video dars"} loading="lazy" referrerPolicy="strict-origin-when-cross-origin" allow="fullscreen; picture-in-picture; encrypted-media" allowFullScreen/>:
 failed?<p role="alert">Video ochilmadi. Internetni tekshiring yoki MP4 (H.264) formatini sinang. <button className="back" onClick={()=>fail(false)}>Qayta urinish</button></p>:
 <video controls playsInline preload="metadata" src={src} aria-label={title} onError={()=>fail(true)}/>}
 </section>
}

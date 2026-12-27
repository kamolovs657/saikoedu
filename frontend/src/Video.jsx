import {useState} from "react"
export default function Video({src,title}){
 if(!src)return null
 return <LessonPlayer key={src} src={src} title={title}/>
}
function LessonPlayer({src,title}){
 const [failed,fail]=useState(false)
 const yt=src.match(/^https:\/\/www\.youtube-nocookie\.com\/embed\/([\w-]{11})$/)
 return <section className="videoBox">
 <div><b>Video dars</b></div>
 {yt?<iframe src={src+"?playsinline=1&rel=0"} title={title||"Video dars"} loading="lazy" referrerPolicy="strict-origin-when-cross-origin" allow="fullscreen; picture-in-picture; encrypted-media" allowFullScreen/>:
 failed?<p role="alert">Video ochilmadi. Internetni tekshiring yoki MP4 (H.264) formatini sinang. <button className="back" onClick={()=>fail(false)}>Qayta urinish</button></p>:
 <video controls playsInline preload="metadata" src={src} aria-label={title} onError={()=>fail(true)}/>}
 </section>
}

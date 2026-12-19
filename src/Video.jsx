import {useState} from "react"
export default function Video({src,title}){
 const [failed,fail]=useState(false)
 if(!src)return null
 const yt=src.match(/^https:\/\/www\.youtube-nocookie\.com\/embed\/([\w-]{11})$/)
 return <section className="videoBox">
 <div><b>Video dars</b>{yt&&<a target="_blank" rel="noopener noreferrer" href={"https://youtu.be/"+yt[1]}>YouTube’da ochish ↗</a>}</div>
 {yt?<iframe src={src} title={title} loading="lazy" referrerPolicy="strict-origin-when-cross-origin" allow="fullscreen; picture-in-picture; encrypted-media" allowFullScreen/>:
 failed?<p>Video ochilmadi. <button className="back" onClick={()=>fail(false)}>Qayta urinish</button></p>:
 <video controls playsInline preload="metadata" src={src} aria-label={title} onError={()=>fail(true)}/>}
 </section>
}

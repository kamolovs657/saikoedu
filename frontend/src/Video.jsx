import {useEffect,useRef,useState} from "react"

let apiReady
function youtubeAPI(){
 if(window.YT?.Player)return Promise.resolve(window.YT)
 if(!apiReady)apiReady=new Promise((resolve,reject)=>{
  const previous=window.onYouTubeIframeAPIReady
  window.onYouTubeIframeAPIReady=()=>{
   resolve(window.YT)
   previous?.()
  }
  const script=document.createElement('script')
  script.src='https://www.youtube.com/iframe_api'
  script.onerror=()=>{apiReady=null;script.remove();reject(new Error('YouTube API'))}
  document.head.appendChild(script)
 })
 return apiReady
}

export default function Video({src,title,start}){
 if(!src)return null
 return <LessonPlayer key={src+":"+start} src={src} start={start} title={title}/>
}

function LessonPlayer({src,title,start}){
 const [failed,fail]=useState(false)
 const [attempt,retry]=useState(0)
 const [warning,warn]=useState('')
 const [playing,setPlaying]=useState(false)
 const frame=useRef(null)
 const code=src.match(/^https:\/\/www\.youtube-nocookie\.com\/embed\/([\w-]{11})$/)?.[1]
 const offset=code && Number.isInteger(start) && start>0?start:0
 const time=offset?new Date(offset*1000).toISOString().slice(offset>=3600?11:14,19):''
 const direct='https://www.youtube.com/watch?v='+code+(offset?'&t='+offset+'s':'')
 const host=attempt%2?'https://www.youtube.com':'https://www.youtube-nocookie.com'
 const params=new URLSearchParams({playsinline:'1',rel:'0',enablejsapi:'1',origin:window.location.origin})
 if(offset)params.set('start',String(offset))
 if(attempt)params.set('autoplay','1')
 useEffect(()=>{
  if(!code)return
  let closed=false,timer,player,buffering=false
  setPlaying(false)
  function reset(message=''){
   clearTimeout(timer)
   if(!closed)warn(message)
  }
  function watch(){
   if(closed)return
   reset()
   timer=setTimeout(()=>reset('Video yuklanishi cho‘zildi. Boshqa pleyerda sinab ko‘ring.'),12000)
  }
  watch()
  youtubeAPI().then(YT=>{
   if(closed||!frame.current)return
   player=new YT.Player(frame.current,{events:{
    onReady:()=>{if(!buffering)reset()},
    onStateChange:({data})=>{
     if(closed)return
     buffering=data===3
     setPlaying(data===1)
     if(buffering)watch()
     else if(data>=0)reset()
    },
    onError:()=>reset('YouTube videoni bu oynada ocholmadi.'),
    onAutoplayBlocked:()=>reset('Boshlash uchun video ichidagi ▶ tugmasini bosing.')
   }})
  }).catch(()=>reset())
  return ()=>{
   closed=true
   clearTimeout(timer)
   // React owns the iframe. Dispose the API instance after React detaches it.
   if(player)player.destroy()
  }
 },[code,attempt])
 return <section className="videoBox">
 <div><b>Video dars{time&&' · '+time}</b>
  {code&&<a href={direct} target="_blank" rel="noopener noreferrer">YouTube’da ochish ↗</a>}
 </div>
 {code?<><iframe key={attempt} ref={frame} src={host+'/embed/'+code+'?'+params} title={title||"Video dars"} referrerPolicy="strict-origin-when-cross-origin" allow="autoplay; fullscreen; picture-in-picture; encrypted-media; accelerometer; gyroscope" allowFullScreen/>
  <div style={{marginTop:10,alignItems:'center'}}>
   <small role="status">{warning||(playing?'Video ijro etilmoqda':'Video ochilmasa, boshqa pleyerni sinang.')}</small>
   <button type="button" className="back" onClick={()=>{warn('');retry(i=>i+1)}}>Boshqa pleyerda ochish</button>
  </div></>:
 failed?<p role="alert">Video ochilmadi. Internetni tekshiring yoki MP4 (H.264) formatini sinang. <button className="back" onClick={()=>fail(false)}>Qayta urinish</button></p>:
 <video controls playsInline preload="metadata" src={src} aria-label={title} onError={()=>fail(true)}/>}
 </section>
}

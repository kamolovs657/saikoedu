import {lazy,Suspense} from 'react'
const Ring=lazy(()=>import('./Frame'))
import {useEffect, useRef, useState} from 'react'
import {FiPause, FiPlay} from 'react-icons/fi'
import './atelierArt.css'

const asset = id => '/atelier/' + id
const rings = ['#76cbff','#ffb637','#49ffad','#ff95c9','#ff571d','#d694ff','#ffeba7','#c866ff',
  '#38f1ff','#ffb661','#4cdfff','#a9ee54','#955bff','#ffcc57','#ff7f37','#ff71de',
  '#35efde','#ca90ff','#ffbd44','#8dbaff','#49d7ff','#ff92b7','#a8ec6f','#e4eeff',
  '#26baff','#ff3529','#ff83b3','#ffc830','#4afbc7','#ba5aff','#eee098','#ff814c',
  '#99f4ff','#ff699c','#41c06f','#ff24cb','#ff6e18','#7bc8ff','#dadaff','#ff701a',
  '#1af5b2','#f4cb75','#54cbff','#f8c653','#b787ff','#3efdff','#ff76af','#b1afda']
const moving = new Set([1,2,3,4,5,6,7,8,9,11,13,16,17,18,19,20,25,26,27,29,30,34,36,37,38,40,41,42,45,46])
const portraits = {
  a1:['#83efff','snow',39,47,69,47], a3:['#ffcd47','sun',43,52,67,52],
  a4:['#60ffbe','fire',66,46], a5:['#29e6ff','scan',41,42,68,42],
  a6:['#ffba3c','stars',42,37,64,37], a7:['#ff5728','fire',38,47,64,47],
  a9:['#73e5ff','stars',37,38,63,38], a10:['#ffc343','fire',39,38,61,38],
  a11:['#58eaff','bubbles',53,42], a12:['#ff94cb','stars',51,72],
  a13:['#cb65ff','scan',43,54,64,54], a15:['#73dbff','snow',37,38,65,38],
  a17:['#5beaff','snow',45,37,69,36], a18:['#ff3420','fire',45,36,66,36],
  a19:['#ff61ff','stars',42,39,65,37], a21:['#fbb544','scan',43,40,65,38],
  a22:['#c164ff','storm',42,38,65,37], a23:['#ffce67','stars',41,35,64,33],
  a25:['#59efff','snow',44,29,66,28], a26:['#ff84ad','petals',42,36,65,31],
  a28:['#fe52d8','scan',42,29,65,26], a29:['#ff6717','fire',46,36,67,32],
  a30:['#78c5ff','snow',35,36,59,35], a32:['#ff520a','fire',42,41,64,40],
}
const flecks = Array.from({length:9},(_,i)=>(
  <i key={i} style={{left:(i*37+6)%94+'%',animationDelay:-(i*.86)+'s',animationDuration:(2.2+i%4*.5)+'s'}}/>
))
function GemRing({n}){
  const count=[12,8,24,3,4,12,8,6][n-17]
  return <svg className="at-crystal" viewBox="-60 -60 120 120" fill="none" stroke="currentColor">
    <circle r="47" strokeWidth="7" stroke="#0a1633"/>
    <circle r="44.5" strokeWidth="2"/>
    <circle r="50" strokeWidth="1.4" strokeDasharray={n%2?'15 4':'42 10'}/>
    <g className={moving.has(n)?'at-spin':''}>
      {Array.from({length:count},(_,i)=><g key={i} transform={'rotate('+360/count*i+')'}>
        {n===17?<path d="M-4 -49L0 -58L4 -49L0 -45Z" fill="currentColor"/>:
         n===18?<path d="M-14 -52L-7 -46H7L14 -52L6 -50L0 -57L-6 -50Z" fill="#56358e" strokeWidth="1.7"/>:
         n===19?<path d="M-2 -48L0 -57L2 -48Z" fill="currentColor"/>:
         n===20?<><circle cy="-49" r={i+3} fill="#f2f5ff"/><path d="M-25 -42Q-14 -49 0 -49" strokeWidth="3"/></>:
         n===21?<path d="M-16 -45L-12 -51H12L16 -45" strokeWidth="3"/>:
         n===22?<path d="M0 -45Q-15 -55 0 -54Q15 -55 0 -45" fill="currentColor"/>:
         n===23?<path d="M-9 -49Q0 -58 9 -50Q0 -43 -9 -49" fill="currentColor"/>:
         <path d="M-6 -49L0 -56L6 -49L0 -43Z" fill="white"/>}
      </g>)}
    </g>
  </svg>
}
function OrbitRing({n}){
  const count=[6,12,8,16,4,32,10,6][n-41]
  const motifs=[
    <path d="M-18 -46Q-10 -58 0 -51Q7 -46 17 -47L10 -43L-8 -47Z" fill="currentColor"/>,
    <><path d="M0 -53V-46M-5 -50L0 -56L5 -50" strokeWidth="2"/><circle cy="-51" r="2" fill="white"/></>,
    <path d="M-18 -44L-8 -55H8L18 -44L0 -48Z M-8 -55L0 -48L8 -55" fill="#174baa" strokeWidth="2"/>,
    <path d="M-8 -47Q-9 -58 10 -51Q4 -46 -8 -47M-8 -48L5 -51" fill="#ad6724"/>,
    <><path d="M-45 -14Q-36 -48 0 -51" strokeWidth="4"/><circle cy="-51" r="5" fill="white" strokeWidth="2"/></>,
    <path d="M-2 -45V-55L2 -52V-45Z" fill="currentColor"/>,
    <path d="M0 -44C-18 -52 -3 -61 0 -50C5 -65 18 -48 0 -44Z" fill="#773957" strokeWidth="2"/>,
    <path d="M-22 -44L-10 -51L0 -58L10 -51L22 -44L7 -44L0 -48L-7 -44Z" fill="#2d235a" strokeWidth="2"/>
  ]
  return <svg className="at-crystal" viewBox="-60 -60 120 120" stroke="currentColor" fill="none">
    <circle r="46" stroke="#0d1232" strokeWidth="8"/>
    <circle r="43.5" strokeWidth="1.8"/><circle r="49" strokeDasharray={n%2?'6 4':'21 4'}/>
    <g className={moving.has(n)?'at-spin':''}>
      {Array.from({length:count},(_,i)=><g key={i} transform={'rotate('+360*i/count+')'}>{motifs[n-41]}</g>)}
    </g>
  </svg>
}
export function Frame({id}){
  if(/^r\d+-\d$/.test(id))return <Suspense fallback={null}><Ring id={id}/></Suspense>
  const n=Number(id?.slice(1))
  if(!rings[n-1])return null
  const live=moving.has(n), painted=n<=16||(n>=25&&n<=40)
  return <i className={'at-rim '+(painted?'':'at-fine')} data-live={live} data-ring-art={id} aria-hidden="true"
    style={{'--spark':rings[n-1],'--rim':painted?'url('+asset(id)+'.webp)':undefined}}>
    {painted?<><i className="at-paint"/>{live&&<i className="at-glint"/>}</>:n>=41?<OrbitRing n={n}/>:<GemRing n={n}/>}
    {live&&<><i className="at-star"/><i className="at-star at-star2"/><i className="at-trail"/></>}
  </i>
}
export function Portrait({look={},src,name,children}){
  const id=look.avatar, fx=portraits[id]
  const [color,kind,x,y,x2,y2]=fx||[]
  return <>
    <i aria-hidden="true" className="at-face" data-art-id={id} data-fx={kind} style={{'--spark':color}}>
      {id||src?<img src={id?asset(id)+'.webp':src} alt="" draggable="false"/>:(name||'S').slice(0,1).toUpperCase()}
      {fx&&<>
        <i className="at-eye" style={{left:x+'%',top:y+'%'}}/>
        {x2&&<i className="at-eye" style={{left:x2+'%',top:y2+'%'}}/>}
        {kind==='storm'&&<svg className="at-bolt" viewBox="0 0 100 100" fill="none" stroke="#fff"><path d="M74 0L62 25L66 23L60 40L67 51L64 50L71 62L68 75L71 80L69 89M67 51L78 54L84 66"/></svg>}
        <i className="at-flecks">{flecks}</i><i className="at-aura"/>
      </>}
    </i>
    {look.frame?<Frame id={look.frame}/>:children}
  </>
}
export function Banner({id,still=false,thumbnail=false}){
  const video=/^b(?:[1-9]|1[0-2]|2[12])$/.test(id)
  const ref=useRef(null)
  const [paused,pause]=useState(()=>!!navigator.connection?.saveData||matchMedia('(prefers-reduced-motion: reduce)').matches)
  const [visible,show]=useState(false)
  const [failed,fail]=useState(false)
  useEffect(()=>{fail(false)},[id])
  useEffect(()=>{
    if(thumbnail||still)return
    const preference=matchMedia('(prefers-reduced-motion: reduce)')
    const update=()=>pause(preference.matches||!!navigator.connection?.saveData)
    preference.addEventListener?.('change',update)
    return ()=>preference.removeEventListener?.('change',update)
  },[thumbnail,still])
  useEffect(()=>{
    if(!video||thumbnail||still)return
    const el=ref.current
    let intersects=true
    const update=()=>show(!document.hidden&&intersects)
    const observer=window.IntersectionObserver&&new IntersectionObserver(([entry])=>{intersects=entry.isIntersecting;update()})
    if(observer)observer.observe(el)
    else update()
    document.addEventListener('visibilitychange',update)
    return ()=>{observer?.disconnect();document.removeEventListener('visibilitychange',update)}
  },[video,thumbnail,still])
  const poster=asset(id)+'.webp'
  return <div ref={ref} className="at-landscape" data-banner={id} style={{backgroundImage:'url('+poster+')'}}>
    {video&&!thumbnail&&!still&&!failed&&<>
      {visible&&!paused&&<>
      <video aria-hidden="true" key={id} poster={poster}
        autoPlay loop muted playsInline disablePictureInPicture onError={e=>{if(e.target===e.currentTarget)fail(true)}}>
        <source src={asset(id)+'.mp4'} type="video/mp4; codecs=avc1.64001E"/>
        <source src={asset(id)+'.webm'} type="video/webm" onError={()=>fail(true)}/>
      </video>
      {/^b[1-4]$/.test(id)&&<div className="at-weather" aria-hidden="true">
        {Array.from({length:12},(_,i)=><i key={i}
          style={{left:(i*37+9)%99+'%',animationDelay:-(i*.91)+'s',animationDuration:(id==='b2' ? .82+i%3*.13:4.6+i%4*.9)+'s'}}/>)}
      </div>}
      </>}
      <button type="button" className="at-play" aria-label={paused?'Videoni ijro etish':'Videoni to‘xtatish'} onClick={()=>pause(!paused)}>
        {paused?<FiPlay/>:<FiPause/>}
      </button>
    </>}
  </div>
}

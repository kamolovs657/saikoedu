import {useEffect,useRef,useState} from 'react'
import {FiArrowRight,FiPause,FiPlay,FiVolume2,FiVolumeX,FiRotateCcw} from 'react-icons/fi'
import frames from './journeyFrames'
import './pixelJourney.css'

const shots=[
 ['Ilk qadam',3200,'Yashil nurda noutbuk ochayotgan yosh dasturchi'],
 ['Bir fikr.',2000,'Dasturchining ko‘zlarida kod aksi'],
 ['Birinchi loyiha.',2700,'Klaviaturada kod yozayotgan qo‘llar'],
 ['Birinchi g‘alaba.',4000,'Sahnada oltin kubok ko‘targan dasturchi']
]
const code=['const app = createApp()', 'app.mount("#root")','npm run build','✓ tests passed','✓ deployed']
function effect(ctx,typing){
 if(!ctx)return
 const now=ctx.currentTime
 const gain=ctx.createGain()
 gain.connect(ctx.destination)
 if(typing){
  const buffer=ctx.createBuffer(1,Math.floor(ctx.sampleRate*.038),ctx.sampleRate)
  const data=buffer.getChannelData(0)
  for(let i=0;i<data.length;i++)data[i]=(Math.random()-.5)*Math.exp(-6*i/data.length)
  const key=ctx.createBufferSource()
  key.buffer=buffer
  key.playbackRate.value=.45+Math.random()*.5
  key.connect(gain)
  gain.gain.value=.24
  key.start()
 }else{
  const bass=ctx.createOscillator()
  bass.frequency.setValueAtTime(148,now)
  bass.frequency.exponentialRampToValueAtTime(36,now+.42)
  gain.gain.setValueAtTime(.16,now)
  gain.gain.exponentialRampToValueAtTime(.001,now+.62)
  bass.connect(gain)
  bass.start()
  bass.stop(now+.65)
 }
}

export default function Journey({leave}){
 const [step,setStep]=useState(0)
 const [paused,pause]=useState(()=>matchMedia('(prefers-reduced-motion: reduce)').matches)
 const [sound,muteToggle]=useState(false)
 const audio=useRef(null)
 const [title,duration,description]=shots[step]
 const last=step===3
 useEffect(()=>{
  const hide=()=>{if(document.hidden)pause(true)}
  document.addEventListener('visibilitychange',hide)
  return ()=>{document.removeEventListener('visibilitychange',hide);audio.current?.close()}
 },[])
 useEffect(()=>{
  if(!sound||paused)return
  effect(audio.current,false)
  if(step!==2)return
  const keys=setInterval(()=>effect(audio.current,true),117)
  return ()=>clearInterval(keys)
 },[step,sound,paused])
 function toggle(){
  const Audio=window.AudioContext||window.webkitAudioContext
  if(!Audio)return
  audio.current??=new Audio()
  audio.current.resume().catch(()=>muteToggle(false))
  muteToggle(!sound)
 }
 function next(){if(last)leave();else setStep(step+1)}
 return <div className="sj" data-stop={paused} data-shot={step}>
  <style>{styles}</style>
  <div className="sj-frame" key={step} style={{'--length':duration+'ms'}}>
   <div className="sj-picture" role="img" aria-label={description}>
    <div className="sj-photo" style={{backgroundImage:'url('+frames+')'}}/>
    {step===0&&<div className="sj-laptop"><div>&lt;/&gt;</div></div>}
   </div>
   {step===2&&<div className="sj-code" aria-hidden="true">{code.map((line,i)=><div key={i} style={{animationDelay:i*.43+'s'}}>{line}</div>)}</div>}
   {last&&<div aria-hidden="true">{Array.from({length:32},(_,i)=><i className="sj-gold" key={i} style={{left:i*31%100+'%',animationDelay:-(i%11)*.29+'s',animationDuration:2+i%5*.55+'s'}}/>)}</div>}
   <div className="sj-caption"><small>0{step+1}　/　04　 •　 {last?'YOSH DASTURCHI':'SAIKO EDU'}</small><h2 id="sx-title">{title}</h2></div>
   <div className="sj-track"><div onAnimationEnd={next}/></div>
  </div>
  <div className="sj-buttons">
   <button aria-label={sound?'Ovozni o‘chirish':'Ovozni yoqish'} aria-pressed={sound} onClick={toggle}>{sound?<FiVolume2/>:<FiVolumeX/>}</button>
   <button aria-label={paused?'Davom etish':'Pauza'} onClick={()=>pause(!paused)}>{paused?<FiPlay/>:<FiPause/>}</button>
   {last&&<button aria-label="Boshidan ko‘rish" onClick={()=>{setStep(0);pause(false)}}><FiRotateCcw/></button>}
   <button className="sj-next" onClick={next}>{last?'Boshlash':'Keyingi'} <FiArrowRight/></button>
  </div>
 </div>
}

const styles=`
.sj{position:absolute;inset:0;min-height:300px;background:#010807;overflow:hidden;text-align:left;--mint:#76ffca;--base:max(5%,env(safe-area-inset-bottom));font-family:system-ui,sans-serif}
.sx-cinema:has(.sj) .sx-top{color:white;--ice:#76ffca;text-shadow:0 2px 6px black}
.sx-cinema:has(.sj) button{background:#061413ad;border:1px solid #d0fff845;color:white;border-radius:40px;backdrop-filter:blur(14px);transition:scale .28s cubic-bezier(.2,2,.4,1),box-shadow .32s}
.sx-cinema:has(.sj) button:hover{box-shadow:0 0 25px #3fffb54d}
.sx-cinema:has(.sj) button:active{scale:.86;box-shadow:0 0 0 12px #74ffcb33;transition-duration:.07s}
.sj-frame,.sj-picture,.sj-frame:after{position:absolute;inset:0;overflow:hidden}
.sj-picture{width:max(100vw,177.78dvh);height:max(56.25vw,100dvh);left:50%;top:50%;translate:-50% -50%;animation:sjPush var(--length) linear both}
.sj-photo{position:absolute;inset:-.45%;background-size:200% 200%;background-position:0 0}
.sj[data-shot="0"] .sj-photo{animation:sjLight 2.3s both}
.sj-laptop{position:absolute;bottom:2%;left:28%;width:44%;height:1.8%;background:linear-gradient(#639088,#071414);border-radius:0 0 20px 20px;perspective:80vh}
.sj-laptop div{position:absolute;bottom:95%;width:96%;left:2%;aspect-ratio:1.78;display:grid;place-items:center;background:linear-gradient(140deg,#172426,#050d0e 65%,#10251e);border:1px solid #509184;border-radius:2vw 2vw 0 0;box-shadow:0 -12px 65px #18ff9952;color:#b3ffe8;font:bold 4vmin monospace;text-shadow:0 0 16px #00ffa8;transform-origin:bottom;animation:sjOpen 1.9s cubic-bezier(.42,0,.14,1) both}
.sj[data-shot="1"] .sj-photo{background-position:100% 0}
.sj[data-shot="2"] .sj-photo{background-position:0 100%}
.sj[data-shot="3"] .sj-photo{background-position:100% 100%}
.sj[data-shot="3"] .sj-picture{animation-direction:reverse;top:5%;translate:-50% 0;transform-origin:50% 0}
.sj-frame:after{content:"";background:linear-gradient(#000a,transparent 22%,transparent 48%,#010807ed 96%),radial-gradient(ellipse,transparent 36%,#0006)}
.sj-caption,.sj-buttons,.sj-track{position:absolute;left:6%;right:6%;z-index:1}
.sj-caption{bottom:calc(var(--base) + 84px);animation:sjRise .65s both}
.sj[data-shot="0"] .sj-caption{animation-delay:1.25s}
.sj-caption small{color:var(--mint);font:600 11px monospace;letter-spacing:.17em}
.sj-caption h2{color:white;font:800 clamp(32px,5vw,82px)/1.08 system-ui;letter-spacing:-.055em;margin:10px 0 0;text-shadow:0 3px 24px #0009}
.sj-buttons{bottom:calc(var(--base) + 16px);display:flex;gap:7px}
.sj-buttons button{min-width:44px;padding:0;font-size:18px}
.sx-cinema .sj .sj-next{margin-left:auto;background:var(--mint);color:#031812;padding:0 21px;font:bold 15px system-ui}
.sj-next svg{transition:translate .3s}
.sj-next:hover svg{translate:4px}
.sj-track{bottom:var(--base);height:3px;background:#ffffff38;overflow:hidden}
.sj-track div{height:100%;background:var(--mint);animation:sjProgress var(--length) linear forwards;transform-origin:left}
.sj-code{position:absolute;left:8%;top:28%;color:#a2ffda;font:500 clamp(15px,2vw,30px)/1.65 monospace;text-shadow:0 0 14px #28ffb5}
.sj-code div{white-space:nowrap;overflow:hidden;animation:sjType .42s steps(20) both}
.sj-gold{position:absolute;top:-5%;width:6px;height:14px;background:linear-gradient(45deg,#a47422,#fff2a4);animation:sjFall linear infinite}
.sj[data-stop=true] .sj-frame *{animation-play-state:paused!important}
.sj[data-stop=true] .sj-caption{animation:none}
.sj[data-stop=true] .sj-photo{animation:none}
@keyframes sjProgress{from{transform:scaleX(0)}to{transform:scaleX(1)}}
@keyframes sjOpen{from{transform:rotateX(-88deg)}to{transform:rotateX(10deg)}}
@keyframes sjLight{0%{opacity:.03}30%{opacity:.2}65%{opacity:1;filter:brightness(1.65)}100%{filter:brightness(1.22)}}
@keyframes sjPush{from{transform:scale(1)}to{transform:scale(1.105)}}
@keyframes sjRise{from{opacity:0;transform:translateY(22px);filter:blur(6px)}}
@keyframes sjType{from{width:0}to{width:24ch}}
@keyframes sjFall{to{transform:translate(7vw,115vh) rotate(550deg) rotateY(800deg)}}
@media(max-aspect-ratio:1/1){
.sj-picture{height:72dvh;width:128dvh;top:42%;mask-image:linear-gradient(transparent,#000 14%,#000 78%,transparent)}
.sj[data-shot="1"] .sj-picture{left:calc(50% + 31dvh)}
.sj[data-shot="3"] .sj-picture{height:min(68dvh,123vw);width:min(121dvh,218vw);top:40%;left:68%;translate:-50% -50%}
.sj-caption h2{font-size:clamp(28px,8vw,55px)}
}
@media(max-height:480px){.sj-caption{bottom:26%}.sj-caption h2{font-size:27px;margin:0}.sj-caption small{display:none}}
@media(prefers-reduced-motion:reduce){.sj-frame *:not(.sj-track div){animation:none!important}.sj-gold{display:none}}
`

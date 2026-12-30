import {useEffect,useRef,useState} from 'react'
import {FiPlay,FiArrowRight,FiVolume2,FiVolumeX,FiRotateCcw} from 'react-icons/fi'
import './pixelJourney.css'
import clips from './journeyMotion'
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
const actions=['Noutbukni ochish','Kod yozish','Kubokni ko‘tarish','Boshlash']
const titles=['Ilk qadam','Birinchi loyiha','G‘alaba lahzasi','Yosh dasturchi']
const descriptions=['Dasturchi noutbukni ochadi','Dasturchi kod yozib, Enter tugmasini bosadi','Dasturchi oltin kubokni ko‘taradi']
export default function Journey({leave}){
 const [step,set]=useState(0),[busy,move]=useState(false),[sound,toggle]=useState(false)
 const [failed,fail]=useState(false)
 const audio=useRef(null),videos=useRef([]),active=useRef(null)
 const scene=busy?step:Math.max(0,step-1)
 useEffect(()=>()=>{audio.current?.close()},[])
 useEffect(()=>{
  if(!busy||!sound||step!==1)return
  const timer=setInterval(()=>effect(audio.current,true),95)
  return ()=>clearInterval(timer)
 },[busy,sound,step])
 function play(){
  if(active.current!==null)return
  if(step===3)return leave()
  const video=videos.current[step]
  active.current=step
  move(true)
  if(sound)effect(audio.current,false)
  video.currentTime=0
  video.play().catch(()=>{if(active.current===step){fail(true);move(false);active.current=null}})
 }
 function end(i){
  if(active.current!==i)return
  active.current=null
  move(false)
  set(i+1)
 }
 function reset(){
  for(const video of videos.current)video.currentTime=0
  set(0)
 }
 function volume(){
  const Audio=window.AudioContext||window.webkitAudioContext
  if(!Audio)return
  audio.current??=new Audio()
  audio.current.resume().catch(()=>toggle(false))
  if(!sound)effect(audio.current,true)
  toggle(!sound)
 }
 return <div className="sj" data-scene={scene}>
  <style>{styles}</style>
  <div className="sj-screen">
   {clips.map((src,i)=><video ref={v=>{videos.current[i]=v}} key={i} muted playsInline preload="auto" src={src}
     aria-label={descriptions[i]} aria-hidden={i!==scene} style={{opacity:i===scene?1:0}}
     onEnded={()=>end(i)} onError={()=>fail(true)}/>)}
   {scene===2&&<div aria-hidden="true">{Array.from({length:24},(_,i)=><i key={i} style={{left:i*31%100+'%',animationDelay:-(i%11)*.29+'s',animationDuration:2+i%5*.55+'s'}}/>)}</div>}
  </div>
  <div className="sj-panel">
   <small>{step===3?'YOSH DASTURCHI':'SAIKO EDU　 /　 0'+(step+1)+'　—　03'}</small>
   <h2 key={step} id="sx-title" aria-live="polite">{titles[step]}</h2>
   <div className="sj-output">{scene===1&&<code>{busy?'npm run build …':'✓ Loyiha tayyor'}</code>}{failed&&'Video ochilmadi.'}</div>
   <div className="sj-row">
    <button className="sj-action" onClick={failed?leave:play} aria-disabled={busy&&!failed}>
     {failed?'Saytga kirish':actions[step]}{step===0?<FiPlay/>:<FiArrowRight/>}
    </button>
    <button aria-label={sound?'Ovozni o‘chirish':'Ovozni yoqish'} aria-pressed={sound} onClick={volume}>{sound?<FiVolume2/>:<FiVolumeX/>}</button>
    {step>0&&!busy&&<button aria-label="Boshidan ko‘rish" onClick={reset}><FiRotateCcw/></button>}
   </div>
   <div className="sj-line">{clips.map((_,i)=><span key={i} className={i<step?'done':busy&&i===step?'playing':''}/>)}</div>
  </div>
 </div>
}
const styles=`
.sj{position:relative;min-height:100%;display:flex;align-items:center;justify-content:center;flex-direction:row-reverse;gap:3vw;box-sizing:border-box;padding:80px 5vw 40px;background:radial-gradient(ellipse at 70% 42%,#094238,transparent 60%),#020908;--mint:#78ffd0;font-family:system-ui,sans-serif;text-align:left;overflow:hidden}
.sj[data-scene="2"]{--mint:#ffdc86}
.sx-cinema:has(.sj) .sx-top{--ice:#78ffd0;color:white}
.sj-screen{position:relative;flex:none;width:min(52vw,80vh,730px);aspect-ratio:380/336;overflow:hidden;border-radius:24px;box-shadow:0 20px 80px #0008,0 0 0 1px #89ffd529;background:#031410}
.sj-screen video{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;transition:opacity .14s}
.sj-panel{width:min(35vw,520px)}
.sj-panel small{color:var(--mint);font:600 11px monospace;letter-spacing:.2em}
.sj-panel h2{margin:14px 0 0;color:white;font:800 clamp(38px,5vw,78px)/1.06 system-ui;letter-spacing:-.055em;animation:sjRise .38s both;min-height:2.15em}
.sj-output{height:42px;color:var(--mint);font:14px monospace}
.sj-output code{display:block;overflow:hidden;white-space:nowrap;animation:sjType .7s steps(16) both}
.sj-row{display:flex;gap:8px;flex-wrap:wrap}
.sx-cinema:has(.sj) button{border-radius:50px;transition:scale .28s cubic-bezier(.2,2,.4,1),box-shadow .25s}
.sx-cinema .sj-row button{padding:0;min-width:46px;min-height:46px;font-size:18px;color:white}
.sx-cinema .sj-row .sj-action{background:var(--mint);color:#031712;padding:0 18px;font:700 15px system-ui;flex:1}
.sx-cinema .sj-row .sj-action[aria-disabled=true]{box-shadow:0 0 30px #50ffbd55;cursor:wait}
.sx-cinema:has(.sj) button:active{scale:.88;box-shadow:0 0 0 10px #74ffcb33;transition-duration:.08s}
.sj-line{display:flex;gap:6px;margin-top:24px}
.sj-line span{height:3px;flex:1;background:#ffffff26;overflow:hidden}
.sj-line span:after{content:"";display:block;height:100%;background:var(--mint);transform:scaleX(0);transform-origin:left}
.sj-line .playing:after{animation:sjFill 1.42s linear forwards}
.sj-line .done:after{transform:scaleX(1)}
.sj-screen i{position:absolute;top:-6%;width:5px;height:11px;background:linear-gradient(45deg,#a47422,#fff2a4);animation:sjFall linear infinite}
@keyframes sjFill{to{transform:scaleX(1)}}
@keyframes sjRise{from{opacity:0;transform:translateY(14px)}}
@keyframes sjFall{to{transform:translate(4vw,95vh) rotate(550deg) rotateY(800deg)}}
@keyframes sjType{from{width:0}to{width:18ch}}
@media(max-aspect-ratio:1/1),(max-width:800px) and (min-height:550px){
.sj{flex-direction:column;gap:26px;padding:80px 4vw 30px}
.sj-screen,.sj-panel{width:min(91vw,58dvh,560px)}
.sj-panel h2{font-size:clamp(28px,8vw,46px);min-height:0;margin-top:8px}
.sj-output{height:32px;padding-top:4px}
.sj-line{margin-top:16px}
.sx-cinema .sj-row .sj-action{font-size:14px;padding:0 10px}
}
@media(max-height:500px){.sj-panel{width:44vw}.sj-screen{width:min(42vw,74vh)}.sj-panel h2{font-size:28px}.sj-output{height:26px}.sj-line{margin-top:10px}}
@media(prefers-reduced-motion:reduce){.sj-screen i{display:none}.sj *{animation:none!important;transition:none!important}}
`

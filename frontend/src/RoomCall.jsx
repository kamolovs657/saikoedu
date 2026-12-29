import MemberPortrait from './MemberPortrait'
import {useEffect,useRef,useState} from 'react'
import {FiPhone,FiPhoneOff,FiMic,FiMicOff,FiVideo,FiVideoOff} from 'react-icons/fi'
import {api} from './api'

function Tile({stream,label,muted=false}){
 const el=useRef()
 useEffect(()=>{el.current.srcObject=stream;el.current.play().catch(()=>{})},[stream])
 return <div><video playsInline autoPlay controls muted={muted} ref={el}/><small>{label}</small></div>
}

function gather(pc){
 if(pc.iceGatheringState==='complete')return Promise.resolve()
 return new Promise(resolve=>{
  function finish(){clearTimeout(timer);pc.removeEventListener('icegatheringstatechange',check);resolve()}
  function check(){if(pc.iceGatheringState==='complete')finish()}
  const timer=setTimeout(finish,6500)
  pc.addEventListener('icegatheringstatechange',check)
 })
}
const stop=stream=>stream?.getTracks().forEach(t=>t.stop())

export default function RoomCall({path,calls}){
 const live=useRef(),[joined,change]=useState(false),[busy,wait]=useState(false),[error,say]=useState('')
 const [videos,show]=useState({}),[camera,preview]=useState(null),[mute,toggle]=useState(false)
 const post=body=>api(path+'/call',body)
 function leave(){
  const x=live.current
  live.current=null
  if(!x)return
  clearTimeout(x.timer)
  for(const pc of x.pcs.values())pc.close()
  stop(x.audio);stop(x.video)
  if(x.peer)post({action:'leave',peer:x.peer}).catch(()=>{})
  change(false);wait(false);show({});preview(null);toggle(false)
 }
 useEffect(()=>{window.addEventListener('pagehide',leave);return ()=>{window.removeEventListener('pagehide',leave);leave()}},[])
 async function join(){
  if(live.current)return
  wait(true);say('')
  const x=live.current={pcs:new Map(),after:0}
  const valid=()=>live.current===x
  try{
   x.audio=await navigator.mediaDevices.getUserMedia({audio:true,video:false})
   if(!valid()){stop(x.audio);return}
   const entry=await post({action:'join'})
   x.peer=entry.peer
   if(!valid()){stop(x.audio);await post({action:'leave',peer:x.peer});return}
   change(true);wait(false)
   async function connect(id,offer){
    if(!valid()||x.pcs.has(id))return
    const pc=new RTCPeerConnection({iceServers:entry.ice})
    x.pcs.set(id,pc)
    const stream=new MediaStream()
    pc.ontrack=e=>{
     if(!valid())return
     stream.addTrack(e.track)
     show(v=>({...v,[id]:stream}))
    }
    pc.onconnectionstatechange=()=>{
     if(valid()&&pc.connectionState==='failed')say('Aloqa o‘rnatilmadi. Tarmoqni tekshirib qayta kiring.')
    }
    try{
     if(offer)await pc.setRemoteDescription(offer)
     for(const kind of ['audio','video']){
      const tr=pc.getTransceivers().find(t=>t.receiver.track.kind===kind)||pc.addTransceiver(kind)
      tr.direction='sendrecv'
      const track=(kind==='audio'?x.audio:x.video)?.getTracks()[0]
      if(track)await tr.sender.replaceTrack(track)
     }
     await pc.setLocalDescription(offer?await pc.createAnswer():await pc.createOffer())
     await gather(pc)
     if(valid()&&x.pcs.get(id)===pc)await post({action:'signal',peer:x.peer,target:id,description:pc.localDescription.toJSON()})
    }catch{if(valid())say('Qo‘ng‘iroqqa ulanishda xato. Qayta kiring.')}
   }
   async function poll(){
    if(!valid())return
    try{
     const d=await post({action:'poll',peer:x.peer,after:x.after})
     if(!valid())return
     for(const [id,pc] of x.pcs)if(!d.peers.includes(id)){
      x.pcs.delete(id);pc.close();show(v=>{const next={...v};delete next[id];return next})
     }
     for(const id of d.peers)if(x.peer<id&&!x.pcs.has(id))connect(id)
     for(const signal of d.signals){
      const desc=JSON.parse(signal.payload)
      x.after=signal.id
      if(desc.type==='offer'&&signal.source<x.peer)connect(signal.source,desc)
      if(desc.type==='answer'&&x.pcs.get(signal.source)?.signalingState==='have-local-offer')
       await x.pcs.get(signal.source).setRemoteDescription(desc)
     }
     if(valid())x.timer=setTimeout(poll,2300)
    }catch(e){if(valid()){leave();say(e.message)}}
   }
   poll()
  }catch(e){if(valid()){leave();say(e.name==='NotAllowedError'?'Mikrofon ruxsati kerak.':e.message)}}
 }
 async function switchCamera(){
  const x=live.current
  if(!x||busy)return
  wait(true)
  try{
   const stream=x.video?null:await navigator.mediaDevices.getUserMedia({video:{width:480,height:360},audio:false})
   if(x!==live.current){stop(stream);return}
   stop(x.video);x.video=stream;preview(stream)
   for(const pc of x.pcs.values()){
    const tr=pc.getTransceivers().find(t=>t.receiver.track.kind==='video')
    if(tr)await tr.sender.replaceTrack(stream?.getVideoTracks()[0]||null)
   }
  }catch{say('Kamera ulanmayapti. Ruxsatlarni tekshiring.')}finally{wait(false)}
 }
 return <details className="sr-call" open={joined||calls.length>0}>
 <summary><FiPhone/> Ovozli chat · {calls.length}/6 {joined?' · Mikrofon '+(mute?'o‘chiq':'yoqilgan'):''}</summary>
 <small>{calls.map(c=><span className="mp-line" key={c.peer}><MemberPortrait person={c} size={36}/>{c.name}</span>)}</small>
 {!joined?<><small>Ulanishda mikrofon yoqiladi. Kamera ixtiyoriy. Bevosita aloqa IP manzilingizni suhbatdoshlarga ko‘rsatishi mumkin.</small>
 <button onClick={join} disabled={busy}>{busy?'Ulanmoqda…':'Ovozli chatga kirish'}</button></>:
 <><button onClick={()=>{live.current.audio.getAudioTracks()[0].enabled=mute;toggle(!mute)}}>{mute?<FiMicOff/>:<FiMic/>} Mikrofon</button>
 <button disabled={busy} onClick={switchCamera}>{camera?<FiVideoOff/>:<FiVideo/>} Kamera</button>
 <button onClick={leave}><FiPhoneOff/> Tugatish</button>
 <div className="sr-streams">{camera&&<Tile stream={camera} muted label="Siz"/>}
 {Object.entries(videos).map(([id,stream])=><Tile key={id} stream={stream} label={calls.find(c=>c.peer===id)?.name||'Ishtirokchi'}/>)}</div></>}
 {error&&<p role="alert">{error}</p>}</details>
}

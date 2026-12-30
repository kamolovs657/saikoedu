import PixelJourney from './PixelJourney'
import {createPortal} from 'react-dom'
import {useState,useRef,useEffect} from 'react'
import {FiX} from 'react-icons/fi'
import {reels,rememberIntro} from './courseReels'

export function Cinema({course,close}){
 const modal=useRef(null),player=useRef(null),[failed,setFailed]=useState(false)
 const color=course?reels[course.id][1]:'#66e5ff'

 useEffect(()=>{
  const d=modal.current,old=document.body.style.overflow
  document.body.style.overflow='hidden'
  if(d.showModal)d.showModal()
  else d.setAttribute('open','')
  document.documentElement.classList.remove('sx-boot')
  function hidden(){if(document.hidden)player.current?.pause()}
  document.addEventListener('visibilitychange',hidden)
  return ()=>{document.removeEventListener('visibilitychange',hidden);document.body.style.overflow=old;d.close?.()}
 },[course])
 function leave(){
  if(!course)rememberIntro()
  close()
 }
 return createPortal(<dialog className="sx-cinema" ref={modal} aria-labelledby="sx-title" onCancel={e=>{e.preventDefault();leave()}} style={{'--ice':color}}>
  <div className="sx-sky"/>
  <div className="sx-top"><span>SAIKO <b>EDU</b></span><button onClick={leave}>{course?'Yopish':'O‘tkazib yuborish'} <FiX/></button></div>
  {!course?<PixelJourney leave={leave}/>:<section className="course-screen">
   <h2 id="sx-title" className="film-reader">{course.title}</h2>
   <video ref={player} aria-label={course.title+" haqida 15 soniya"} aria-describedby="film-text"
    src={'/films/'+course.id+'.mp4'} poster={'/films/'+course.id+'.webp'}
    controls playsInline autoPlay onError={()=>setFailed(true)} />
   <p id="film-text" className={failed?'film-message':'film-reader'}>{reels[course.id].slice(2).join(' ')}</p>
   {failed&&<button type="button" onClick={()=>{setFailed(false);player.current.load();player.current.play().catch(()=>{})}}>Qayta urinish</button>}
  </section>}
 </dialog>,document.body)
}

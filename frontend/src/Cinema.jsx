import PixelJourney from './PixelJourney'
import {createPortal} from 'react-dom'
import {useState,useRef,useEffect} from 'react'
import {FiPause,FiPlay,FiRotateCcw,FiX} from 'react-icons/fi'
import {reels} from './courseReels'
import CourseFilm from './CourseFilm'
export function Cinema({course,close}){
 const modal=useRef(null),[step,set]=useState(0),[paused,pause]=useState(false),[done,finish]=useState(false)
 const color=course?reels[course.id][1]:'#66e5ff'
 const [run,restart]=useState(0)
 useEffect(()=>{
  const d=modal.current,old=document.body.style.overflow
  document.body.style.overflow='hidden'
  if(d.showModal)d.showModal()
  else d.setAttribute('open','')
  document.documentElement.classList.remove('sx-boot')
  function hidden(){if(document.hidden&&course)pause(true)}
  document.addEventListener('visibilitychange',hidden)
  return ()=>{document.removeEventListener('visibilitychange',hidden);document.body.style.overflow=old;d.close?.()}
 },[course])
 function leave(){
  if(!course)try{localStorage.setItem('saiko-cinema-seen-v2','1')}catch{}
  close()
 }
 return createPortal(<dialog className="sx-cinema" ref={modal} aria-labelledby="sx-title" onCancel={e=>{e.preventDefault();leave()}} style={{'--ice':color}}>
  <div className="sx-sky"/>
  <div className="sx-top"><span>SAIKO <b>EDU</b></span><button onClick={leave}>{course?'Yopish':'O‘tkazib yuborish'} <FiX/></button></div>
  {!course?<PixelJourney leave={leave}/>:<div className="film-stage">
   <CourseFilm key={run} id={course.id} color={color} paused={paused} setStep={set} finish={finish}/>
   <div className="film-caption" key={step} aria-live="polite">
    <small>{['BOSHLANISH','AMALIYOT','NATIJA'][step]}　/　0{step+1}</small>
    <h2 id="sx-title">{course.title}</h2><p>{reels[course.id][step+2]}</p>
   </div>
   <div className="sx-track">{[0,1,2].map(i=><span key={i}>{(i<step||done)?<i/>:i===step?<i className="sx-time" style={{animationPlayState:paused?'paused':'running'}}/>:null}</span>)}</div>
   <div className="sx-controls">
    {done?<button className="sx-go" onClick={()=>{finish(false);pause(false);set(0);restart(run+1)}}><FiRotateCcw/> Qayta ko‘rish</button>:<button className="sx-go" onClick={()=>pause(!paused)}>{paused?<><FiPlay/> Davom etish</>:<><FiPause/> Pauza</>}</button>}
   </div>
  </div>}
 </dialog>,document.body)
}

import {createPortal} from 'react-dom'
import {useEffect,useRef} from 'react'
import './certificate.css'

export default function Certificate({award,close}){
 const modal=useRef(null)
 useEffect(()=>{modal.current.showModal()},[])
 const {name,title,serial,date,count,sample}=award
 return createPortal(<dialog ref={modal} className="edu-cert" onCancel={close} aria-label="Kurs sertifikati">
  <div className="diploma">
   <div className="gold-edge"/>
   <div className="paper">
    <header><img src="/saiko.png" alt=""/>SAIKO EDU</header>
    <div className="distinction">{sample?'NAMUNA':'KURSNI TAMOMLAGANLIK UCHUN'}</div>
    <h1>SERTIFIKAT</h1>
    <div className="flourish">◆</div>
    <h2 style={{fontSize:(name.length>38?3.2:name.length>26?4.2:5.4)+'cqw'}}>{name}</h2>
    <p>SAIKO EDU platformasida</p>
    <strong>{title}</strong>
    <p>kursining barcha {count} ta mavzusini muvaffaqiyatli yakunladi.</p>
    <footer>
     <div><b>{date}</b>BERILGAN SANA</div>
     <svg viewBox="0 0 100 100" aria-hidden="true">
      <path d="M28 54L17 98L35 88L46 99L52 58M72 54L83 98L65 88L54 99L48 58" fill="#153698"/>
      <circle cx="50" cy="42" r="39" fill="#d4ab60"/>
      <circle cx="50" cy="42" r="34" fill="#112f72" stroke="#fff0c6" strokeWidth="2"/>
      <circle cx="50" cy="42" r="28" stroke="#d4ab60" fill="none" strokeDasharray="1 3"/>
      <path fill="#f5d08c" d="M50 21L56 35L72 36L60 47L63 63L50 54L37 63L40 47L28 36L44 35Z"/>
     </svg>
     <div><b>{serial}</b>SERTIFIKAT RAQAMI</div>
    </footer>
   </div>
  </div>
  <div className="print-actions"><button onClick={close}>Yopish</button><button onClick={()=>window.print()}>Chop etish / PDF saqlash</button></div>
 </dialog>,document.body)
}

import {createPortal} from 'react-dom'
import {useEffect,useRef,useState} from 'react'
import {api} from './api'
import './certificate.css'

export const sample={name:'Ism Familiya',serial:'DEMO',date:'28.12.2026',title:'Web Development',sample:true}
export default function Certificate({award,close}){
 const canvas=useRef(),modal=useRef()
 const [file,setFile]=useState({}),[message,say]=useState('Hujjat tayyorlanmoqda…')
 useEffect(()=>{
  const el=modal.current
  el.showModal?.()
  if(!el.open)el.setAttribute('open','')
  let active=true
  const urls=[]
  function make(data,type){const url=URL.createObjectURL(new Blob([data],{type}));urls.push(url);return url}
  async function prepare(){
   const {paint,pdfBytes,address}=await import('./diploma')
   const paper=canvas.current
   if(!active)return
   await paint(paper,award)
   if(!active)return
   const png=await new Promise(resolve=>paper.toBlob(resolve))
   if(!active||!png)return
   setFile({png:make(png,'image/png'),url:address(award.serial)})
   say('PDF tayyorlanmoqda…')
   const bytes=await pdfBytes(paper)
   if(active){setFile(prev=>({...prev,pdf:make(bytes,'application/pdf')}));say('')}
  }
  prepare().catch(()=>say('Faylni yuklashda xato. Internetni tekshirib, qayta oching.'))
  return ()=>{active=false;urls.forEach(url=>URL.revokeObjectURL(url))}
 },[award])
 async function share(){
  try{if(navigator.share)await navigator.share({title:'SAIKO EDU',url:file.url})
   else {await navigator.clipboard.writeText(file.url);say('Havola nusxalandi')}}
  catch(e){if(e.name!=='AbortError')say(file.url)}
 }
 return createPortal(<dialog ref={modal} className="edu-cert" onCancel={close} aria-label={award.section?"Tashakkurnoma":"Sertifikat"}>
 <canvas ref={canvas} aria-label={award.name+' · '+award.title}/>
 <div className="print-actions"><button onClick={close}>Yopish</button>
 {file.pdf&&<a href={file.pdf} download={'SAIKO-'+award.serial+'.pdf'}>PDF yuklash</a>}
 {file.png&&<a href={file.png} download={'SAIKO-'+award.serial+'.png'}>PNG yuklash</a>}
 {file.url&&<button onClick={share}>Ulashish</button>}</div>
 {message&&<p role="status">{message}</p>}
 </dialog>,document.body)
}

const founderId='SE-D05B7E48C011B5C26EF3'
export function Verify(){
 const code=location.pathname.split('/')[2]?.toUpperCase()||''
 const [record,set]=useState(null),[error,err]=useState(''),[show,view]=useState(false)
 useEffect(()=>{
  if(!code||code==='DEMO'||code==='DEMO-ALL-2026'||code===founderId)return
  if(!/^SE-[0-9A-F]{20}$/.test(code)){err('ID shakli noto‘g‘ri.');return}
  api('verify/'+code).then(set).catch(e=>err(e.message))
 },[code])
 return <main className="verify-page"><section>
 <a href="/"><img width="58" src="/saiko.png" alt="SAIKO EDU"/></a>
 <h1>Sertifikat yoki tashakkurnomani tekshirish</h1>
 {code===founderId?<><h2 className="issued">SAIKO EDU asoschisi</h2><p>Saidbek K. · Founder &amp; CEO</p><p>28.12.2026 · {founderId}</p><p>SAIKO EDU platformasini yaratganlik uchun berilgan e’tirof sertifikati.</p></>:code==='DEMO-ALL-2026'?<><h2>8 yo‘nalish · Namuna</h2><p>Bu namuna kurslar bitirilganini tasdiqlamaydi.</p></>:code==='DEMO'?<><p>Bu namuna. Haqiqiy sertifikat sifatida amal qilmaydi.</p><button onClick={()=>view(true)}>Namunani ochish</button></>:
 record?<><h2 className={record.status}>{record.status==='issued'?'✓ Tasdiqlangan':'Bekor qilingan'}</h2><p>{record.name} · {record.title}</p><p>{record.date} · {record.serial}</p>{record.section&&<p>Tashakkurnoma · {record.program} · Bo‘lim to‘liq yakunlangan</p>}</>:<p>{error|| (code?'Tekshirilmoqda…':'QR-kodni skanerlang yoki sertifikat ID raqamini kiriting.')}</p>}
 <form onSubmit={e=>{e.preventDefault();location.assign('/verify/'+encodeURIComponent(e.target.elements.serial.value.trim().toUpperCase()))}}>
 <input required name="serial" aria-label="Sertifikat ID" placeholder="SE-…" maxLength="23" pattern="[Ss][Ee]-[a-fA-F0-9]{20}" />
 <button>Tekshirish</button></form><a href="/">Bosh sahifa</a>
 {show&&<Certificate award={sample} close={()=>view(false)}/>}</section></main>
}

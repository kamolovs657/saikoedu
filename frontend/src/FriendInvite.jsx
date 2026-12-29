import {useEffect,useState} from 'react'
import {FiShare2,FiCopy} from 'react-icons/fi'
import {api} from './api'

export default function FriendInvite(){
 const [info,set]=useState(null),[msg,say]=useState(''),[busy,wait]=useState(false)
 async function load(code){
  wait(true);say('')
  try{set(await api('friend-invite',code?{code}:undefined))}
  catch(e){say(e.message)}finally{wait(false)}
 }
 useEffect(()=>{load()},[])
 async function share(send){
  say('')
  try{
   if(send&&navigator.share){
    await navigator.share({title:'SAIKO EDU',text:'SAIKO EDU’da birga o‘qiymiz! Yangi hisobingizda 7 kun ichida, kursga to‘lashdan oldin Asosiy → Boshqa → Do‘st taklif qilish bo‘limiga '+info.code+' kodini kiriting.',url:location.origin+'/'})
   }else{
    await navigator.clipboard.writeText(info.code)
    say('Kod nusxalandi.')
   }
  }catch(e){if(e.name!=='AbortError')say('Kodni bosib turib nusxalang.')}
 }
 return <section className="study-invite" aria-busy={busy}>
 {info?<><h2>{info.days} kun bepul o‘qish + {info.bonus} Coin</h2>
 <p>Kodni yangi o‘quvchiga yuboring. U kodni kiritib, o‘z hisobidan o‘z kursiga to‘lasin. Admin to‘lovni tasdiqlagach, har bir do‘st uchun bir marta mukofot olasiz.</p>
 <strong>{info.code}</strong>
 <div>{navigator.share&&<button onClick={()=>share(true)}><FiShare2/>Ulashish</button>}
 <button onClick={()=>share(false)}><FiCopy/>Nusxalash</button></div>
 <p>Takliflar · {info.total} &nbsp; Mukofotlar · {info.rewarded}</p>
 {info.saved_days>0&&<p role="status">Keyingi pullik kursingiz uchun {info.saved_days} kun saqlangan.</p>}
 {info.joined?<p role="status">Taklif qabul qilingan ✓</p>:info.eligible?<form onSubmit={e=>{e.preventDefault();load(e.currentTarget.elements.invite.value.trim())}}>
 <label>Do‘stingiz kod berdimi?<input required name="invite" pattern="[A-Fa-f0-9]{10}" maxLength={10} placeholder="10 belgili kod" autoComplete="off"/></label>
 <button disabled={busy}>Taklifni qabul qilish</button></form>:null}
 <small>Kodni faqat hisob ochilganidan keyingi 7 kun ichida, birinchi kurs to‘lovi tasdiqlanishidan oldin kiritish mumkin. Taklif qilgan do‘stingiz sizdan oldin ro‘yxatdan o‘tgan bo‘lishi kerak.</small>
 <details><summary>Mukofot qanday hisoblanadi?</summary>
 <p>Premium, sinov va boshqa odam uchun qilingan to‘lovlar hisoblanmaydi.</p>
 <p>{info.days} kun muddati eng yaqin tugaydigan faol kursga qo‘shiladi. Muddatli kurslaringiz tugagan bo‘lsa, eng oxirgi tugagani qayta ochiladi. Muddatli kurs bo‘lmasa, bonus kunlar keyingi pullik kurs uchun saqlanadi.</p>
 </details>
 </>:busy?<p>Yuklanmoqda…</p>:<button onClick={()=>load()}>Qayta urinish</button>}
 <p role="status">{msg}</p>
 </section>
}
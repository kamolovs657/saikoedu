const tabs=[...document.querySelectorAll('nav button')], cards=[...document.querySelectorAll('article')]
const key='trial:v1:'+location.pathname
let done=new Set()
try{done=new Set([...JSON.parse(localStorage.getItem(key))].filter(i=>[0,1,2].includes(i)))}catch{}
function show(day){
 tabs.forEach((t,i)=>{
  t.setAttribute('aria-pressed',i===day)
  t.textContent=(i+1)+'-kun'+(done.has(i)?' ✓':'')
  cards[i].hidden=i!==day
 })
 document.querySelector('footer b').textContent=done.size+'/3'
}
tabs.forEach((tab,i)=>{
 tab.onclick=()=>show(i)
 const c=cards[i],field=c.querySelector('input'),result=c.querySelector('p[role]'),quiz=c.querySelector('div'),next=c.querySelector('.next')
 const output=c.querySelector('.demo')
 const task=c.querySelector('pre'),original=task.textContent
 field.oninput=()=>{output.replaceChildren();quiz.hidden=next.hidden=true;result.textContent='';task.textContent=original.replace('___',()=>field.value||'___')}
 c.querySelector('form').onsubmit=e=>{
  e.preventDefault()
  const val=field.value.trim(), answer=field.dataset.answer
  const exact=['web','python','flutter','linux','kali','docker','devops','backend'].includes(location.pathname.split('/').pop())
  quiz.hidden=exact?val!==answer:val.toLowerCase()!==answer.toLowerCase()
  result.textContent=quiz.hidden?'Yana urinib ko‘ring. '+(val.toLowerCase()===answer.toLowerCase()?'Katta va kichik harflarga e’tibor bering.':'Yuqoridagi misolni o‘qing.'):'Mashq to‘g‘ri! Endi savolga javob bering.'
  if(!quiz.hidden&&location.pathname.endsWith('/web')){
   const demo=document.createElement(i?'button':'h1')
   demo.textContent=['Mening portfoliom','Ko‘k tugma','♡ 0'][i]
   if(i===1)demo.style.background='blue'
   if(i===2){let n=0;demo.onclick=()=>demo.textContent='♥ '+ ++n}
   output.replaceChildren(demo)
  }
 }
 c.querySelectorAll('[data-ok]').forEach(b=>b.onclick=()=>{
  if(b.dataset.ok!=='true'){result.textContent='Yana bir bor o‘ylab ko‘ring.';return}
  if(quiz.hidden)return
  done.add(i)
  show(i)
  result.textContent=done.size===3?'3 ta testdan o‘tdingiz! Demo sertifikatni quyida oling.':'Barakalla! Dars bajarildi.'
  try{localStorage.setItem(key,JSON.stringify([...done]))}catch{result.textContent+=' Saqlashga ruxsat yo‘q.'}
  if(done.size===3)openAward()
  next.hidden=false
  next.textContent=done.size===3?'Demo sertifikat ↓':'Keyingi dars →'
 })
 next.onclick=()=>done.size===3?document.getElementById('trial-award').scrollIntoView({block:'center'}):show(tabs.findIndex((_,j)=>!done.has(j)))
})
show(done.size===3?0:tabs.findIndex((_,i)=>!done.has(i)))

const price=document.querySelector('.rate')
if(price)fetch('/api/course-prices',{credentials:'omit'}).then(r=>r.ok?r.json():null).then(d=>{
 const plan=d?.prices?.[price.dataset.course]
 if(plan?.amount)price.textContent=Number(plan.amount).toLocaleString('en-US').replaceAll(',',' ')+' so‘m / '+(plan.days===30?'oy':plan.days+' kun')
}).catch(()=>{})

// Anonymous practice only. No diploma serial or entry in the official registry.
const awardPanel=document.getElementById('trial-award')
const courseId=price?.dataset.course
function localAward(candidate){
 return new Promise((resolve,reject)=>{
  const req=indexedDB.open('saiko-trial',1)
  req.onupgradeneeded=()=>req.result.createObjectStore('awards')
  req.onerror=()=>reject(req.error)
  req.onsuccess=()=>{
   const db=req.result
   const tx=db.transaction('awards',candidate?'readwrite':'readonly')
   const store=tx.objectStore('awards')
   const read=store.get('demo')
   read.onsuccess=()=>{if(!read.result&&candidate)store.add(candidate,'demo')}
   tx.oncomplete=()=>{db.close();resolve(read.result||candidate)}
   tx.onabort=()=>{db.close();reject(tx.error)}
  }
 })
}
function renderDemo(canvas,record){
 const ctx=canvas.getContext('2d')
 const navy='#0b1e45',blue='#1956da'
 function rect(color,x,y,w,h){ctx.fillStyle=color;ctx.fillRect(x,y,w,h)}
 function line(str,y,size,color=navy){
  ctx.fillStyle=color
  ctx.font='bold '+size+'px Arial, sans-serif'
  ctx.textAlign='center'
  ctx.fillText(str,800,y,1380)
 }
 rect(navy,0,0,1600,1100)
 rect('#f6faff',26,26,1548,1048)
 rect(blue,26,26,1548,22)
 rect('#a3f3df',650,107,300,60)
 line('SAIKO EDU',150,36)
 line('DEMO SERTIFIKAT',302,98,blue)
 line(record.name,481,86)
 rect('#b4c6e7',180,524,1240,3)
 line(record.title,635,62,blue)
 line('3 kunlik bepul sinov darslarini muvaffaqiyatli yakunladi.',720,40)
 line('3 ta testdan o‘tdi   •   '+record.date,815,36)
 rect('#e2edff',26,912,1548,162)
 line('Bu namuna to‘liq kursni bitirganlikni tasdiqlamaydi.',1007,34)
 canvas.hidden=false
}
async function openAward(){
 if(!awardPanel||!courseId||done.size!==3)return
 const get=s=>awardPanel.querySelector(s)
 const form=get('form'),notice=get('.notice'),status=get('[role=status]'),paper=get('canvas')
 awardPanel.hidden=false
 const problem=()=>{status.textContent='Sertifikatni saqlash uchun brauzerda sayt xotirasiga ruxsat bering va sahifani yangilang.'}
 function display(record){
  form.hidden=true
  if(record.course!==courseId){
   notice.textContent='Bu brauzerda demo sertifikat allaqachon berilgan. '
   const a=document.createElement('a')
   a.href='/kurs/'+encodeURIComponent(record.course)+'#trial-award'
   a.textContent='Olingan sertifikatni ochish'
   notice.append(a)
   return
  }
  notice.textContent='Sertifikatingiz shu brauzerda saqlandi. Nusxasini hozir yuklab oling.'
  renderDemo(paper,record)
  get('.download').hidden=get('.print').hidden=false
  get('.download').onclick=()=>{
   const a=document.createElement('a')
   a.download='SAIKO-DEMO-'+courseId+'.png'
   a.href=paper.toDataURL('image/png')
   a.click()
  }
  get('.print').onclick=()=>window.print()
 }
 try{
  const saved=await localAward()
  if(saved)return display(saved)
 }catch{return problem()}
 notice.textContent='Bir brauzerda faqat bitta yo‘nalish uchun bir marta beriladi. Ismingiz shu qurilmada saqlanadi. Bu kurs diplomi emas.'
 form.hidden=false
 form.onsubmit=async e=>{
  e.preventDefault()
  const name=form.elements.recipient.value.trim().replace(/\s+/g,' ')
  if(!/^[\p{L}][\p{L}'‘’ʻʼ-]+(?: [\p{L}][\p{L}'‘’ʻʼ-]+)+$/u.test(name)){
   status.textContent='Ism va familiyangizni harflar bilan to‘liq kiriting.'
   return
  }
  const title=document.querySelector('aside h1').textContent
  if(!confirm(name+' — '+title+'\nDemo sertifikat bir marta beriladi. Tasdiqlaysizmi?'))return
  status.textContent=''
  get('form button').disabled=true
  try{
   display(await localAward({name,title,course:courseId,date:new Date().toLocaleDateString('en-GB',{timeZone:'Asia/Tashkent'})}))
  }catch{problem()}finally{get('form button').disabled=false}
 }
}
if(awardPanel){
 document.querySelector('footer').after(awardPanel)
 openAward().then(()=>{
  if(location.hash==='#trial-award'&&!awardPanel.hidden)awardPanel.scrollIntoView()
 })
}

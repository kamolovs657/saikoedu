const tabs=[...document.querySelectorAll('nav button')], cards=[...document.querySelectorAll('article')]
const key='trial:v1:'+location.pathname
let done=new Set()
try{done=new Set(JSON.parse(localStorage.getItem(key)))}catch{}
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
  done.add(i)
  show(i)
  result.textContent=done.size===3?'Uchala darsni tugatdingiz! Keyingi bosqich uchun kursga yoziling.':'Barakalla! Dars bajarildi.'
  try{localStorage.setItem(key,JSON.stringify([...done]))}catch{result.textContent+=' Saqlashga ruxsat yo‘q.'}
  next.hidden=false
  next.textContent=done.size===3?'Kursga yozilish ↗':'Keyingi dars →'
 })
 next.onclick=()=>done.size===3?location.assign(document.querySelector('.cta').href):show(tabs.findIndex((_,j)=>!done.has(j)))
})
show(done.size===3?0:tabs.findIndex((_,i)=>!done.has(i)))

const price=document.querySelector('.rate')
if(price)fetch('/api/course-prices',{credentials:'omit'}).then(r=>r.ok?r.json():null).then(d=>{
 const plan=d?.prices?.[price.dataset.course]
 if(plan?.amount)price.textContent=Number(plan.amount).toLocaleString('en-US').replaceAll(',',' ')+' so‘m / '+(plan.days===30?'oy':plan.days+' kun')
}).catch(()=>{})

import {useEffect,useRef} from 'react'
import {face} from './PixelActor'

const dark='#080f27',white='#f1f8ff',mint='#69f5cb',yellow='#ffcf6b'
const {sin,cos,PI}=Math
const unit=x=>Math.min(1,Math.max(0,x))
const modes={
 smm:['Profil','Reels','Tahlil'],
 python:['main.py','ro‘yxat.py','bot.py'],web:['index.html','style.css','Portfolio'],
 design:['Palitra','Logotip','Figma'],literacy:['Fayllar','Excel','Taqdimot'],
 backend:['So‘rov','Express','PostgreSQL'],blender:['Model','Material','Render'],
 cyber:['Pochta','Ikki bosqich','Himoya'],kali:['Terminal','Guruhlar','Jurnal'],
 english:['Docs','Issue','README.md'],freelance:['Brif','Muddat','Topshirish'],
 ts:['order.ts','generic.ts','api.ts'],next:['[id]','Server','Katalog'],
 bot:['/start','Sana','Tasdiq'],linux:['Fayllar','Ruxsat','Hisobot'],
 docker:['Image','Tarmoq','Compose'],devops:['Build','Test','Monitoring'],
 flutter:['Dart','Widget','Oflayn']
}
const source={
 python:[['ism = "Saiko"','if ism:','    print(ism)','› Saiko'],['def jami(sonlar):','    s = 0','    for n in sonlar:','        s += n','    return s'],['def javob(savol):','    return db.get(savol)','bot.reply(javob("kurs"))','› Python']],
 web:[['<h1>Salom!</h1>','<img src="men.jpg">','<button>Loyihalar</button>'],['.sahifa {','  display: grid;','  gap: 16px;','  color: skyblue;','}']],
 ts:[['type Order = {','  id: number;','  name: string;','}'],['function first<T>(', '  list: T[]','){ return list[0] }'],['const order = await','  response.json()','if (isOrder(order))','  save(order)']],
 kali:[['$ pwd','/home/saiko','$ ls','docs   lab   notes'],['$ groups','saiko   students','$ ls -l notes','-rw-r-----'],['$ tail lab.log','09:10   login OK','09:12   logout','› Tekshirildi']],
 linux:[['$ cd loyiha','$ ls','src   docs   logs'],['$ ls -l report','-rw-r-----','$ chmod 640 report'],['$ wc -l < logs/day','128','$ date +%F > report']],
 next:[['app/','  shop/','    [id]/','      page.tsx'],['const item = await','  getItem(id)','return <Card','  item={item} />']],
 flutter:[['void main() {','  runApp(MyApp());','}']],
 english:[['Getting started','  → Boshlash','Usage','  → Foydalanish'],['Issue #12','Expected: Save','Actual: No response','Fix: Enable button'],['# My project','A daily planner','## Run locally','npm run dev']]
}
function render(canvas,id,c){
 const g=canvas.getContext('2d')
 const box=(x,y,w,h,col)=>{g.fillStyle=col;g.fillRect(x,y,w,h)}
 function text(str,x,y,size,col=white,align='left'){
  g.fillStyle=col;g.textAlign=align;g.font='bold '+size+'px monospace';g.fillText(str,x,y)
 }
 function line(x,y,a,b,w,col){
  g.strokeStyle=col;g.lineWidth=w;g.beginPath();g.moveTo(x,y);g.lineTo(a,b);g.stroke()
 }
 function poly(pts,col,edge){
  g.beginPath();pts.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath()
  if(col){g.fillStyle=col;g.fill()}
  if(edge){g.strokeStyle=edge;g.lineWidth=1;g.stroke()}
 }
 // Project the head, ears and muzzle of a low-poly robot from 3D coordinates.
 function model(t,p,k){
  const a=t*1.33,b=.36+.14*sin(t),faces=[]
  function cube(x,y,z,w,h,d,base){
   const v=Array.from({length:8},(_,i)=>{
    const X=x+(i&1?w:-w),Y=y+(i&2?h:-h),Z=z+(i&4?d:-d)
    const u=X*cos(a)-Z*sin(a),v=X*sin(a)+Z*cos(a)
    return [150+u,87+Y*cos(b)-v*sin(b),Y*sin(b)+v*cos(b)]
   })
   for(const ids of [[0,1,3,2],[4,5,7,6],[0,4,6,2],[1,5,7,3],[0,1,5,4],[2,3,7,6]]){
    const q=ids.map(i=>v[i])
    faces.push({q,z:q.reduce((n,v)=>n+v[2],0),base,shade:ids[0]===0&&ids[1]===1&&ids[2]===5?.2:.08})
   }
  }
  const f=k?1:unit((p-.25)*2)
  cube(0,0,0,30,22,22,k?c:'#a1b4da')
  if(f>0)for(const d of [-1,1]){
   cube(32*d,0,0,5*f,12*f,9*f,'#566dea')
   cube(17*d,-25,0,6*f,6*f,6*f,yellow)
   cube(12*d,-1,24,5*f,7*f,2*f,dark)
  }
  for(const {q,base,shade} of faces.sort((a,b)=>a.z-b.z)){
   poly(q,k||p>.45?base:null,k?'#08112777':white)
   if(k)poly(q,'rgba(255,255,255,'+shade+')')
  }
  if(k===1)for(let i=0;i<4;i++)box(242,42+i*21,28,14,[c,white,yellow,mint][i])
  if(k===2){box(16,131,268,4,'#304260');box(16,131,268*p,4,c)}
 }
 function board(t,k,p){
  box(-5,-5,310,160,'#425889');box(-3,-3,306,156,dark);box(0,0,300,23,'#1c2d50')
  ;['#ff818b',yellow,mint].forEach((v,i)=>box(9+i*10,9,5,5,v))
  text(modes[id][k],150,16,12,c,'center')
  const code=source[id]?.[k]
  let tx=150,ty=75
  if(code){
   let left=Math.ceil(code.join('').length*unit(p*1.17))
   code.forEach((s,i)=>{
    const y=46+i*21
    text(i+1,10,y,11,'#738bad')
    if(left>=0){
     const part=s.slice(0,left)
     text(part,32,y,14,[c,yellow,mint,white,c][i])
     if(left<s.length){tx=33+part.length*8.45;ty=y-5;if(t%1<.65)box(tx,y-12,2,14,white)}
    }
    left-=s.length
   })
  }else if(id==='blender'){
   g.save();g.beginPath();g.rect(0,23,300,127);g.clip()
   for(let x=-120;x<440;x+=24)line(150,53,x,149,1,'#202c4b')
   for(let i=0;i<6;i++)box(0,64+i*i*3,300,1,'#273656')
   g.restore();model(t,p,k);tx=150+68*cos(t*1.33);ty=84+32*sin(t)
  }else if(id==='design'){
   const palette=[c,'#836bff',mint,yellow]
   if(!k){
    palette.forEach((v,i)=>box(22+i*65,49+sin(t*3+i)*6,58,65,v));tx=40+205*p
   }else{
    const path=[[144,36],[196,119],[158,102],[144,78],[128,102],[91,119],[144,36]]
    if(k===2){box(26,36,248,102,'#35436b');box(39,44,221,8,c);text('STUDIO',150,132,12,white,'center')}
    const n=unit(p*1.25)*6
    if(k===2||n===6)poly(path,c)
    for(let j=0;j<n;j++){
     const [x,y]=path[j],u=unit(n-j)
     tx=x+(path[j+1][0]-x)*u;ty=y+(path[j+1][1]-y)*u
     line(x,y,tx,ty,3,white);box(x-3,y-3,6,6,mint)
    }
   }
  }else if(id==='web'||id==='next'){
   text(id==='web'?'Portfolio':'SAIKO SHOP',19,49,17,c)
   for(let i=0;i<3;i++){
    const y=65+50*(1-unit((p-i*.18)*3))
    box(16+i*92,y,82,64,'#233965');box(22+i*92,y+6,70,32,[c,mint,yellow][i])
    text((id==='web'?'Ish ':'Item ')+(i+1),28+i*92,y+55,12)
   }
   tx=38+210*p;ty=112
  }else if(['backend','docker','devops'].includes(id)){
   const tags={backend:[['Sayt','GET','Server'],['GET','API','JSON'],['API','SQL','Baza']],docker:[['Kod','Build','Image'],['Web','Net','API'],['App','DB','Volume']],devops:[['Git','Build','App'],['Test','CI','Deploy'],['Log','CPU','Alert']]}[id][k]
   line(43,80,259,80,3,'#44638c')
   tags.forEach((v,i)=>{
    const x=10+i*105,y=61+(id==='docker'?-24*(1-unit((p-i*.2)*4)):0)
    box(x,y,69,43,p*3>=i?c:'#566384');box(x+2,y+2,65,39,dark)
    if(id==='docker')for(let j=0;j<6;j++)box(x+6+j*10,y+5,3,7,c)
    text(v,x+34,y+28,13,white,'center')
   })
   tx=43+210*(p*2%1);ty=81;box(tx-4,ty-38,9,9,yellow)
   text(id==='backend'?'200 OK':id==='docker'?'CONTAINER':'PIPELINE',150,134,12,mint,'center')
  }else if(id==='literacy'){
   if(!k){
    for(let i=0;i<3;i++){box(16+i*93,66,72,48,yellow);box(16+i*93,57,32,11,yellow)}
    tx=33+188*p;ty=48+42*p;box(tx-12,ty-18,24,33,white)
   }else if(k===1){
    ;['Kitob     40','Daftar    15','Jami      55'].forEach((v,i)=>{box(30,36+i*33,238,29,i===2?'#17605e':'#26395a');text(v,54,56+i*33,16)})
    tx=196;ty=44+76*p
   }else for(let i=0;i<5;i++)box(30+i*50,132-(i+1)*18*p,36,(i+1)*18*p,i%2?mint:c)
  }else{
   const rows={
    flutter:[[],['☑ Dars','☐ Loyiha','☐ Test'],['✓ Dars','✓ Loyiha','Saqlandi']],
    bot:[['/start','Salom!','Sana tanlang'],['Dushanba','14:00','Tanlash'],['Dushanba · 14:00','Joy band qilindi','✓ Eslatma']],
    cyber:[['Shubhali xabar','Havolani tekshiring','Bloklash'],['Parol ••••••','Tasdiqlash','✓ Himoyalangan'],['Ogohlantirish','Kirishni cheklash','✓ Hisobot']],
    smm:[['@ustaxona','Yangi boshlovchilar','Bepul dars ↓'],['A · Savol','B · Natija','▶ 15 soniya'],['A · 5 soniya','B · 9 soniya','✓ B ni sinaymiz']],
    freelance:[['Mijoz','Sayt kerak','Talablar'],['Dizayn · 2 kun','Kod · 5 kun','Sinov · 1 kun'],['Loyiha.zip','Yo‘riqnoma','✓ Yuborildi']]
   }[id][k]
   rows.forEach((v,i)=>{
    const u=unit((p-i*.23)*5),x=26+(i%2)*32+20*(1-u)
    g.globalAlpha=u;box(x,34+i*36,214,29,i===2?c:'#26385a')
    text(v,x+10,54+i*36,14,i===2?dark:white);g.globalAlpha=1
   })
   tx=232;ty=48+36*Math.min(2,Math.floor(p*4))
  }
  if(!code||id==='english')poly([[tx,ty],[tx+3,ty+15],[tx+7,ty+10],[tx+14,ty+9]],white,dark)
  return [tx,ty]
 }
 return (time,k,p)=>{
  const {width:w,height:h}=canvas
  g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,w,h)
  const tall=w/h<1.38
  const scale=tall?Math.min(w/336,h/352):Math.min(w/650,h/266)
  g.translate(w/2,h/2);g.scale(scale,scale)
  const x=tall?0:-175,y=tall?-50:9, bx=tall?-150:-16,by=tall?18:-95
  const zoom=tall?1.98:2.1
  const mode=id==='design'?'pen':id==='blender'?'spin':id==='docker'?'drag':id==='devops'?'pipeline':id==='backend'?'connect':id==='english'?'read':id==='freelance'?'sign':source[id]?.[k]?'type':'tap'
  const beat=sin(time*3)
  g.save();g.translate(x,y+beat*1.3);g.scale(zoom,zoom)
  poly([[-35,9],[-28,-6],[-18,-10],[20,-10],[33,-3],[39,12],[31,56],[-31,56]],dark)
  poly([[-32,9],[-24,-5],[23,-6],[34,9],[28,53],[-29,53]],'#284297')
  poly([[-23,6],[-17,0],[15,0],[24,9],[19,44],[-21,43]],'#3659ba')
  poly([[-30,-1],[-23,-8],[0,4],[26,-7],[31,0],[11,10],[0,6],[-11,10]],'#527ef1')
  for(const d of [-1,1]){
   box(d*15,6,1,9,white);box(d*15,14,2,3,c)
   line(d*27,5,d*32,22,3,c)
  }
  box(-21,11,42,11,dark);text('SAIKO EDU',0,19,7.1,white,'center')
  face(g,time,c,(tall?.12:.8)+sin(time*3)*.22,k===2&&p>.45)
  g.restore()
  g.save();g.translate(bx+150,by+75)
  const come=.94+.06*unit(p*6)
  g.scale(come,come);g.translate(-150,-75)
  const [tx,ty]=board(time,k,p)
  g.restore()
  const typing=mode==='type'
  const strip=tall?by-13:by+189
  const center=tall?0:-64
  if(typing){
   box(center-86,strip-5,172,22,'#192348')
   for(let i=0;i<16;i++)for(let j=0;j<2;j++)box(center-80+i*10,strip+j*8,8,5,(i+j*2)===Math.floor(time*14)%16?c:'#748dc6')
  }
  for(const d of [-1,1]){
   const ax=x+d*zoom*30,ay=y+22
   let hx=ax+d*15,hy=y+82+beat*2
   if(typing){
    hx=center+d*40+sin(time*5+d)*12;hy=strip+4+d*sin(time*18)*5
   }else if(d===1){
    hx=bx-26+sin(time*3)*5
    hy=by+ty*.82
    if(tall){hx=bx+257+sin(time*3)*17;hy=by-14+sin(time*5)*6}
    if(mode==='spin'){hx+=cos(time*2.6)*19;hy+=sin(time*2.6)*(tall?8:22)}
    if(mode==='drag'||mode==='connect'||mode==='pipeline'){hx+=p*25;hy-=sin(p*PI)*19}
    if(mode==='sign'||mode==='pen'){hx+=12*sin(time*6);hy+=6*cos(time*5)}
   }else if(tall){hx=-114;hy=by-4}
   const elbowX=ax+(hx-ax)*.25+d*(tall?37:12),elbowY=ay+(hy-ay)*.75+(tall?4:typing?24:16)
   g.lineCap='round'
   for(const [width,col] of [[35,dark],[29,'#254093'],[18,'#395bc0']]){
    line(ax,ay,elbowX,elbowY,width,col);line(elbowX,elbowY,hx,hy,width,col)
   }
   g.lineCap='butt'
   const a=Math.atan2(hy-elbowY,hx-elbowX)
   g.save();g.translate(hx,hy);g.rotate(a)
   box(-14,-14,9,28,dark);box(-11,-13,4,26,c)
   box(-5,-10,20,21,dark);box(-4,-8,17,17,'#ef976d')
   for(let j=0;j<3;j++)box(-1,-7+j*5,15+Math.round(sin(time*14+j)*2),4,'#ffd2a1')
   if(!typing&&d===1){
    if(['pen','sign'].includes(mode)){line(-3,-25,24,19,6,dark);line(-3,-25,24,19,3,yellow)}
    else box(6,-8,20,6,'#ffce99')
   }
   g.restore()
  }
 }
}

export default function CourseFilm({id,color,paused,setStep,finish}){
 const el=useRef(null),elapsed=useRef(0)
 useEffect(()=>{
  const canvas=el.current,draw=render(canvas,id,color)
  const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches
  let raf,previous=performance.now(),last=-100,chapter=-1
  function resize(){
   const ratio=Math.min(2,window.devicePixelRatio||1,1500/Math.max(1,canvas.clientWidth))
   canvas.width=Math.round(canvas.clientWidth*ratio);canvas.height=Math.round(canvas.clientHeight*ratio)
   paint()
  }
  function paint(){
   const t=elapsed.current/1000,k=Math.min(2,Math.floor(t/5))
   if(chapter!==k){setStep(k);chapter=k}
   draw(reduce?2:t,k,reduce?1:t/5-k)
  }
  function tick(now){
   elapsed.current=Math.min(15000,elapsed.current+Math.max(0,now-previous));previous=now
   if(now-last>=40||elapsed.current>=15000){paint();last=now}
   if(elapsed.current>=15000)finish(true)
   else raf=requestAnimationFrame(tick)
  }
  resize()
  const observer=window.ResizeObserver?new ResizeObserver(resize):null;observer?.observe(canvas)
  if(!paused&&elapsed.current<15000)raf=requestAnimationFrame(tick)
  return ()=>{cancelAnimationFrame(raf);observer?.disconnect()}
 },[paused,id,color,setStep,finish])
 return <canvas className="film-board" ref={el} aria-hidden="true"/>
}

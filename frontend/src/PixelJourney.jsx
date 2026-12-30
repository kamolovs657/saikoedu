import {face} from './PixelActor'
import {useEffect,useRef,useState} from 'react'
import {FiArrowLeft,FiArrowRight} from 'react-icons/fi'
import './pixelJourney.css'

const chapters=[
 ['SAIKO EDU’ga xush kelibsiz','Salom! Birga kichik sayt yaratamiz.'],
 ['Loyihani tanlaymiz','Tungi shahar fonida yulduz porlaydigan sahifa yasaymiz.'],
 ['Noutbukni ochamiz','HTML bilan sahifaga sarlavha va yulduz qo‘shamiz.'],
 ['Birinchi kodimiz','<h1> sarlavhani, <span> esa yulduzni ekranga chiqaradi.'],
 ['Ekran ichiga sayohat','CSS bilan yulduzga oltin rang beramiz. Keyin sahifani brauzerda ochamiz.'],
 ['Saytimiz tayyor!','Kod natijasini ko‘ring. Endi o‘zingiz fonni va sarlavhani o‘zgartirib ko‘rishingiz mumkin.'],
 ['Dasturchi kubogi!','Birinchi loyihamiz tayyor. Endi o‘z yo‘nalishingizni tanlang va mashqni boshlang.']
]
const clamp=x=>Math.min(1,Math.max(0,x))
const smooth=x=>clamp(x)**2*(3-2*clamp(x))
const mix=(a,b,p)=>a+(b-a)*p
const ink='#090e27',light='#efffff',sky='#56edff',gold='#ffce42'
import {rememberIntro} from './courseReels'
const painters=new WeakMap()
function painter(canvas){
 if(painters.has(canvas))return painters.get(canvas)
 const g=canvas.getContext('2d',{alpha:false})
 g.setTransform(2,0,0,2,0,0)
 g.imageSmoothingEnabled=false
 const r=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h))}
 function label(txt,x,y,size,c,align='center'){
  g.textAlign=align;g.font='bold '+size+'px monospace';g.fillStyle=c;g.fillText(txt,x,y)
 }
 function star(x,y,s,c){
  r(x-s,y,s*2+1,1,c);r(x,y-s,1,s*2+1,c);r(x-1,y-1,3,3,c)
 }
 // Cache the skyline separately so idle frames only redraw moving objects.
 const bg=document.createElement('canvas')
 bg.width=360;bg.height=192
 const b=bg.getContext('2d')
 const block=(x,y,w,h,c)=>{b.fillStyle=c;b.fillRect(x,y,w,h)}
 let seed=493
 const random=()=>((seed=seed*16807%2147483647)/2147483647)
 const grad=b.createLinearGradient(0,0,0,144)
 ;['#101739','#373784','#8054bf','#f58299','#ffbf79'].forEach((c,i)=>grad.addColorStop(i/4,c))
 block(0,0,360,192,grad)
 for(let i=0;i<125;i++)block(random()*360|0,random()*90|0,1,1,'#fff9')
 for(let y=-23;y<=23;y++){
  const dx=Math.round(Math.sqrt(529-y*y))
  if(y<4||y%4)block(269-dx,65+y,dx*2,1,y<3?'#fff3b3':'#ffca90')
 }
 for(let i=0;i<25;i++){
  const x=random()*360|0,y=40+Math.floor(random()*60)
  block(x,y,15+(random()*30|0),2,'#f4aff448');block(x+8,y-3,12,3,'#f4aff433')
 }
 for(let i=0;i<2;i++)for(let x=0;x<360;x+=3){
  const y=96+i*12+Math.round(10*Math.sin(x*.05+i*3)+4*Math.sin(x*.17))
  block(x,y,3,144-y,i?'#443678':'#7650a2')
 }
 for(let x=0;x<360;){
  const w=8+(random()*16|0),y=113-((Math.abs(x-180)/180)*random()*74|0)
  block(x,y,w,135-y,'#1c204d');block(x+2,y-3,w-6,3,'#29265d')
  if(random()>.6){block(x+4,y-14,1,12,ink);block(x+4,y-14,1,2,'#ff679d')}
  for(let i=x+2;i<x+w-2;i+=4)for(let j=y+4;j<128;j+=6)
   block(i,j,2,3,random()>.77?'#ffbf92':random()>.68?'#6faffc':'#373974')
  x+=w+1
 }
 block(0,126,360,66,'#131635')
 block(0,126,360,2,'#9374eb')
 for(let y=0;y<64;y++){
  const w=16+2.9*y|0
  block(180-w,128+y,2*w,1,'#282555')
  for(const side of [-1,1])block(180+side*w,128+y,3,1,'#9c87ff')
 }
 for(const y of [132,139,151,169,190])block(0,y,360,1,'#9187ff4a')
 for(const x of [26,78,282,334]){
  const top=x===26||x===334?55:92
  block(x-2,top,5,142-top,ink);block(x,top,1,142-top,'#5564bb')
  block(x-6,top-4,13,17,ink);block(x-4,top-2,9,12,'#ff9358');block(x-2,top,5,8,'#fff5ba')
  block(x-8,top-5,17,2,ink);block(x-4,top-8,9,3,ink)
 }
 for(let i=0;i<400;i++){
  let x=random()*78|0,y=155+(random()*42|0)
  if(i%2)x=360-x
  block(x,y,3,8,['#274a73','#1c325d','#166487','#2f909d'][i%4])
  if(i%9===0)block(x,y,3,3,'#ff93c2')
 }
 function trophy(){
  for(const x of [-14,6]){
   r(x,-13,9,10,ink);r(x+1,-12,7,8,gold);r(x+3,-10,3,4,ink)
  }
  r(-3,-3,7,8,ink);r(-1,-4,3,9,gold)
  r(-8,-17,17,13,ink);r(-6,-5,13,3,ink)
  r(-7,-16,15,11,'#ea8523');r(-6,-15,11,10,gold);r(-4,-5,9,2,gold)
  r(-8,-16,17,2,'#fff6b1');r(-6,-14,2,6,'#fff6b1')
  label('</>',1,-7,5,'#813319')
  r(-7,3,15,5,ink);r(-5,4,11,2,'#d67d24');r(-3,4,7,2,'#fff29c')
 }
 function hero(x,y,size,time,run,wave,type,win){
  g.save();g.translate(x,y);g.scale(size,size)
  const cycle=Math.sin(time*15)*run, bob=Math.round(Math.sin(time*3)*.7-Math.abs(cycle)*2)
  for(const side of [-1,1]){
   const foot=Math.round(-Math.max(0,cycle*side)*5)
   const fx=side*5-3+Math.round(cycle*side*2)
   r(fx,-13,7,12+foot,ink);r(fx+1,-11,5,8+foot,'#333967')
   r(fx-1,-4+foot,9,5,ink);r(fx,-3+foot,7,2,'#5a79f4');r(fx,-1+foot,7,1,light)
  }
  g.translate(0,bob)
  for(const side of [-1,1]){
   if(type>.02)continue
   g.save();g.translate(side*9,-24)
   const lifted=side===1?wave*(2.43+.32*Math.sin(time*6)):0
   g.rotate(-side*(.2+lifted+type*1.08+win*(side===1?2.25:2.04+.28*Math.sin(time*6)))+cycle*.95)
   r(-3,-2,7,14,ink);r(-2,-1,5,9,'#3056c8');r(-2,5,5,2,sky);r(-1,8,4,3,'#ffb77b')
   g.restore()
  }
  r(-10,-27,21,17,ink);r(-9,-26,19,15,'#2344a1');r(-8,-25,17,12,'#3963d7')
  r(-8,-14,17,2,'#142961');r(-6,-26,13,2,sky)
  r(-9,-22,19,7,'#101c4a');label('SAIKO',.5,-17,5.6,light);label('EDU',.5,-11.7,4.6,sky)
  g.save();g.translate(0,-25);g.scale(.36,.36)
  face(g,time,sky,type,win>.2||wave>.35)
  g.restore()
  if(win>0){g.save();g.translate(17,-36-3*win);g.scale(win*.94,win*.94);trophy();star(5,-16,2+Math.round(Math.sin(time*7)),light);g.restore()}
  g.restore()
 }
 function screen(t,phase){
  r(-75,-45,150,90,'#080f27')
  r(-75,-45,150,12,'#293767')
  ;['#ff7899',gold,sky].forEach((c,i)=>r(-70+i*6,-40,3,3,c))
  label('index.html',4,-36,6,light)
  const lines=['<h1>Salom, shahar!</h1>','<span>★</span>','<style>','  span { color: gold; }','</style>']
  let chars=Math.round(37*clamp((phase-2.1)/.89)+45*clamp((phase-3.48)/.52))
  lines.forEach((line,i)=>{
   const row=-21+i*11
   label(i+1,-67,row,6,'#879ac6')
   if(chars>=0){
    const txt=line.slice(0,chars)
    label(txt,-59,row,7,[sky,gold,'#ff99ef','#9df3c3','#ff99ef'][i],'left')
    if(chars<line.length&&t%1<.6)r(-59+txt.length*4.22,row-6,1,7,light)
   }
   chars-=line.length
  })
  r(-75,36,150,9,'#233b68');label('HTML   +   CSS',0,43,5,sky)
  if(phase>4){
   g.save();g.beginPath();g.rect(-75,-45,150,90*smooth(phase-4));g.clip()
   g.drawImage(bg,-75,-45,150,90)
   label('Salom, shahar!',0,-19,11,light)
   label('★',0,11+Math.sin(t*3)*2,27,gold)
   g.restore()
  }
 }
 // In portrait keep the actor, laptop and trophy in the shot. Extend
 // the night sky and pavement instead of stretching the artwork.
 const paint=(time,phase)=>{
  const enter=smooth(phase+1),win=smooth(phase-5),zoom=smooth(phase-3)*(1-win)
  const laptop=smooth(phase-1)*(1-win)
  const x=180-14*win-55*smooth(phase)*(1-win)-43*laptop+Math.sin(time*7)*5*enter*(1-enter)
  const jump=win*16*Math.max(0,Math.sin(time*4))
  g.save()
  const width=canvas.width/2,height=canvas.height/2
  const wide=smooth((phase-1)*2)*(1-smooth((phase-5.7)/.3))
  const field=216+wide*(100+44*zoom)
  const scale=Math.max(width/360,Math.min(width/field,height/192))
  const pad=Math.max(0,height-192*scale)
  const top=Math.round(pad*.67)
  const center=180-8*smooth(phase)*(1-wide)*(1-win)
  if(pad>0){
   const night=g.createLinearGradient(0,0,0,Math.max(1,top))
   night.addColorStop(0,'#050a24');night.addColorStop(1,'#101739')
   r(0,0,width,height,night)
   for(let i=1;i<=60;i++){
    const sx=(i*113)%width,sy=(i*59)%Math.max(top,1)
    if(i%12===0)star(sx,sy,2,sky)
    else r(sx,sy,1,1,i%3?'#fff9':'#91aaff')
   }
   const floor=Math.floor(top+192*scale)-1
   r(0,floor,width,height-floor,'#282555')
   for(let j=0;j<4;j++)r(0,floor+6+j*14,width,1,'#9187ff4a')
  }
  g.translate(Math.min(0,Math.max(width-360*scale,width/2-center*scale)),top)
  g.scale(scale,scale)
  g.translate(180,96);g.scale(1+zoom*1.10,1+zoom*1.10);g.translate(-180-zoom*32,-96-zoom*14)
  g.drawImage(bg,0,0)
  // Moving lamp halos and a comet behind the actor.
  for(const [lx,ly] of [[26,59],[78,96],[282,96],[334,59]]){
   const halo=g.createRadialGradient(lx,ly,1,lx,ly,21+Math.sin(time*3+lx)*2)
   halo.addColorStop(0,'#ffe19388');halo.addColorStop(1,'#ff9f4000')
   r(lx-25,ly-25,50,50,halo)
  }
  const comet=time%5
  if(comet<1.7)for(let j=0;j<13;j++)r(343-comet*200+j*3,comet*52-j,3,1,j<3?light:'#8ffaff66')
  if(phase>0&&phase<2){
   const pop=Math.sin(Math.PI*phase/2)
   g.save();g.translate(218,63+Math.sin(time*3)*3);g.scale(pop,pop)
   r(-28,-22,56,44,ink);r(-26,-20,52,40,sky);r(-24,-18,48,36,'#202551')
   label('★',0,5,24,gold);label('<html>',0,15,7,light)
   g.restore()
  }
  for(let i=0;i<15;i++)star((i*79+12)%358,(i*31+14)%73,Math.sin(time*3+i)>0?2:1,light)
  for(let i=0;i<8;i++){
   const f=(time*.18+i*.125)%1
   for(const d of [-1,1])r(180+d*(12+f*116),128+f*65,2+f*5,1,'#8d8aff')
  }
  const base=mix(131,179,enter),size=mix(.38,3.22,enter)-.55*win-.44*laptop
  r(x-13*size,base-1,26*size,5,'#080f26')
  hero(x,base-jump,size,time,1-smooth((enter-.86)/.14),smooth(phase)*(1-laptop)*(1-win),laptop,win)
  if(laptop>0){
   g.save();g.translate(212+27*(1-laptop),110+12*(1-laptop));g.scale(laptop,laptop)
   const hinge=smooth((laptop-.28)/.72)
   g.save();g.translate(0,51);g.scale(1,.04+.96*hinge);g.translate(0,-51)
   r(-81,-51,162,105,ink);r(-79,-49,158,101,'#425284')
   screen(time,phase)
   g.restore()
   r(-91,51,182,9,ink);r(-89,51,178,5,'#94a4d9');r(-15,51,30,3,'#49517d')
   for(let j=0;j<19;j++)r(-83+j*9,52,7,3,phase>2&&phase<4&&j===Math.floor(time*12)%9?sky:'#435281')
   g.restore()
   // Bend each arm from its shoulder through the elbow to the keyboard.
   for(const d of [1,-1]){
    const typing=phase>2&&phase<4?Math.round(Math.sin(time*19)*d*2):0
    const ax=x+d*9*size,ay=base-jump-23*size
    const bx=ax+(d===1?10:14)*laptop,by=ay+29
    const cx=mix(ax+d*7,d===1?171:139,laptop),cy=mix(ay+28,161+typing,laptop)
    function sleeve(x1,y1,x2,y2,width,color){
     const n=Math.ceil(Math.hypot(x2-x1,y2-y1)/2)||1
     for(let i=0;i<=n;i++)r(mix(x1,x2,i/n)-width/2,mix(y1,y2,i/n)-width/2,width,width,color)
    }
    for(const [size,color] of [[17,ink],[12,'#315acc']]){
     sleeve(ax,ay,bx,by,size,color);sleeve(bx,by,cx,cy,size,color)
    }
    r(cx-11,cy-6,4,12,sky);r(cx-7,cy-6,15,13,ink);r(cx-5,cy-4,11,9,'#ffbf88')
   }
  }
  if(win>0)for(let i=0;i<56;i++){
   const u=(i*.37+time*.51)%1
   r(180+((i*83%343)-171)*win,u*191,2,4,[gold,sky,'#ff7cb8',light][i%4])
  }
  g.restore()
 }
 painters.set(canvas,paint)
 return paint
}

export default function PixelJourney({leave}){
 const canvas=useRef(null),position=useRef(-1)
 const [step,setStep]=useState(0),[moving,setMoving]=useState(true)
 const [caption,setCaption]=useState(0)
 useEffect(()=>{
  const draw=painter(canvas.current)
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
  let swapped=false,settled=false,frame,start=performance.now(),last=-100,from=position.current
  const duration=reduced?0:from===-1?1380:step===3?1650:step===4?1400:1150
  function animate(now){
   if(now-last>=(settled?40:16)||reduced){
    last=now
    const p=duration?clamp((now-start)/duration):1
    position.current=mix(from,step,from===-1?p:smooth(p))
    draw(reduced?1:now/1000,position.current)
    if(!swapped&&p>=.36){swapped=true;setCaption(step)}
    if(!settled&&p===1){settled=true;setMoving(false);if(step===6)rememberIntro()}
   }
   if(!reduced)frame=requestAnimationFrame(animate)
  }
  const node=canvas.current
  function fit(){
   const ratio=matchMedia('(max-width:620px), (max-height:660px)').matches?node.clientHeight/Math.max(1,node.clientWidth):8/15
   const height=Math.max(384,Math.round(720*ratio))
   if(height!==node.height){
    node.height=height
    const ctx=node.getContext('2d')
    ctx.setTransform(2,0,0,2,0,0)
    ctx.imageSmoothingEnabled=false
    draw(reduced?1:performance.now()/1000,position.current)
   }
  }
  const observer=window.ResizeObserver?new ResizeObserver(fit):null
  observer?.observe(node)
  fit()
  animate(start)
  return ()=>{observer?.disconnect();cancelAnimationFrame(frame)}
 },[step])
 function go(to){
  if(moving)return
  if(to===chapters.length){leave();return}
  setMoving(true);setStep(to)
 }
 return <div className="px-story">
  <div className="px-window">
   <canvas ref={canvas} width="720" height="384" role="img" aria-label={['Pikselli dasturchi yugurib kelmoqda','SAIKO EDU kiyimidagi bola qo‘l silkitmoqda','Noutbuk ochilmoqda','Bola HTML kod yozmoqda','Ekranda CSS kodi','Tungi shahar ustida oltin yulduz','Dasturchi kubok bilan sakramoqda'][caption]}/>
  </div>
  <div className="px-caption" aria-live="polite">
   <div key={caption}>
    <small>SAIKO EDU　 /　 0{caption+1} · 07</small>
    <h2 id="sx-title">{chapters[caption][0]}</h2>
    <p>{chapters[caption][1]}</p>
   </div>
  </div>
  <div className="sx-track">{chapters.map((_,i)=><span key={i}>{i<=caption&&<i/>}</span>)}</div>
  <div className="sx-controls">
   {step>0&&<button aria-label="Oldingi" aria-disabled={moving} onClick={()=>go(step-1)}><FiArrowLeft/></button>}
   <button type="button" className="sx-go" aria-disabled={moving} onClick={()=>go(step+1)}>{['Salomlashish','Noutbukni ochish','Kod yozish','CSS qo‘shish','Saytni ochish','Kubokni olish','Boshlash'][caption]} <FiArrowRight/></button>
  </div>
 </div>
}

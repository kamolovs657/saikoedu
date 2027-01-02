import {icons,themes} from './awardIcons.js'
import {signatures} from './signatures.js'

const ink='#0c203a',white='#ffffff',tau=Math.PI*2
const serif='Georgia, "Times New Roman", serif'
const sans='Arial, sans-serif'
const mono='"Courier New", monospace'
function tools(paper,width){
 paper.width=width
 paper.height=Math.round(width*990/1400)
 const c=paper.getContext('2d')
 c.scale(width/1400,paper.height/990)
 const fill=(x,y,w,h,color,r=0)=>{
  c.fillStyle=color
  if(!r)c.fillRect(x,y,w,h)
  else{c.beginPath();c.roundRect(x,y,w,h,r);c.fill()}
 }
 const line=(path,color,w=1)=>{
  c.strokeStyle=color;c.lineWidth=w;c.stroke(new Path2D(path))
 }
 const poly=(path,color)=>{c.fillStyle=color;c.fill(new Path2D(path))}
 const label=(word,x,y,size,color=ink,max=920,weight='bold',font=sans,align='left',space=0)=>{
  c.save();c.textAlign=align;c.fillStyle=color;c.letterSpacing=space+'px'
  c.font=weight+' '+size+'px '+font
  const len=c.measureText(word).width
  if(len>max)c.font=weight+' '+(size*max/len)+'px '+font
  c.fillText(word,x,y,max);c.restore()
 }
 const center=(s,x,y,size,color,max,weight,font,space)=>label(s,x,y,size,color,max,weight,font,'center',space)
 const circle=(x,y,r,color,w=1)=>{
  c.beginPath();c.arc(x,y,r,0,tau);c.strokeStyle=color;c.lineWidth=w;c.stroke()
 }
 const sign=(x,y,color)=>{
  c.save();c.translate(x,y);c.scale(.7,.7);c.lineWidth=3;c.lineCap='round';c.lineJoin='round'
  line(signatures[0],color,3.4);c.restore()
 }
 return {c,fill,line,poly,label,center,circle,sign}
}

function drawMark(g,icon,color,x,y,size){
 const {c,fill,poly,center,circle}=g
 c.save();c.translate(x-size/2,y-size/2);c.scale(size/240,size/240)
 if(icon==='HTML'||icon==='CSS'){
  const html=icon==='HTML'
  poly('M15 3H225L206 213L120 237L34 213Z',html?'#e34f26':'#1550a4')
  poly('M120 20H207L191 199L120 219Z',html?'#f16529':'#159de3')
  if(html){
   poly('M54 46H186L184 72H83L85 99H181L174 176L120 191L66 176L63 136H89L91 156L120 164L150 156L153 125H61Z',white)
  }else{
   poly('M54 46H186L174 176L120 191L66 176L63 137H89L91 156L120 164L150 156L153 125H88L86 99H155L158 72H56Z',white)
  }
  poly('M42 34H120V200H42Z','#0b29511c')
 }else if(icon==='React'){
  c.strokeStyle=color;c.lineWidth=10
  c.translate(120,120)
  for(let i=0;i<3;i++){c.rotate(Math.PI/3);c.beginPath();c.ellipse(0,0,111,42,0,0,tau);c.stroke()}
  circle(0,0,10,color,19)
 }else if(icon==='Windows'){
  for(let i=0;i<4;i++)fill(14+110*(i%2),14+110*Math.floor(i/2),101,101,color)
 }else if(icon==='Figma'){
  for(let i=0;i<5;i++)fill(46+i%2*74,9+Math.floor(i/2)*74,74,74,['#f24e1e','#ff7262','#a259ff','#1abcfe','#0acf83'][i],i===4?[37,0,37,37]:i===3?37:i%2?[0,37,37,0]:[37,0,0,37])
 }else if(['JS','TS','BS','Ai','Ps','Next','W','X','P'].includes(icon)){
  const square=icon==='JS'||icon==='TS'
  fill(8,8,224,224,icon==='Ai'?'#340000':icon==='Ps'?'#001e36':color,square?1:icon==='Next'?112:44)
  center(icon==='BS'?'B':icon==='Next'?'N':icon,square?145:120,square?208:170,square?114:148,icon==='JS'?ink:['Ai','Ps'].includes(icon)?color:white,155,'bold')
 }else{
  c.scale(10,10);c.lineWidth=1.55;c.lineCap='round';c.lineJoin='round';c.strokeStyle=color
  for(const [type,a] of icons[icon]||icons.CodeXml){
   if(type==='path'){c.stroke(new Path2D(a.d));continue}
   c.beginPath()
   if(type==='line'){c.moveTo(+a.x1,+a.y1);c.lineTo(+a.x2,+a.y2)}
   if(type==='circle')c.arc(+a.cx,+a.cy,+a.r,0,tau)
   if(type==='ellipse')c.ellipse(+a.cx,+a.cy,+a.rx,+a.ry,0,0,tau)
   if(type==='rect')c.roundRect(+a.x,+a.y,+a.width,+a.height,+(a.rx||0))
   c.stroke()
  }
 }
 c.restore()
}

export function drawAward(paper,a,qr,logo){
 const demo=!a.section
 const key=a.section||a.course
 const [mark,color,layout]=themes[key]||['CodeXml','#2855bc',0]
 const g=tools(paper,1960)
 const {c,fill,line,poly,label,center,circle,sign}=g
 const bright=['JS','React','Ai','Ps','Figma'].includes(mark)||parseInt(color.slice(1,3),16)>212
 const shade=bright?ink:color
 const left=[1,4].includes(layout)
 const mid=left?211:1189
 const x=left?504:84
 const dark=layout===2||layout===5
 const main=dark?white:ink
 const accent=dark?(bright?color:'#a1ebff'):shade
 const muted=dark?'#c0cfe1':'#4f6073'
 const bg=dark?'#091627':'#fafbff'
 fill(0,0,1400,990,bg)
 if(!dark)fill(0,0,1400,990,color+'08')
 c.save()
 if(left){c.translate(1400,0);c.scale(-1,1)}
 const side=bright&&layout!==2?ink:color
 if(layout===0){
  fill(0,0,1400,13,color)
  poly('M955 0H1400V990H974L1050 481Z',color+'40')
  poly('M1008 0H1400V990H1025L1082 470Z',color)
  poly('M1008 0L1400 0L1400 424Z',ink+'30')
  poly('M1025 990L1400 990L1400 663Z',ink+'35')
  for(let i=0;i<12;i++)line('M'+(910+i*13)+' 0l110 460 -108 548',color+'4a',1.4)
 }else if(layout===1){
  poly('M970 -10Q1100 245 971 470T999 1010H1410V-10Z',side)
  for(let i=0;i<38;i++)line('M'+(975+i*5)+' -12q200 239 30 486t32 548',i<10?color+'55':'#ffffff55',1.15)
  fill(1380,0,20,990,color)
 }else if(layout===2){
  fill(975,0,425,990,color)
  for(let i=0;i<11;i++)for(let j=0;j<24;j++)fill(991+i*40,20+j*42,5,5,ink+'45')
  for(let i=0;i<7;i++)fill(70+28*i,186,17,6,color)
  for(let i=0;i<7;i++)fill(900+i*14,0,6,112-i*12,color)
 }else if(layout===3){
  fill(0,0,1400,20,side)
  fill(993,74,389,845,side,190)
  for(let i=0;i<18;i++)circle(1190,321,156+i*6,i<7?'#ffffff41':color+'3d',1.3)
  fill(0,970,1400,20,color)
 }else if(layout===4){
  fill(969,0,431,990,side)
  for(let i=0;i<13;i++){
   const y=30+i*80
   line('M920 '+y+'h38l50 -50h380',i%2?color+'88':'#ffffff55',2)
   circle(920,y,4,color,2)
  }
  for(let j=0;j<6;j++)fill(1360,74+142*j,12,88,white)
 }else{
  for(let i=0;i<42;i++)line('M'+(904+i*10)+' -10 Q'+(1510-i*6)+' 800 839 1020',color+'bb',1.4)
  fill(995,60,384,870,side,36)
  fill(0,0,1400,12,color)
 }
 c.restore()
 const plate=layout===0?268:282
 const iy=demo?395:309
 if(layout===2||layout===4)fill(mid-plate/2,iy-plate/2,plate,plate,white,25)
 else fill(mid-plate/2,iy-plate/2,plate,plate,white,plate/2)
 drawMark(g,mark,color,mid,iy,layout===0?190:201)
 const fg=layout===2&&bright?ink:white
 const code=demo?'SINOV':key.replaceAll('-',' / ')
 fill(mid-156,iy+167,312,60,layout===2&&bright?'#ffffffcc':ink,10)
 center(code,mid,iy+207,23,layout===2&&bright?ink:white,284,'bold',mono,1)
 if(!demo){
  fill(mid-109,636,218,218,white,15)
  c.drawImage(qr,mid-99,646,198,198)
  center(a.sample?'NAMUNA':'QR  ·  TEKSHIRISH',mid,891,17,fg,280,'bold',sans,2)
 }else{
  for(let n=0;n<3;n++){
   const cx=mid-85+n*85
   circle(cx,736,29,fg,2)
   line('M'+(cx-12)+' 737l8 8 17 -19',fg,4)
  }
  center('3 / 3',mid,828,34,fg,230,'bold',mono)
 }
 if(logo)c.drawImage(logo,x,72,55,55)
 label('SAIKO EDU',x+(logo?72:0),112,33,main,284,'bold',sans,'left',2)
 label(demo?'BEPUL SINOV':'BO‘LIM  /  100%',x+540,109,18,accent,250,'bold',mono,'left',2)
 fill(x,159,795,1,muted+'66')
 label(demo?'DEMO SERTIFIKAT':'TASHAKKURNOMA',x,287,84,main,788,'bold',layout===3?serif:sans,'left',1)
 label(demo?'Uch kunlik sinov darslari':a.program,x,347,31,accent,786,'bold',sans)
 label(a.name,x,493,73,main,794,'italic',serif)
 fill(x,523,790,2,color)
 label(a.title,x,610,48,accent,792,'bold',sans)
 label(demo?'Uchala mashqni bajarib, barcha testlardan o‘tdingiz.':'Ushbu bo‘limni muvaffaqiyatli yakunlaganingiz uchun',x,669,27,muted,792,'normal')
 label(demo?'Bu namuna to‘liq kursni bitirganlikni tasdiqlamaydi.':'sizga tashakkur bildiramiz.',x,710,27,muted,792,'normal')
 sign(x,780,dark?'#c5e4ff':'#143779')
 fill(x,858,278,1,muted)
 label('S. Kamolov',x,897,24,main)
 label('SAIKO EDU asoschisi',x,928,18,muted,370,'normal')
 label(a.date,x+421,854,25,main,370)
 label(demo?'DEMO  /  '+key.toUpperCase():a.serial,x+421,895,21,muted,365,'bold',mono)
}

export function drawDiploma(paper,a,qr,medal){
 const {c,fill,line,poly,label,center,circle,sign}=tools(paper,3508)
 const night='#07192e',gold='#aa7626',paperWhite='#fffdf5'
 function gradient(y,stops){
  const gr=c.createLinearGradient(0,0,0,y)
  stops.forEach((s,i)=>gr.addColorStop(i/(stops.length-1),s))
  return gr
 }
 const metal=gradient(990,['#986021','#fff0ac','#b18337','#f8d780','#976323','#ffe298','#926128'])
 fill(0,0,1400,990,night)
 for(let k=0;k<2;k++){
  c.save()
  if(k){c.translate(1400,990);c.rotate(Math.PI)}
  for(let i=0;i<36;i++){
   line('M-80 '+(85+i*12)+'Q'+(166+i*4)+' '+(134-i*5)+' '+(432+i*18)+' -40','#eccb814f',.75)
   line('M'+(1340+i*6)+' -60Q'+(1100+i*9)+' '+(84+i*4)+' 1440 '+(134+i*11),'#f3d99077',.85)
  }
  c.restore()
 }
 for(let b of [17,23,57]){
  c.strokeStyle=metal;c.lineWidth=b===23?2:.9;c.strokeRect(b,b,1400-b*2,990-b*2)
 }
 const outline='M156 69H1244Q1244 156 1331 156V834Q1244 834 1244 921H156Q156 834 69 834V156Q156 156 156 69Z'
 poly(outline,paperWhite);line(outline,metal,6)
 line('M168 83H1232Q1232 168 1317 168V822Q1232 822 1232 907H168Q168 822 83 822V168Q168 168 168 83Z','#baa068',1.1)
 for(const x of [97,1303])for(const y of [97,893]){
  c.save();c.translate(x,y)
  for(let j=0;j<16;j++){c.rotate(Math.PI/8);line('M0 -34 Q14 0 0 34 Q-14 0 0 -34','#ebc878',.78)}
  c.restore()
 }
 for(let i=0;i<25;i++){
  line('M90 '+(270+i*14)+' Q'+(200+i*9)+' 440 90 '+(630+i*5),'#a7803024',.85)
  line('M1310 '+(270+i*14)+' Q'+(1200-i*9)+' 440 1310 '+(630+i*5),'#a7803024',.85)
 }
 center('S A I K O   E D U',700,152,30,night,580,'bold',sans,4)
 center('DIPLOM',700,300,139,night,910,'normal',serif,10)
 center('KURSNI MUVAFFAQIYATLI BITIRGANLIK UCHUN',700,351,20,'#8a611d',1000,'bold',sans,4)
 for(const x of [285,730])fill(x,389,385,1,gold)
 poly('M700 380l10 10 -10 10 -10 -10Z',gold)
 center(a.name,700,492,87,'#0c3056',1015,'italic',serif)
 center(a.title,700,572,43,'#855815',1000,'bold',serif)
 center('O‘quv dasturining barcha bo‘limlarini yakunladi, imtihondan o‘tdi',700,624,25,ink,970,'normal')
 center('va bitiruv loyihasi ustoz tomonidan tasdiqlandi.',700,659,25,ink,980,'normal')
 sign(184,721,'#103265')
 fill(177,795,303,1,gold)
 center('Saidbek Kamolov',329,830,23,night,320)
 center('SAIKO EDU asoschisi',329,862,18,ink,330,'normal')
 c.save();c.translate(700,791)
 for(let i=0;i<64;i++){c.rotate(Math.PI/32);c.beginPath();c.ellipse(0,0,118,79,0,0,tau);c.strokeStyle='#b98531';c.lineWidth=.8;c.stroke()}
 if(medal){
  c.beginPath();c.arc(0,0,98,0,tau);c.clip();c.drawImage(medal,-103,-103,206,206)
 }else{circle(0,0,87,gold,3);center('SE',0,18,60,night,138,'bold',serif)}
 c.restore()
 c.drawImage(qr,1071,697,150,150)
 center(a.sample?'NAMUNA':'TEKSHIRISH',1146,866,14,night,178,'bold',sans,2)
 label('BERILGAN SANA',851,739,14,gold,216,'bold',sans,'left',2)
 label(a.date,851,773,24,night,194)
 label('DIPLOM ID',851,817,14,gold,199,'bold',sans,'left',2)
 label(a.serial,851,850,17,night,212,'bold',mono)
 if(a.sample)center('N A M U N A',700,959,16,'#ffe397',440,'bold',sans,4)
}

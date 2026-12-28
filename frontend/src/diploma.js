import QRCode from 'qrcode'
import {signatures} from './signatures'

export const address=id=>'https://saikoedu.vercel.app/verify/'+id
async function paintSection(paper,a){
 paper.width=1680;paper.height=1188
 paper.dataset.mini="1";paper.dataset.title=a.title
 const x=paper.getContext('2d')
 const rect=(color,l,t,w,h)=>{x.fillStyle=color;x.fillRect(l,t,w,h)}
 const ink='#0e2142',blue='#154cd3'
 const text=(s,left,top,size,max,color=ink,weight=600)=>{
  while(size>18){x.font=weight+' '+size+'px Arial, sans-serif';if(x.measureText(s).width<=max)break;size--}
  x.fillStyle=color;x.fillText(s,left,top,max)
 }
 rect(ink,0,0,1680,1188);rect('#f6faff',28,28,1624,1132)
 rect(blue,28,28,1624,18)
 const logo=new Image();logo.src='/saiko.png';await logo.decode()
 x.drawImage(logo,108,108,94,94)
 text('SAIKO EDU',228,174,55,470,ink,800)
 text('BO‘LIM SERTIFIKATI',1000,170,45,580,blue)
 rect('#d3e2f7',108,250,1460,3)
 text(a.name,108,405,100,1460,ink,700)
 text('quyidagi bo‘limni muvaffaqiyatli yakunladi',108,478,40,1450,'#415978',400)
 text(a.title,108,610,68,1450,blue,700)
 rect('#e1edff',108,694,1080,222)
 text(a.program+' · '+String(a.percent).replace('.',',')+'%',145,768,46,980)
 rect('#b9cef3',145,808,990,16);rect(blue,145,808,990*a.completed/a.total,16)
 text('Berilgan sanada '+a.total+' darsdan '+a.completed+' tasi tugallangan',145,879,32,995,ink,400)
 const qr=await QRCode.toCanvas(address(a.serial),{width:306,margin:4})
 x.drawImage(qr,1262,693)
 text('QR orqali tekshiring',1283,1035,28,300)
 text(a.date+'    /    '+a.serial,108,1026,35,1090)
 text('saikoedu.vercel.app/verify',108,1090,29,900,blue)
}

export async function paint(paper,a){
 if(a.section)return paintSection(paper,a)
 if(a.founder)paper.dataset.title='Founder Recognition'
 if(a.sample)paper.dataset.title='Sample Certificate'
 paper.width=3508;paper.height=2480
 const x=paper.getContext('2d')
 x.scale(3508/1400,2480/990)
 const navy='#0b2451',gold='#ab792e',blue='#1744ae',ink='#445877'
 const grad=(x1,y1,x2,y2,colors)=>{
  const g=x.createLinearGradient(x1,y1,x2,y2)
  colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));return g
 }
 function rect(l,t,w,h,c){x.fillStyle=c;x.fillRect(l,t,w,h)}
 function stroke(path,c,w=1){x.strokeStyle=c;x.lineWidth=w;x.stroke(new Path2D(path))}
 function text(s,l,t,size,c=navy,font='600',face='Arial, sans-serif',max=900,space=0){
  x.fillStyle=c;x.font=font+' '+size+'px '+face;x.letterSpacing=space+'px';x.fillText(s,l,t,max)
 }
 const metallic=grad(0,0,200,990,['#9e6b24','#f4d986','#aa772a','#fce8a8','#a77628'])
 rect(0,0,1400,990,'#fffefa')
 rect(1070,0,330,990,grad(1070,0,1400,990,['#061630','#133e86','#051831']))
 rect(1063,0,7,990,metallic)
 x.save();x.beginPath();x.rect(1070,0,330,990);x.clip()
 for(let i=0;i<96;i++){
  stroke('M'+(1030+5*i)+' -40 Q'+(1470-4*i)+' 220 '+(1320-3*i)+' 440 T'+(1240+4*i)+' 1100','#d9edff2b',.85)
 }
 x.restore()
 for(let n=0;n<24;n++)stroke('M0 '+(510+n*7)+' Q140 '+(875+n*8)+' 550 840 T1063 '+(650+n*7),'#204b9809',1)
 x.strokeStyle=metallic;x.lineWidth=1.7;x.strokeRect(24,24,1352,942)
 const logo=new Image();logo.src='/saiko.png'
 await logo.decode()
 x.drawImage(logo,89,80,69,69)
 text('SAIKO EDU',177,125,32,navy,'bold','Arial',330,2.5)
 text(a.founder?'FOUNDER   /   SAIKO EDU':a.sample?'NAMUNA   /   SAMPLE':'ACADEMIC RECORD',752,118,15,gold,'bold','Arial',258,2.4)
 text('CERTIFICATE',86,294,110,navy,'normal','Georgia, serif',900,3)
 text(a.founder?'OF RECOGNITION':'OF COMPLETION',93,351,32,gold,'600','Arial',880,10)
 rect(94,399,85,4,gold)
 text('This certificate is awarded to',93,461,25,ink,'normal')
 const name=a.name.trim()
 let size=73
 while(size>25){x.font='italic '+size+'px Georgia, serif';if(x.measureText(name).width<900)break;size--}
 text(name,89,550,size,blue,'italic','Georgia, serif',910)
 rect(94,573,885,1,'#bfcde0')
 if(a.founder){
  text('in recognition of the creation and leadership of',93,631,24,ink,'normal')
  text('SAIKO EDU',91,690,48,navy,'bold','Georgia, serif',904)
  text('an online academy for technology and digital skills.',93,736,24,ink,'normal')
 }else if(a.allPrograms){
  text('for completion of all eight SAIKO EDU programs',93,630,33,navy,'bold','Georgia, serif')
  text('Web Development  •  Python  •  Graphic Design  •  Computer Literacy',93,685,24,ink,'normal')
  text('Backend Development  •  Blender 3D  •  Cybersecurity  •  Kali Linux',93,725,24,ink,'normal')
 }else{
 text('for successfully completing all modules of',93,631,24,ink,'normal')
 text(a.title+' — Full Course',91,690,43,navy,'bold','Georgia, serif',904)
 text('and passing the final examination and project review.',93,736,24,ink,'normal')
 }
 x.save();x.translate(84,777);x.scale(.73,.73);x.lineJoin='round';x.lineCap='round'
 stroke(signatures[0],'#123988',2.6);x.restore()
 rect(94,864,298,1,gold)
 text('Saidbek Kamolov',94,896,23)
 text('Founder & CEO',94,926,18,ink,'normal')
 text('ISSUE DATE',456,850,14,gold,'bold','Arial',145,2)
 text(a.date,456,896,22)
 text('CERTIFICATE ID',663,850,14,gold,'bold','Arial',315,2)
 text(a.serial,663,896,21,navy,'600','monospace',320)
 const light='#f5d490'
 x.save();x.translate(1234,271)
 for(let i=0;i<90;i++){x.rotate(Math.PI/45);x.strokeStyle=light;x.lineWidth=.9;x.beginPath();x.ellipse(0,0,118,91,0,0,Math.PI*2);x.stroke()}
 x.beginPath();x.arc(0,0,93,0,Math.PI*2);x.fillStyle='#0c2350';x.fill()
 for(const r of [87,66]){x.lineWidth=1.5;x.beginPath();x.arc(0,0,r,0,7);x.stroke()}
 x.textAlign='center'
 const ring='SAIKO EDU  ✦  SAIKO EDU  ✦  '
 for(let i=0;i<ring.length;i++){x.save();x.rotate(i*2*Math.PI/ring.length-1);text(ring[i],0,-71,15,light);x.restore()}
 text('SE',0,19,59,light,'normal','Georgia,serif')
 x.restore()
 const qr=await QRCode.toCanvas(address(a.serial),{margin:4,width:620,errorCorrectionLevel:'M',color:{dark:'#081b3c',light:'#ffffff'}})
 x.drawImage(qr,1127,585,214,214)
 x.textAlign='center'
 text('SCAN TO VERIFY',1234,843,16,light,'bold','Arial',238,2)
 text('saikoedu.vercel.app/verify',1234,879,17,'white','normal','Arial',252)
}
export async function pdfBytes(canvas){
 const {PDFDocument}=await import('pdf-lib')
 const doc=await PDFDocument.create()
 doc.setTitle('SAIKO EDU — '+(canvas.dataset.title||'Certificate of Completion'))
 const img=await doc.embedJpg(canvas.toDataURL('image/jpeg',.97))
 const page=doc.addPage(canvas.dataset.mini?[595.28,420.94]:[841.89,595.28])
 page.drawImage(img,{x:0,y:0,width:page.getWidth(),height:page.getHeight()})
 return doc.save()
}

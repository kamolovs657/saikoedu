// Draw on a 64-unit grid. The neck is the local origin.
export function face(g,t,accent,look=0,smile=false){
 const ink='#0a1029',skin='#ffcb98',shade='#e88c6f',blue='#2e3767'
 const box=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)}
 function shape(c,...pts){
  g.fillStyle=c;g.beginPath();g.moveTo(pts[0],pts[1])
  for(let i=2;i<pts.length;i+=2)g.lineTo(pts[i],pts[i+1])
  g.closePath();g.fill()
 }
 g.save();g.translate(0,Math.sin(t*2)*.6);g.rotate(.023*Math.sin(t*2.6)+.035*look)
 shape(ink,-26,-39,23,-39,23,-12,16,-5,8,0,-9,0,-23,-10)
 shape(shade,-22,-38,21,-38,21,-13,14,-6,7,-3,-7,-3,-20,-11)
 shape(skin,-17,-32,19,-35,21,-15,15,-8,7,-5,-4,-5,-15,-11)
 // Spiky hair, cool rim light, warm reflected highlights.
 shape(ink,-26,-15,-30,-24,-28,-31,-33,-30,-27,-42,-30,-45,-19,-47,-21,-53,-10,-52,-4,-59,3,-55,13,-58,12,-53,23,-51,21,-47,30,-39,26,-37,28,-29,23,-19,19,-30,13,-34,7,-29,8,-35,-4,-29,-6,-34,-15,-28,-19,-19)
 shape(blue,-26,-32,-22,-42,-15,-45,-15,-49,-6,-48,-2,-55,5,-51,10,-54,8,-49,18,-48,17,-44,25,-39,17,-39,9,-44,11,-41,2,-43,-8,-37,-9,-41,-17,-37,-22,-28)
 shape('#485796',-23,-41,-13,-46,-7,-45,-2,-52,4,-50,-4,-47,-7,-42,-13,-43)
 shape(accent,9,-49,19,-47,17,-45,24,-41,19,-42,14,-45)
 shape('#202549',-16,-34,-7,-39,-6,-35,5,-42,2,-37,12,-40,8,-36,-3,-32,-6,-36)
 for(const d of [-1,1]){
  const x=d<0?-19:3
  box(x,-29,14,2,'#663442')
  box(x-2,-26,20,12,ink);box(x,-27,16,15,ink)
  box(x+1,-24,14,9,'#fff0c9')
  const i=x+5+Math.round(look*2)
  if(t%3.4<.16)box(x+3,-19,10,2,ink)
  else{
   box(i,-24,7,9,ink);box(i+1,-20,5,4,'#255989');box(i+2,-17,3,1,accent)
   box(i+1,-23,2,3,'#fff');box(i+5,-20,1,1,'#fff')
  }
  shape('#bcfaff66',x+1,-24,x+6,-24,x+1,-18)
  box(x+3,-13,10,1,'#4b6098');box(x+3,-11,6,2,'#f28d78')
  const ear=d<0?-30:21
  box(ear,-32,10,19,ink);box(ear+2,-34,6,23,ink)
  box(ear+1,-30,8,16,blue);box(ear+2,-29,6,12,accent);box(ear+3,-27,4,9,'#1e3769');box(ear+4,-25,2,5,accent)
 }
 box(-2,-25,5,3,ink);box(0,-17,2,3,shade)
 box(-3,-9,8,2,'#85394c')
 if(smile){box(-4,-10,10,2,'#fff');box(-2,-8,6,2,'#d85767')}
 box(-27,-15,2,7,ink);box(-26,-9,14,2,ink);box(-14,-10,6,4,blue);box(-10,-9,2,2,accent)
 g.restore()
}

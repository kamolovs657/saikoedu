import {useId} from 'react'
import './frame.css'

const palettes=[
 ['#c8fcff','#38dafa','#2751ba'],['#ffe2b9','#ff4958','#9e104f'],
 ['#ebffbc','#3be9ae','#016975'],['#ffddff','#ce77ff','#5030cb'],
 ['#fffbd0','#ffcb51','#b4481c']
]
// Each motif is drawn above the portrait and repeated around its edge.
const motifs=[
 [3,'M-33 -37 Q-10 -64 27 -49 Q0 -52 -18 -41Z M0 -59l5 5 -5 5 -5 -5Z'],
 [8,'M-7 -46 L0 -63 7 -46 0 -42Z M-14 -49l3 -9 4 10 -4 4Z'],
 [1,'M-24 -42l-4 -17 15 9 4 -10 4 8 5 -12 6 12 5 -8 4 10 14 -9 -5 17 Q0 -52 -24 -42Z M0 -56l4 6 -4 6 -4 -6Z'],
 [2,'M0 -44Q-24 -45 -43 -58L-32 -44 -43 -47 -27 -34 -33 -35 -24 -30Z M0 -44Q24 -45 43 -58L32 -44 43 -47 27 -34 33 -35 24 -30Z'],
 [9,'M-11 -47Q-14 -55 -3 -61Q-7 -54 -2 -52Q6 -56 6 -63Q16 -51 5 -44L2 -51 -3 -43Z'],
 [6,'M0 -46Q-20 -40 -23 -52Q-11 -57 0 -46Q-12 -61 0 -62Q11 -61 0 -46Q10 -56 21 -51Q16 -42 0 -46Z'],
 [5,'M-27 -39L3 -59 -2 -51 24 -56 -6 -39 0 -47Z'],
 [2,'M-29 -36Q-52 -37 -52 -59L-38 -46 -15 -52 0 -43 15 -52 38 -46 52 -59Q52 -37 29 -36L12 -43 0 -38 -12 -43Z M0 -63L8 -53 0 -46 -8 -53Z'],
 [5,'M0 -63L3 -54 13 -51 3 -48 0 -40 -3 -48 -13 -51 -3 -54Z M19 -55l2 4 4 2 -4 1 -2 5 -1 -5 -5 -1 5 -2Z'],
 [4,'M-36 -32Q-25 -58 7 -51L-2 -63 20 -48 35 -47 26 -35 14 -38 23 -44 4 -43 -3 -48 -12 -42 -23 -44Z'],
 [4,'M-33 -35L-23 -48 -9 -48 -4 -54 23 -54 34 -35 21 -42 9 -42 4 -47 -4 -47 -8 -43 -21 -43Z M-20 -54h7v3h-7Z'],
 [4,'M0 -63L8 -48 20 -44 7 -43 0 -36 -7 -43 -20 -44 -8 -48Z M-24 -42l-3 -8 9 5Z']
]
export default function Frame({id,compact=false}){
 const uid=useId().replace(/[^a-z0-9]/gi,'')
 const [shape,tone]=id.slice(1).split('-')
 if(!motifs[shape]||!palettes[tone])return null
 const [count,path]=motifs[shape], [light,mid,deep]=palettes[tone]
 const paint='url(#metal'+uid+')'
 return <svg className="saiko-frame" data-compact={compact} data-shape={shape} viewBox="-64 -64 128 128" aria-hidden="true">
  <defs>
   <linearGradient id={'metal'+uid} x1="0" y1="0" x2=".35" y2="1">
    {[light,mid,deep,light,mid,deep].map((c,i)=><stop key={i} offset={i/5} stopColor={c}/>)}
   </linearGradient>
   <path id={'crest'+uid} d={path}/>
  </defs>
  <g fill="none">
   <circle r="46" stroke="#0c1427" strokeWidth="7"/>
   <circle r="46" stroke={paint} strokeWidth="5"/>
   <circle r="43" stroke={light} strokeWidth=".85"/>
   <circle className="sf-dash" r="50" stroke={mid} strokeWidth="1.5" strokeDasharray={shape%2?'20 4 3 4':'2 4'}/>
  </g>
  <g className="sf-crest" fill={paint} stroke={light} strokeWidth=".65" strokeLinejoin="round">
   {Array.from({length:count},(_,i)=><use href={'#crest'+uid} key={i} transform={'rotate('+i*360/count+')'}/>)}
  </g>
  <g className="sf-sparks" fill={light}>
   {[28,132,218,308].map(a=><path key={a} transform={'rotate('+a+')'} d="M0 -57L1 -51 6 -50 1 -49 0 -43 -1 -49 -6 -50 -1 -51Z"/>)}
  </g>
 </svg>
}

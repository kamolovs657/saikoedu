// All dates roll over at midnight in Uzbekistan. Fixed dates repeat each year.
// Admin-entered Gregorian dates reflect the announced local holidays.
let officialEids = {}
export function override(dates){officialEids=dates}
const fixed = {
 '01-14':['shield','Vatan himoyachilari kuni','★','#9ce5cf'],
 '03-08':['bloom','Xotin-qizlar bayrami','✿','#ff9cca'],
 '03-21':['spring','Navro‘z muborak!','🌱','#66ebc5'],
 '05-09':['memory','Xotira va qadrlash kuni','🕯','#e7d2aa'],
 '06-01':['joy','Bolalarni himoya qilish kuni','☆','#ffd675'],
 '06-30':['youth','Yoshlar kuni','⚡','#9dc1ff'],
 '07-02':['crest','Davlat gerbi kuni','☀','#ffda82'],
 '10-21':['language','O‘zbek tili bayrami','Aa','#9cddff'],
 '12-10':['anthem','Davlat madhiyasi kuni','♫','#ffe89d'],
 '09-01':['freedom','Mustaqillik bayrami','✦','#58e6c3'],
 '10-01':['teacher','Ustoz va murabbiylar kuni','✎','#f6c37a'],
 '11-18':['flag','Davlat bayrog‘i kuni','🇺🇿','#5bdadb'],
 '12-08':['law','Konstitutsiya kuni','⚖','#aac8ff']
}
function parts(date,calendar){
 const fields=new Intl.DateTimeFormat('en-US',{timeZone:'Asia/Tashkent',calendar,year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(date)
 return Object.fromEntries(fields.map(({type,value})=>[type,value]))
}
export function occasion(date=new Date()){
 const {year,month,day}=parts(date,'gregory')
 const md=month+'-'+day
 
 const eid=officialEids[year+"-"+md]
 if(eid)return ['eid',eid+' hayiti muborak!','☾','#ffd27e']
 if(fixed[md])return fixed[md]
 if(md>='12-15'||md<='01-07')return ['winter','Yangi yil muborak!','❄','#83e4ff']
 if(month>="06"&&month<="08")return ["summer","Yozgi ta’lim mavsumi","☀","#ffcf73"]
 if(month>="09"&&month<="11")return ["autumn","Kuzgi ta’lim mavsumi","✦","#ffad72"]
 return ['normal','','','#91baff']
}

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
const tashkent=new Intl.DateTimeFormat('en-US',{timeZone:'Asia/Tashkent',year:'numeric',month:'2-digit',day:'2-digit'})
export function festivalDay(date=new Date()){
 const {year,month,day}=Object.fromEntries(tashkent.formatToParts(date).map(({type,value})=>[type,value]))
 const md=month+'-'+day, today=year+'-'+md
 const season=month==='12'||month<='02'?'winter':month<='05'?'spring':month<='08'?'summer':'autumn'
 const themes={
  winter:['winter','Qish mavsumi','❄','#83e4ff'],
  spring:['spring','Bahor mavsumi','✿','#66ebc5'],
  summer:['summer','Yozgi ta’lim mavsumi','☀','#ffcf73'],
  autumn:['autumn','Kuzgi ta’lim mavsumi','✦','#ffad72']
 }
 const dates={...fixed,'01-01':['winter','Yangi yil','✦','#83e4ff']}
 const calendar={}
 for(const [key,event] of Object.entries(dates))calendar[year+'-'+key]=event
 calendar[(Number(year)+1)+'-01-01']=dates['01-01']
 for(const [key,label] of Object.entries(officialEids)){
  if(label && /^\d{4}-\d{2}-\d{2}$/.test(key))calendar[key]=['eid',label+' hayiti','☾','#ffd27e']
 }
 const target=Object.keys(calendar).filter(key=>key>=today).sort()[0]
 const [kind,title,mark,color]=calendar[target]
 const theme=calendar[today]||themes[season]
 const days=(Date.parse(target)-Date.parse(today))/86400000
 const label=title.replace(' muborak!','')
 return {today,season,theme,days,mark,color,label,target,
  greeting:kind==='eid'||target.endsWith('01-01')||target.endsWith('03-21')?label+' muborak!':'Bugun — '+label,
  newYear:md<='01-07'?year:null}
}
export function occasion(date){return festivalDay(date).theme}

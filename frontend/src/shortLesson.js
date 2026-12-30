import examples from './shortExamples.json' with {type:'json'}
import notes from './codeNotes.json' with {type:'json'}

// Keep the source text intact. Select complete sentences and complete code blocks.
const clean = s => String(s ?? '').replace(/\s+/g,' ').replace(/([^.]|^)\.{2}(?=\s|$)/g,'$1.').trim()
function first(text) {
  const value=clean(text)
  const end=value.search(/[.!]\s+(?=[0-9A-Za-z‘“«])/u)
  return end<0 ? value : value.slice(0,end+1)
}
const intros = {
 'WEB-CSS-010':'px qat’iy o‘lchov beradi. rem ildizdagi shriftga, % esa berilgan o‘lchamning asosiga bog‘liq.',
 'WEB-JS-018':'Shartli operator ikki qiymatdan birini tanlaydi.',
 'WEB-JS-051':'... belgisi qiymatlarni yoyish yoki yig‘ish uchun ishlatiladi.',
 'WEB-BACKEND-026':'Manzilda ? dan keyin yozilgan qiymatlar req.query orqali olinadi.',
 'WEB-TS-013':'Maydon nomidan keyin ? yozilsa, uni bermaslik mumkin.',
 'DOCKER-2-002':'COPY loyiha faylini Docker tasviriga ko‘chiradi.',
 'AI-1-004':'Neyron har bir sonni o‘z vazniga ko‘paytiradi. ReLU manfiy natijani nolga aylantiradi.',
 'AI-2-001':'Prompt — yordamchiga bergan topshirig‘ingiz. Vaqt va natijani aniq ayting.',
 'AI-2-002':'Yaxshi promptda vazifa, kim uchunligi, cheklov va javob shakli aniq bo‘ladi.',
 'AI-3-004':'Bir kadrda bitta asosiy harakat ko‘rsating. Keyin kamera qayerga siljishini yozing.',
 'WEB-JS-014':'Mantiqiy operatorlar bir nechta shartni birga tekshirishga yordam beradi.',
 'WEB-HTML-014':'Rasmni sahifaga qo‘shish uchun img tegi ishlatiladi.',
 'WEB-REACT-038':'Avval foydalanuvchining kimligi, keyin qaysi amallarga ruxsati borligi tekshiriladi.',
 'WEB-HTML-001':'HTML brauzerga qaysi matn sarlavha, qaysi biri paragraf ekanini bildiradi.',
 'WEB-HTML-002':'HTML sahifa ikki asosiy qismdan tuziladi — head va body.',
 'WEB-HTML-003':'HTML hujjatini <!doctype html> bilan boshlang.',
 'WEB-HTML-004':'Sahifa nomi va matn kodlash usuli head ichiga yoziladi.',
 'WEB-HTML-005':'Atribut elementga qo‘shimcha ma’lumot beradi.',
 'WEB-HTML-008':'Yangi qator uchun <br>, mavzularni ajratish uchun <hr> ishlating.',
 'WEB-HTML-012':'Havola bosilganda boshqa sahifaga o‘tasiz.',
 'WEB-CSS-001':'CSS sahifadagi matn, rang va joylashuvni boshqaradi.',
 'WEB-JS-001':'JavaScript sahifada hisoblash, tugmani boshqarish va matnni o‘zgartirishga yordam beradi.',
 'PY-BASIC-001':'Python dasturida natijani ko‘rish uchun print() ishlating.',
 'PY-LOGIC-003':'if shart rost bo‘lganda ichidagi kodni bajaradi.'
}

function snippet(id, raw) {
  if (!id.startsWith('WEB-CSS-')) return raw
  const style=raw.match(/<style[^>]*>([\s\S]*?)<\/style>/i)?.[1].trim()
  const body=raw.match(/<body[^>]*>([\s\S]*?)<\/body>/i)?.[1].trim()
  if (!style || !body) return raw
  return '<style>\n'+style+'\n</style>\n'+body
}
export function shortLesson(id, content=[]) {
  if (!Array.isArray(content) || !content.length) return null
  const groups = new Map()
  let section=[]
  const blocks=content.filter(b=>b && typeof b.text==='string' && b.text.trim())
  for (const block of blocks) {
    if(block.type==='heading') {
      section=[]
      groups.set(clean(block.text),section)
    } else section.push(block.text.trim())
  }
  const [theory,step] = groups.get('Nazariya') || groups.get('Nazariya va asosiy atamalar') || groups.get('Asosiy tushuncha') || []
  const english=groups.get('Misol va tarjima')?.[0]
  if(english && english.includes(' — ')) {
    const [sentence,...rest]=english.split(' — ')
    return {intro:sentence,example:rest.join(' — '),label:'Tarjimasi'}
  }
  const at=blocks.findIndex(b=>b.type==='code')
  const base=theory || blocks.find(b=>b.type!=='heading' && b.type!=='code')?.text
  if (!base && at<0) return null
  const seeded=Boolean(theory)
  const intro=(seeded && intros[id]) || first(base?.replace(/^.*?mavzusida asosiy tushunchalar:\s*/i,''))
  const custom=seeded && examples[id]
  if (custom) return {intro,code:custom[0],explain:custom[1]}
  if(at>=0){
    const code=snippet(id,blocks[at].text.trim())
    const after=n=>blocks[at+n] && !['code','heading'].includes(blocks[at+n].type) ? blocks[at+n].text.trim() : ''
    let explain=(seeded && notes[id]) || after(1)
    if(id.startsWith('CL-EXCEL-')) explain=explain.replace(theory || '', '').trim()
    if (/^(HTML qismi|Birinchi namuna|Namuna |Koddagi ifoda|\[')/i.test(explain)) explain=step || ''
    if (/^(Namuna tahlili|Natijani tekshirish|Professional qo‘llash)/i.test(explain)) explain=''
    explain=explain.replace(/^Namuna:\s*/,'')
    if (explain===theory || explain===after(2)) explain=''
    if (explain.length>160) explain=first(explain)
    if(explain===intro) explain=''
    return {intro,code,explain,result:after(2)}
  }
  let example=groups.get('Misollar')?.[0] || groups.get('Amaliy misol va mustaqil mashq')?.[0] || groups.get('Mustaqil mashq')?.[0]
  if (/^Amalni bajarish tartibi:/i.test(step||'')) {
    example=step.replace(/^Amalni bajarish tartibi:\s*/i,'').replace(/^1\)\s*/,'').replace(/\.*\s+\d+\)\s+/g,' → ')
  } else if (example?.includes(': '+intro) && step) example=step
  if (!example && !seeded) {
    if (blocks.length<=2 && clean(base).length<200) return null
    example=blocks.find(b=>b.type!=='heading' && b.text!==base)?.text
  }
  if (!example || clean(example)===intro) return null
  return {intro,example:clean(example).length>175 ? first(example) : clean(example),
    label:groups.has('Mustaqil mashq') || groups.has('Amaliy misol va mustaqil mashq') ? 'Sinab ko‘ring' : 'Misol'}
}

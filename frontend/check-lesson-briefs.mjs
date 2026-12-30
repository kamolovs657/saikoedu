import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {STUDENT_COURSES} from './src/catalog.js'
import {shortLesson} from './src/shortLesson.js'
import {activities,tools} from './src/aiPractice.js'
import samples from './src/shortExamples.json' with {type:'json'}
import notes from './src/codeNotes.json' with {type:'json'}
const read=file=>JSON.parse(readFileSync(new URL('../backend/'+file+'.json',import.meta.url),'utf8'))
const seed=read('lesson_seed')
const topics=STUDENT_COURSES.flatMap(c=>c.sections.flatMap(s=>s.topics.filter(t=>!t.is_final)))
for(const group of ['additional_courses','launched_courses','ai_course'].flatMap(read)){
  for(const {id,body,work} of group.lessons){
    const english=group.course==='english'
    seed[id]={content:[
      {type:'heading',text:english?'Misol va tarjima':'Asosiy tushuncha'},
      {type:'text',text:english?body+' — '+work:body},
      {type:'heading',text:'Mustaqil mashq'},{type:'text',text:work}
    ]}
  }
}
const ids=new Set(topics.map(t=>t.id))
let examples=0
for (const {id} of topics) {
  const content=seed[id].content
  const before=JSON.stringify(content)
  const b=shortLesson(id,content)
  assert.equal(JSON.stringify(content),before,id)
  assert(b?.intro?.trim() && (b.code || b.example),id)
  if (b.code) {
    examples++
    assert(b.explain?.trim()||b.result?.trim(),id)
    assert(b.code.length<500,id)
  }
  if (content.some(x=>x.type==='code')) assert(b.code,id)
  for(const field of [b.intro,b.explain,b.result,b.example]) if(field) assert(field.length<=210,id)
  if (id.startsWith('AI-')) assert.equal(activities.filter(a=>a.id===id).length,1,id)
}
for (const key of [...Object.keys(samples),...Object.keys(notes)]) assert(ids.has(key),key)
assert.equal(new Set(activities.map(a=>a.id)).size,activities.length)
for (const a of activities){
  assert(a.check && a.step && a.sample && a.group && a.title,a.id)
  assert.equal(new URL(tools[a.tool]).protocol,'https:')
}
assert.equal(shortLesson('custom',[]),null)
assert.equal(shortLesson('custom',[{type:'p',text:'Salom'}]),null)
assert.equal(shortLesson('WEB-HTML-001',[{type:'p',text:'Yangi dars.'},{type:'code',text:'<hr>'}]).code,'<hr>')
console.log({lessons:ids.size,examples,activities:activities.length,tools:new Set(activities.map(a=>a.tool)).size})

import {tutorials} from './src/aiTutorials.js'
const seenVideos=new Set()
const seenTools=new Set()
const previous=['ai_videos','uz_videos','new_guides','topic_videos','video_repairs','extra_matches'].map(name=>JSON.stringify(read(name)))
for(const [id,[video,title,start]] of Object.entries(tutorials)){
  const activity=activities.find(a=>a.id===id)
  assert.ok(activity && title,id)
  assert.match(video,/^[\w-]{11}$/)
  assert.ok(!seenVideos.has(video) && !previous.some(data=>data.includes(video)),video)
  assert.ok(!seenTools.has(activity.tool),activity.tool)
  assert.ok(start===undefined || Number.isInteger(start) && start>0)
  seenTools.add(activity.tool)
  seenVideos.add(video)
}
assert.deepEqual(seenTools,new Set(Object.keys(tools)))
console.log({uniqueTutorials:seenVideos.size})

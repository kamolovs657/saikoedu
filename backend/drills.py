"""Read-only retrieval practice for published lessons without a graded test."""
import json,random,re
from pathlib import Path
from functools import lru_cache
from flask import jsonify,abort

def clean(s):
    return s.strip().rstrip('.').strip()

def unpack(v):
    out={}
    for x in v['content']:
        if x['type']=='heading':part=out.setdefault(x['text'],[])
        else:part.append(x['text'].strip())
    a=out['Muhim atamalar']
    err,_,fix=out['Ko‘p uchraydigan xatolar'][0].partition(' — ')
    t=out['Nazariya']
    steps=[clean(x) for x in re.split(r'\s+\d+\)\s*',t[1])[1:] if clean(x)]
    code=out.get('Kod namunalari',[])
    result=dict(title=clean(v['title']),rule=clean(t[0]),example=clean(out['Misollar'][0]),error=clean(err),fix=clean(fix),
                action=clean(t[1]),first=steps[0] if steps else '',last=steps[-1] if steps else '',quality=clean(t[-1]))
    for i,pair in enumerate(a[:3]):
        left,_,right=pair.partition(' — ')
        result['term'+str(i)],result['meaning'+str(i)]=clean(left),clean(right)
    if code:result.update(code=code[0],output=code[2] if len(code)>2 else '')
    return result

@lru_cache(maxsize=1)
def source():
    return {k:unpack(v) for k,v in json.loads(Path(__file__).with_name('lesson_seed.json').read_text()).items() if not v['questions']}

def make(topic):
    bank=source()
    x=bank[topic]
    rng=random.Random('saiko-drill-v1:'+topic)
    track,unit=topic.split('-')[0],topic.rsplit('-',1)[0]
    peers=[k for k in bank if k!=topic and k.split('-')[0]==track]
    rng.shuffle(peers)
    peers.sort(key=lambda k:not k.startswith(unit+'-'))
    tasks=[]
    def ask(prompt,field,note,candidates=None):
        value=x[field]
        if not value or not note or len(value)>420 or len(prompt)>800:return
        options=[value]
        for cand in candidates or [bank[k].get(field,'') for k in peers]:
            if not cand or len(cand)>420 or cand.casefold() in [o.casefold() for o in options]:continue
            options.append(cand)
            if len(options)==4:break
        if len(options)!=4:return
        rng.shuffle(options)
        tasks.append(dict(q=prompt,o=options,answer=options.index(value),explanation=note))
    title=x['title'].rstrip('?')
    if track=='CL':
        ask(f'«{title}» mavzusida qaysi asosiy qoida berilgan?', 'rule',x['action'])
        ask('Berilgan yo‘riqnoma qaysi mavzuga tegishli?\n'+x['action'],'title',x['rule'])
        ask(f'«{title}» mashqining birinchi amali qaysi?', 'first',x['action'])
        if x['first']!=x['last']:
            ask('Bu ish qanday yakunlanadi?\n'+x['first'],'last',x['action'])
        ask('Qaysi amaliy vaziyat ushbu qoidaga mos?\n'+x['rule'],'example',x['action'])
        ask(f'«{title}» uchun darsdagi ish tartibini tanlang.','action',x['rule'])
        ask(f'«{title}» mashqida qaysi xatodan saqlanish kerak?', 'error',x['fix'])
        # Rehearse related tools from the same unit, avoiding boilerplate definitions.
        seen=set()
        for k in peers:
            if len(tasks)>=10:break
            if not k.startswith(unit+'-'):break
            y=bank[k]
            if y['action'] in seen or y['action']==x['action']:continue
            seen.add(y['action'])
            choices=[y['title'],x['title']]
            if len(set(choices))!=2:continue
            for j in peers:
                if bank[j]['title'] not in choices and bank[j]['action']!=y['action']:choices.append(bank[j]['title'])
                if len(choices)==4:break
            rng.shuffle(choices)
            tasks.append(dict(q='Bo‘limni takrorlash. Bu amallar qaysi mavzuga tegishli?\n'+y['action'],o=choices,answer=choices.index(y['title']),explanation=y['rule']))
    else:
        for i in '012':
            a,b='term'+i,'meaning'+i
            candidates=[x['meaning'+j] for j in '012' if j!=i]+[bank[k][b] for k in peers if bank[k][a]!=x[a]]
            ask('«'+x[a]+'» atamasi darsda qanday izohlangan?',b,x[a]+' — '+x[b],candidates)
        ask('Bu qoida qaysi mavzuga tegishli?\n'+x['rule'],'title',x['rule'])
        ask(f'«{title}» mavzusiga mos misolni belgilang.','example',x['rule'])
        if x.get('code'):
            ask('Darsdagi namuna uchun qanday natija kutiladi?\n'+x['code'],'output',x['output'])
        if x['fix']:
            ask('Xatoni bartaraf etish uchun qaysi usul tavsiya qilingan?\n'+x['error'],'fix',x['error']+' — '+x['fix'])
        ask(f'«{title}» darsida qaysi keng tarqalgan xato tahlil qilingan?','error',x['fix'] or x['rule'])
        ask(f'«{title}» bo‘yicha darsda berilgan qoidani toping.','rule',x['action'])
        ask(f'«{title}» mavzusidagi ikkinchi nazariy misol yoki qoidani belgilang.','action',x['rule'])
        for i in '210':
            a,b='term'+i,'meaning'+i
            ask('Ta’rifga mos atamani toping.\n'+x[b],a,x[a]+' — '+x[b],[x['term'+j] for j in '012' if j!=i]+[bank[k][a] for k in peers if bank[k][b]!=x[b]])
    return tasks[:10]

def register(app,learner,states,body,row,now):
    @app.post('/api/drill')
    def drill():
        phone=learner()
        d=body()
        t=d.get('topic')
        if not isinstance(t,str) or states(phone).get(t,{}).get('status','locked')=='locked':abort(403)
        if t not in source():abort(404)
        if row('SELECT 1 FROM sessions_test WHERE phone=? AND started>?',phone,now()-1800) or row("SELECT 1 FROM graduation WHERE phone=? AND until>?",phone,now()):abort(409)
        tasks=make(t)
        if 'answers' not in d:return jsonify(items=[dict(q=v['q'],o=v['o']) for v in tasks])
        answers=d['answers']
        if not isinstance(answers,list) or len(answers)!=10 or not all(type(i)==int and i in range(4) for i in answers):abort(400)
        correct=sum(v['answer']==a for v,a in zip(tasks,answers))
        return jsonify(score=correct,items=[dict(answer=v['answer'],why=v['explanation']) for v in tasks])

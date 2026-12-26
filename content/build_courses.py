"""V10 qo'shimcha kurslarni mavjud ID larni almashtirmasdan tayyorlash."""
from pathlib import Path
import json, random
ROOT=Path(__file__).resolve().parents[1]
B=ROOT/'backend'; F=ROOT/'frontend/src'
specs=[
 ('blender','BLENDER-3D','Blender 3D','3D model, animatsiya va vizualizatsiya','Blender',50),
 ('cyber','CYBER-SEC','Kiberxavfsizlik','Raqamli himoya, tarmoq va xavfsizlik auditi','Matn muharriri, ajratilgan laboratoriya',60),
 ('kali','KALI-LINUX','Kali Linux','Linux, terminal va ruxsatli himoyaviy laboratoriya','Kali Linux virtual mashinasi',40)]
def read(p):return json.loads(p.read_text(encoding='utf8'))
def save(p,obj):p.write_text(json.dumps(obj,ensure_ascii=False,indent=2)+'\n',encoding='utf8')
seed=read(B/'lesson_seed.json'); practice=read(B/'practice.json'); finals=read(B/'final_exams.json')
courses_path=F/'courses.js'
courses=json.loads(courses_path.read_text(encoding='utf8').strip().removeprefix('export const COURSES = ').removesuffix(';'))
courses=[c for c in courses if c['id'] not in {x[0] for x in specs}]
new_sections={}; new_courses={}; project_last={}; exam_ids={}; exams={}
all_new=[]; rnd=random.Random(1026)
def block(text,type='p'):return {'type':type,'text':text}
def question(q, right, wrong, expl, diff, qid):
    options=[right,*wrong]
    assert len(set(options))==4,(q,options)
    rnd.shuffle(options)
    return {'question_id':qid,'q':q,'o':options,'answer':options.index(right),'explanation':expl,'difficulty':diff}
def sample_wrong(items, right):
    return rnd.sample([x for x in items if x!=right],3)
for slug,cid,cname,desc,tool,num in specs:
    rows=[]
    for line in (ROOT/'content'/f'{slug}.txt').read_text(encoding='utf8').splitlines():
        if not line.strip(): continue
        fields=line.split('|'); assert len(fields)==7,(slug,len(fields),line)
        title,*facts,task=fields
        pairs=[tuple(f.split('=',1)) for f in facts]
        assert all(len(p)==2 and all(p) for p in pairs)
        rows.append((title,pairs,task))
    assert len(rows)==num
    topics=[]; bank=[]
    course_safety={
      'blender':'Barcha mashqlar o‘zingiz yaratgan yoki foydalanishga ruxsatli 3D resurslarda bajariladi.',
      'cyber':'Faqat nazariy tahlil, o‘zingizga tegishli ajratilgan laboratoriya va uydirma ma’lumotlardan foydalaning. Begona tizimlarni sinamang.',
      'kali':'Faqat o‘zingizga tegishli, ajratilgan virtual laboratoriya va sun’iy ma’lumotlarda ishlang. Begona tarmoq yoki hisoblarga murojaat qilmang.'
    }[slug]
    mlines=[]
    for i,(title,pairs,task) in enumerate(rows,1):
        lid=f'{cid}-{i:03d}'
        all_new.append(lid);topics.append({'id':lid,'title':title,'status':'locked'})
        terms=[p[0] for p in pairs]; defs=[p[1] for p in pairs]
        assert len(set(terms))==len(set(defs))==5
        # Har bir mavzu uchun besh alohida tushuncha, ikki yo'nalishda tekshiruv.
        # Qiyinchilik pedagogik kirish darajasida; "hard" savollar ham asosan talqin mashqi.
        qs=[]
        for j,(term,meaning) in enumerate(pairs):
            qs.append(question(f'{title}: «{term}» nimani anglatadi?',meaning,sample_wrong(defs,meaning),f'{term}: {meaning}.','easy' if j<3 else 'medium',f'{lid}-Q{j+1:02d}'))
        for j,(term,meaning) in enumerate(pairs):
            qs.append(question(f'{title}: «{meaning}» uchun mos tushunchani tanlang.',term,sample_wrong(terms,term),f'{term} — {meaning}.','medium' if j<2 else 'hard',f'{lid}-Q{j+6:02d}'))
        content=[block('Dars maqsadi','heading'),block(f'{title} mavzusidagi beshta asosiy tushunchani izohlash, farqlash va natijada amalda qo‘llash.'),block('Nazariya va asosiy atamalar','heading')]
        for term,meaning in pairs:content.append(block(f'{term} — {meaning}.'))
        content += [block('Amaliy misol va mustaqil mashq','heading'),block(task),block('Natijani tekshirish','heading'),block(f'Bajarilgan natijada {terms[0]} va {terms[1]} qanday ishlatilganini izohlang. Ishni qayta tekshirib, {terms[2]} bilan bog‘liq kuzatuvingizni qayd qiling.'),block('Xavfsiz va sifatli ish','heading'),block(course_safety),block('Xulosa','heading'),block(f'{title} bo‘yicha {", ".join(terms[:-1])} va {terms[-1]} tushunchalarini chalkashtirmang; avval nazariyani o‘rganib, keyin mashqni bajaring.')]
        seed[lid]={'title':title,'audio':'','video':'','content':content,'questions':qs,'draft':False}
        practice['tasks'][lid]={'assignment_id':f'{lid}-A01','lesson_id':lid,'title':f'Amaliyot: {title}','objective':f'{title} bo‘yicha mustaqil natija yaratish.','description':task,'tools':[tool],'requirements':[task,f'Natijada {terms[0]} va {terms[1]} vazifasini izohlang.',f'{terms[2]} va {terms[3]} bilan bog‘liq kuzatuv va yakuniy xulosani yozing.', 'Natijani tekshirish uchun kerakli skrinshot yoki jadvalni ilova qiling.'], 'steps':['Topshiriqni o‘qing, alohida loyiha yoki hujjat oching.',task,'Natijani tekshiring va izohlaringizni yozing.','Fayllarni aniq nomlab yuboring.'], 'expected_result':task,'submission_instructions':'Natija va izohni PDF, TXT, rasm yoki ZIP (loyiha fayllari bilan) shaklida yuboring.', 'estimated_minutes':30 if i<=num//2 else 45,'difficulty':'easy' if i<=num//3 else 'medium' if i<=num*2//3 else 'hard','max_score':100,'grading_criteria':[{'criterion':'Asosiy vazifa to‘g‘ri bajarilgan','points':40},{'criterion':'Tushunchalar aniq va to‘g‘ri izohlangan','points':25},{'criterion':'Natija tekshirilgan va dalil ilova qilingan','points':20},{'criterion':'Tartib, xulosa va xavfsizlik talablari','points':15}], 'admin_only':{'solution_description':f'Kutilgan natija: {task} Nazariy tekshiruv: '+ '; '.join(f'{a}: {b}' for a,b in pairs)+'.', 'review_checklist':['Topshiriqning asosiy natijasini tekshiring.', 'Dalillar natijaga mosligini tekshiring.', 'Izohlar mavzu tushunchalariga mos bo‘lsin.',course_safety]}}
        bank.append((lid,title,pairs))
        mlines.append(f'{i}. {title} — {lid}')
    # Kursni yakunlash: qirq alohida savol; odatiy mavzularning ID va soni o'zgarmaydi.
    # 40 mavzudan bittadan tushuncha tanlanadi, butun kurs oralig'iga tarqatiladi.
    exam_id=f'{cid}-FINAL'; exam_ids[exam_id]=1800
    final_qs=[]
    for j in range(40):
        idx=round(j*(num-1)/39); lid,title,pairs=bank[idx]; term,meaning=pairs[(j+2)%5]
        if j%2:
            q=question(f'Yakuniy imtihon · {title}: {term} tushunchasini eng aniq ifodalovchi jumla qaysi?',meaning,sample_wrong([p[1] for p in pairs],meaning),f'{term}: {meaning}.','medium',f'{exam_id}-Q{j+1:02d}')
        else:
            q=question(f'Yakuniy imtihon · {title}: {meaning} — qaysi atama?',term,sample_wrong([p[0] for p in pairs],term),f'{term}: {meaning}.','easy',f'{exam_id}-Q{j+1:02d}')
        final_qs.append(q)
    seed[exam_id]={'title':'Yakuniy imtihon — '+cname,'audio':'','video':'','content':[block('Yakuniy imtihon','heading'),block('40 savol, 30 daqiqa. Kamida 80% natija talab qilinadi.'),block('Barcha mavzularni va amaliy ishlarni qayta ko‘rib chiqing.')],'questions':final_qs,'draft':False,'is_final':True}
    finals[cid]={'course_id':cid,'exam_id':exam_id,'duration_minutes':30,'passing_percentage':80,'questions':[{'question_id':q['question_id'],'question':q['q'],'options':q['o'],'correct_index':q['answer'],'explanation':q['explanation'],'difficulty':q['difficulty']} for q in final_qs]}
    last=topics[-1]['id']; project_last[cid]=last
    pt=rows[-1][2]
    practice['projects'][cid]={'course_id':cid,'project_id':cid+'-PROJECT','title':cname+' — yakuniy loyiha','description':pt,'objective':'Kurs bo‘yicha egallangan ko‘nikmalarni mustaqil ishda birlashtirish.','technologies':[tool],'functional_requirements':[pt,'Reja va bajarilgan ish bosqichlari ko‘rsatilgan bo‘lsin.','Natijani dalillar bilan asoslang.','Xatolar va yaxshilash takliflarini yozing.'],'technical_requirements':[course_safety,'Barcha loyiha manba fayllari va yakuniy natija arxivda bo‘lsin.'],'milestones':[{'title':'Reja','description':'Maqsad va resurslarni belgilang.'},{'title':'Bajarish','description':pt},{'title':'Tekshiruv','description':'Natijani dalillar bilan tekshiring.'},{'title':'Taqdimot','description':'Qisqa xulosa va portfolioni tayyorlang.'}],'deliverables':['Loyiha fayllari','Qisqa hisobot','Yakuniy natija tasviri yoki jadvali'],'submission_instructions':'Amaliy ish va yakuniy loyihani bitta ZIP ichida yuboring.','estimated_hours':4,'max_score':100,'grading_criteria':[{'criterion':'Vazifa va talablar','points':35},{'criterion':'Texnik sifat','points':25},{'criterion':'Dalillar va tekshiruv','points':25},{'criterion':'Taqdimot va xulosa','points':15}],'admin_only':{'solution_description':pt,'review_checklist':['Asosiy vazifa to‘liq bajarilgan.','Natijani qayta ochish va tekshirish mumkin.','Hisobotda dalillar va xulosa bor.',course_safety]}}
    topics.append({'id':exam_id,'title':'Yakuniy imtihon — '+cname,'status':'locked','is_final':True})
    new_sections[cid]=[t['id'] for t in topics]; new_courses[slug]=[cid]
    courses.append({'id':slug,'title':cname,'desc':desc,'sections':[{'id':cid,'title':cname,'desc':f'{num} dars · 1 yakuniy imtihon · amaliy loyiha','topics':topics}]})
    (ROOT/'content'/f'{cid}-MUNDARIJA.md').write_text(f'# {cname}\n\n'+'\n'.join(mlines)+f'\n\nYakuniy imtihon — {exam_id}\n',encoding='utf8')
save(B/'lesson_seed.json',seed);save(B/'practice.json',practice);save(B/'final_exams.json',finals)
courses_path.write_text('export const COURSES = '+json.dumps(courses,ensure_ascii=False)+';\n',encoding='utf8')
save(B/'v10_catalog.json',{'sections':new_sections,'courses':new_courses,'project_last':project_last,'exam_seconds':exam_ids})
assert len(all_new)==150
assert len({q['q'] for lid in all_new for q in seed[lid]['questions']})==1500
for lid in all_new:
    qs=seed[lid]['questions'];assert len(qs)==10
    assert all(0<=q['answer']<4 and len(set(q['o']))==4 for q in qs)
    assert sum(x['points'] for x in practice['tasks'][lid]['grading_criteria'])==100
print('150 lessons; 1500 quizzes; 150 tasks; 3 finals (120 questions); 3 projects.')

"""Supplementary curricula. Source lesson IDs stay stable across deployments."""
import json
from pathlib import Path

groups = json.loads(Path(__file__).with_name("additional_courses.json").read_text(encoding="utf8"))
programs = {"smm": "Instagram SMM mutaxassisi", "english": "IT English", "freelance": "Freelancing"}
groups.extend(json.loads(Path(__file__).with_name("launched_courses.json").read_text(encoding="utf8")))
programs.update({'linux': 'Linux va terminal', 'docker': 'Docker', 'devops': 'DevOps asoslari', 'flutter': 'Flutter'})
groups.extend(json.loads(Path(__file__).with_name('ai_course.json').read_text(encoding='utf8')))
programs['ai'] = 'Sun’iy intellekt'
sections, lessons, tasks = {}, {}, {}

def build(group):
    english = group["course"] == "english"
    ids = []
    for index, item in enumerate(group["lessons"]):
        key, title = item["id"], item["title"]
        ids.append(key)
        body, work = item["body"], item["work"]
        if english:
            body = body + " — " + work
            work = [
                "Atamani qatnashtirib ikki yangi gap yozing va tarjima qiling.",
                "Misoldagi amal yoki qiymatni o‘zgartirib, savol va javob tuzing.",
                "Jumlani o‘z loyihangizga moslab yozing va hamkasbingizga tushuntiring.",
                "Mijoz va dasturchi o‘rtasida ushbu ibora bilan qisqa dialog yozing.",
                "Suhbatdagi savol va javobni shu ibora asosida inglizcha yozing."
            ][index // 10]
        verify = ("Ishingizni misol bilan asoslang. Haqiqiy mijoz ma’lumotlarini yashiring." if group["course"] == "smm" else
                  "Inglizcha matn va o‘zbekcha tarjimasini birga yuboring." if english else
                  "Tanlovingizni mijoz uchun bitta aniq misol bilan asoslang." if group["course"] == "freelance" else
                  "Natijani sinang va bitta tekshiruv natijasini ko‘rsating. Maxfiy kalitlarni yubormang.")
        lessons[key] = dict(title=title, content=[
            dict(type="heading", text="Misol va tarjima" if english else "Asosiy tushuncha"),
            dict(type="text", text=body), dict(type="heading", text="Mustaqil mashq"),
            dict(type="text", text=work), dict(type="text", text=verify)
        ], questions=[], audio="", video="", draft=False)
        tasks[key] = dict(title=title, assignment_id="A-"+key, lesson_id=key,
                          requirements=[work, verify], difficulty="medium", max_score=100)
    sections[group["id"]] = ids

for group in groups:
    build(group)

def final_questions(course):
    items = [item for g in groups if g["course"] == course for item in g["lessons"]]
    english = course == "english"
    questions = []
    for i, item in enumerate(items):
        choices = [items[(i + offset) % len(items)] for offset in range(4)]
        if english:
            pairs = [("body", "work", "O‘zbekcha ma’nosini tanlang"), ("work", "body", "Inglizcha tarjimasini toping")]
        else:
            pairs = [("body", "title", "Qaysi tushuncha izohlangan"), ("work", "title", "Bu topshiriq qaysi mavzuga tegishli")]
        for source, target, prompt in pairs:
            questions.append(dict(q=f"{prompt}? {item[source]}", o=[c[target] for c in choices], answer=0))
    return questions

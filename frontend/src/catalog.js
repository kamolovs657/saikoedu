import lessonTitles from './lessonTitles.json' with {type:'json'}
import aiTopics from './aiTopics.json' with { type: 'json' }
import launched from './launched.json' with { type: 'json' }
import {COURSES} from './courses.js'
// Use the same active catalog on all screens. Historical records stay in storage.
const active=COURSES.map(c=>c.id==='web'
 ? {...c,sections:c.sections.filter(s=>s.id!=='WEB-INTRO')} : {...c, sections: [...c.sections]})

active.push({id:'smm',title:'Instagram SMM mutaxassisi',desc:'Reels uchun hook yozish, montaj, tavsiyalarga chiqish, Stories, kontent reja va Instagram Insights tahlili.',sections:[]})

for (const [id,title] of Object.entries({"linux": "Linux va terminal", "docker": "Docker", "devops": "DevOps asoslari", "flutter": "Flutter"})) {
  active.push({id,title,desc:launched.filter(g=>g.course===id).map(g=>g.title).join(' · '),sections:[]})
}
active.push({id:'ai',title:'Sun’iy intellekt',desc:'ChatGPT, Gemini, neyron tarmoqlar, media va avtomatlashtirish. Yakunda o‘quv yordamchisini yarating.',sections:[]})
const additions = [
 ...aiTopics,
 ...launched,
 {
  "course": "smm",
  "id": "SMM-1",
  "title": "Instagram strategiyasi va profil",
  "topics": [
   {
    "id": "SMM-1-001",
    "title": "Mijoz bilan brif"
   },
   {
    "id": "SMM-1-002",
    "title": "Auditoriyani aniqlash"
   },
   {
    "id": "SMM-1-003",
    "title": "Raqobatchilar tahlili"
   },
   {
    "id": "SMM-1-004",
    "title": "Profil va bio"
   },
   {
    "id": "SMM-1-005",
    "title": "Maqsad va KPI"
   }
  ]
 },
 {
  "course": "smm",
  "id": "SMM-2",
  "title": "Reels, hook va montaj",
  "topics": [
   {
    "id": "SMM-2-001",
    "title": "Dastlabki soniyalarda hook"
   },
   {
    "id": "SMM-2-002",
    "title": "15 soniyalik ssenariy"
   },
   {
    "id": "SMM-2-003",
    "title": "Mobil suratga olish"
   },
   {
    "id": "SMM-2-004",
    "title": "Montaj va subtitr"
   },
   {
    "id": "SMM-2-005",
    "title": "Muqova va chaqiriq"
   }
  ]
 },
 {
  "course": "smm",
  "id": "SMM-3",
  "title": "Tavsiyalarga chiqish va kontent reja",
  "topics": [
   {
    "id": "SMM-3-001",
    "title": "Tavsiyalarga chiqish tajribasi"
   },
   {
    "id": "SMM-3-002",
    "title": "Tomoshabinni ushlab qolish"
   },
   {
    "id": "SMM-3-003",
    "title": "Stories orqali muloqot"
   },
   {
    "id": "SMM-3-004",
    "title": "Karusel va matn"
   },
   {
    "id": "SMM-3-005",
    "title": "Haftalik kontent reja"
   }
  ]
 },
 {
  "course": "smm",
  "id": "SMM-4",
  "title": "Instagram Insights va mijoz bilan ishlash",
  "topics": [
   {
    "id": "SMM-4-001",
    "title": "Qamrov va ko‘rishlar"
   },
   {
    "id": "SMM-4-002",
    "title": "Ikki hookni taqqoslash"
   },
   {
    "id": "SMM-4-003",
    "title": "Direct orqali ariza olish"
   },
   {
    "id": "SMM-4-004",
    "title": "Reklama budjeti"
   },
   {
    "id": "SMM-4-005",
    "title": "Yakuniy SMM portfoliosi"
   }
  ]
 },
 {
  "course": "web",
  "id": "WEB-TS",
  "title": "TypeScript",
  "topics": [
   {
    "id": "WEB-TS-001",
    "title": "TypeScript va JavaScript"
   },
   {
    "id": "WEB-TS-002",
    "title": "Kompilyatorni o‘rnatish"
   },
   {
    "id": "WEB-TS-003",
    "title": "tsconfig.json"
   },
   {
    "id": "WEB-TS-004",
    "title": "Tur chiqarish"
   },
   {
    "id": "WEB-TS-005",
    "title": "Tur annotatsiyasi"
   },
   {
    "id": "WEB-TS-006",
    "title": "Oddiy turlar"
   },
   {
    "id": "WEB-TS-007",
    "title": "Massiv"
   },
   {
    "id": "WEB-TS-008",
    "title": "Tuple"
   },
   {
    "id": "WEB-TS-009",
    "title": "Union va literal"
   },
   {
    "id": "WEB-TS-010",
    "title": "unknown va any"
   },
   {
    "id": "WEB-TS-011",
    "title": "Interface"
   },
   {
    "id": "WEB-TS-012",
    "title": "Type alias"
   },
   {
    "id": "WEB-TS-013",
    "title": "Ixtiyoriy maydon"
   },
   {
    "id": "WEB-TS-014",
    "title": "Readonly"
   },
   {
    "id": "WEB-TS-015",
    "title": "Kengaytirish va kesishma"
   },
   {
    "id": "WEB-TS-016",
    "title": "Funksiya parametrlari"
   },
   {
    "id": "WEB-TS-017",
    "title": "Standart va rest parametrlar"
   },
   {
    "id": "WEB-TS-018",
    "title": "Callback turi"
   },
   {
    "id": "WEB-TS-019",
    "title": "Generics"
   },
   {
    "id": "WEB-TS-020",
    "title": "Generic cheklov"
   },
   {
    "id": "WEB-TS-021",
    "title": "Class va konstruktor"
   },
   {
    "id": "WEB-TS-022",
    "title": "Kirish darajalari"
   },
   {
    "id": "WEB-TS-023",
    "title": "Abstrakt klass"
   },
   {
    "id": "WEB-TS-024",
    "title": "Modullar"
   },
   {
    "id": "WEB-TS-025",
    "title": "Utility turlar"
   },
   {
    "id": "WEB-TS-026",
    "title": "React va TSX"
   },
   {
    "id": "WEB-TS-027",
    "title": "Props turlari"
   },
   {
    "id": "WEB-TS-028",
    "title": "useState turi"
   },
   {
    "id": "WEB-TS-029",
    "title": "Forma hodisalari"
   },
   {
    "id": "WEB-TS-030",
    "title": "API javobini tekshirish"
   },
   {
    "id": "WEB-TS-031",
    "title": "Vazifalar ro‘yxati"
   },
   {
    "id": "WEB-TS-032",
    "title": "Xarajatlar hisoboti"
   },
   {
    "id": "WEB-TS-033",
    "title": "Mahsulot filtri"
   },
   {
    "id": "WEB-TS-034",
    "title": "Test va tur nazorati"
   },
   {
    "id": "WEB-TS-035",
    "title": "Yakuniy TypeScript loyihasi"
   }
  ]
 },
 {
  "course": "web",
  "id": "WEB-NEXT",
  "title": "Next.js",
  "topics": [
   {
    "id": "WEB-NEXT-001",
    "title": "Next.js arxitekturasi"
   },
   {
    "id": "WEB-NEXT-002",
    "title": "Dastlabki loyiha"
   },
   {
    "id": "WEB-NEXT-003",
    "title": "Fayllar tuzilishi"
   },
   {
    "id": "WEB-NEXT-004",
    "title": "Sahifa komponenti"
   },
   {
    "id": "WEB-NEXT-005",
    "title": "Uslublar"
   },
   {
    "id": "WEB-NEXT-006",
    "title": "App Router"
   },
   {
    "id": "WEB-NEXT-007",
    "title": "Root layout"
   },
   {
    "id": "WEB-NEXT-008",
    "title": "Ichki layout"
   },
   {
    "id": "WEB-NEXT-009",
    "title": "Link va navigatsiya"
   },
   {
    "id": "WEB-NEXT-010",
    "title": "Route groups"
   },
   {
    "id": "WEB-NEXT-011",
    "title": "Server komponentlari"
   },
   {
    "id": "WEB-NEXT-012",
    "title": "Client komponentlari"
   },
   {
    "id": "WEB-NEXT-013",
    "title": "Server va mijoz chegarasi"
   },
   {
    "id": "WEB-NEXT-014",
    "title": "Suspense"
   },
   {
    "id": "WEB-NEXT-015",
    "title": "Xatolar chegarasi"
   },
   {
    "id": "WEB-NEXT-016",
    "title": "Dinamik segment"
   },
   {
    "id": "WEB-NEXT-017",
    "title": "Params bilan ishlash"
   },
   {
    "id": "WEB-NEXT-018",
    "title": "Catch-all yo‘llar"
   },
   {
    "id": "WEB-NEXT-019",
    "title": "Qidiruv parametrlari"
   },
   {
    "id": "WEB-NEXT-020",
    "title": "Topilmagan sahifa"
   },
   {
    "id": "WEB-NEXT-021",
    "title": "Route Handler"
   },
   {
    "id": "WEB-NEXT-022",
    "title": "POST va validatsiya"
   },
   {
    "id": "WEB-NEXT-023",
    "title": "Server Actions"
   },
   {
    "id": "WEB-NEXT-024",
    "title": "FormData"
   },
   {
    "id": "WEB-NEXT-025",
    "title": "Keshni yangilash"
   },
   {
    "id": "WEB-NEXT-026",
    "title": "Ma’lumotlar modeli"
   },
   {
    "id": "WEB-NEXT-027",
    "title": "Baza ulanishi"
   },
   {
    "id": "WEB-NEXT-028",
    "title": "Yaratish va o‘qish"
   },
   {
    "id": "WEB-NEXT-029",
    "title": "Tahrirlash va o‘chirish"
   },
   {
    "id": "WEB-NEXT-030",
    "title": "Sahifalash"
   },
   {
    "id": "WEB-NEXT-031",
    "title": "Kirish jarayoni"
   },
   {
    "id": "WEB-NEXT-032",
    "title": "Sessiyalar"
   },
   {
    "id": "WEB-NEXT-033",
    "title": "Rollar"
   },
   {
    "id": "WEB-NEXT-034",
    "title": "Himoyalangan sahifalar"
   },
   {
    "id": "WEB-NEXT-035",
    "title": "Hisobdan chiqish"
   },
   {
    "id": "WEB-NEXT-036",
    "title": "Metadata"
   },
   {
    "id": "WEB-NEXT-037",
    "title": "Dinamik metadata"
   },
   {
    "id": "WEB-NEXT-038",
    "title": "Rasm optimizatsiyasi"
   },
   {
    "id": "WEB-NEXT-039",
    "title": "Shriftlar"
   },
   {
    "id": "WEB-NEXT-040",
    "title": "Sitemap va robots"
   },
   {
    "id": "WEB-NEXT-041",
    "title": "Loyiha rejasi"
   },
   {
    "id": "WEB-NEXT-042",
    "title": "Full Stack katalog"
   },
   {
    "id": "WEB-NEXT-043",
    "title": "Build va muhit"
   },
   {
    "id": "WEB-NEXT-044",
    "title": "Deployment"
   },
   {
    "id": "WEB-NEXT-045",
    "title": "Yakuniy Next.js loyihasi"
   }
  ]
 },
 {
  "course": "python",
  "id": "PY-BOT",
  "title": "Telegram bot yaratish",
  "topics": [
   {
    "id": "PY-BOT-001",
    "title": "Telegram Bot API"
   },
   {
    "id": "PY-BOT-002",
    "title": "BotFather"
   },
   {
    "id": "PY-BOT-003",
    "title": "Tokenni saqlash"
   },
   {
    "id": "PY-BOT-004",
    "title": "Buyruqlar menyusi"
   },
   {
    "id": "PY-BOT-005",
    "title": "Update va Message"
   },
   {
    "id": "PY-BOT-006",
    "title": "Virtual muhit"
   },
   {
    "id": "PY-BOT-007",
    "title": "Async va await"
   },
   {
    "id": "PY-BOT-008",
    "title": "Bot va Dispatcher"
   },
   {
    "id": "PY-BOT-009",
    "title": "Polling"
   },
   {
    "id": "PY-BOT-010",
    "title": "Birinchi javob"
   },
   {
    "id": "PY-BOT-011",
    "title": "Router"
   },
   {
    "id": "PY-BOT-012",
    "title": "CommandStart"
   },
   {
    "id": "PY-BOT-013",
    "title": "Command filtri"
   },
   {
    "id": "PY-BOT-014",
    "title": "F filtrlari"
   },
   {
    "id": "PY-BOT-015",
    "title": "Handler tartibi"
   },
   {
    "id": "PY-BOT-016",
    "title": "Reply keyboard"
   },
   {
    "id": "PY-BOT-017",
    "title": "Inline keyboard"
   },
   {
    "id": "PY-BOT-018",
    "title": "Callback javobi"
   },
   {
    "id": "PY-BOT-019",
    "title": "Xabarni tahrirlash"
   },
   {
    "id": "PY-BOT-020",
    "title": "Keyboard builder"
   },
   {
    "id": "PY-BOT-021",
    "title": "FSM asoslari"
   },
   {
    "id": "PY-BOT-022",
    "title": "StatesGroup"
   },
   {
    "id": "PY-BOT-023",
    "title": "FSMContext"
   },
   {
    "id": "PY-BOT-024",
    "title": "Kiritmani tekshirish"
   },
   {
    "id": "PY-BOT-025",
    "title": "Bekor qilish"
   },
   {
    "id": "PY-BOT-026",
    "title": "SQLite modeli"
   },
   {
    "id": "PY-BOT-027",
    "title": "Asinxron baza"
   },
   {
    "id": "PY-BOT-028",
    "title": "Parametrli so‘rov"
   },
   {
    "id": "PY-BOT-029",
    "title": "Takroriy yozuvlar"
   },
   {
    "id": "PY-BOT-030",
    "title": "Hisobot so‘rovlari"
   },
   {
    "id": "PY-BOT-031",
    "title": "Admin roli"
   },
   {
    "id": "PY-BOT-032",
    "title": "Arizalar navbati"
   },
   {
    "id": "PY-BOT-033",
    "title": "Admin tugmalari"
   },
   {
    "id": "PY-BOT-034",
    "title": "Statistika"
   },
   {
    "id": "PY-BOT-035",
    "title": "Xatolar jurnali"
   },
   {
    "id": "PY-BOT-036",
    "title": "Loyiha tuzilmasi"
   },
   {
    "id": "PY-BOT-037",
    "title": "Integratsion sinov"
   },
   {
    "id": "PY-BOT-038",
    "title": "Hosting"
   },
   {
    "id": "PY-BOT-039",
    "title": "Webhook va monitoring"
   },
   {
    "id": "PY-BOT-040",
    "title": "Yakuniy Telegram bot"
   }
  ]
 },
 {
  "course": "english",
  "id": "IT-ENGLISH",
  "title": "IT English",
  "topics": [
   {
    "id": "IT-ENGLISH-001",
    "title": "Hardware"
   },
   {
    "id": "IT-ENGLISH-002",
    "title": "Software"
   },
   {
    "id": "IT-ENGLISH-003",
    "title": "File"
   },
   {
    "id": "IT-ENGLISH-004",
    "title": "Folder"
   },
   {
    "id": "IT-ENGLISH-005",
    "title": "Browser"
   },
   {
    "id": "IT-ENGLISH-006",
    "title": "Network"
   },
   {
    "id": "IT-ENGLISH-007",
    "title": "Storage"
   },
   {
    "id": "IT-ENGLISH-008",
    "title": "Account"
   },
   {
    "id": "IT-ENGLISH-009",
    "title": "Settings"
   },
   {
    "id": "IT-ENGLISH-010",
    "title": "Permission"
   },
   {
    "id": "IT-ENGLISH-011",
    "title": "Variable"
   },
   {
    "id": "IT-ENGLISH-012",
    "title": "Function"
   },
   {
    "id": "IT-ENGLISH-013",
    "title": "Loop"
   },
   {
    "id": "IT-ENGLISH-014",
    "title": "Condition"
   },
   {
    "id": "IT-ENGLISH-015",
    "title": "Array"
   },
   {
    "id": "IT-ENGLISH-016",
    "title": "Object"
   },
   {
    "id": "IT-ENGLISH-017",
    "title": "Error"
   },
   {
    "id": "IT-ENGLISH-018",
    "title": "Debugging"
   },
   {
    "id": "IT-ENGLISH-019",
    "title": "Database"
   },
   {
    "id": "IT-ENGLISH-020",
    "title": "Deployment"
   },
   {
    "id": "IT-ENGLISH-021",
    "title": "Getting started"
   },
   {
    "id": "IT-ENGLISH-022",
    "title": "Requirements"
   },
   {
    "id": "IT-ENGLISH-023",
    "title": "Installation"
   },
   {
    "id": "IT-ENGLISH-024",
    "title": "Configuration"
   },
   {
    "id": "IT-ENGLISH-025",
    "title": "Parameters"
   },
   {
    "id": "IT-ENGLISH-026",
    "title": "Return values"
   },
   {
    "id": "IT-ENGLISH-027",
    "title": "Warnings"
   },
   {
    "id": "IT-ENGLISH-028",
    "title": "Examples"
   },
   {
    "id": "IT-ENGLISH-029",
    "title": "Changelog"
   },
   {
    "id": "IT-ENGLISH-030",
    "title": "Troubleshooting"
   },
   {
    "id": "IT-ENGLISH-031",
    "title": "Greeting"
   },
   {
    "id": "IT-ENGLISH-032",
    "title": "Project scope"
   },
   {
    "id": "IT-ENGLISH-033",
    "title": "Clarification"
   },
   {
    "id": "IT-ENGLISH-034",
    "title": "Deadline"
   },
   {
    "id": "IT-ENGLISH-035",
    "title": "Estimate"
   },
   {
    "id": "IT-ENGLISH-036",
    "title": "Progress update"
   },
   {
    "id": "IT-ENGLISH-037",
    "title": "Blockers"
   },
   {
    "id": "IT-ENGLISH-038",
    "title": "Feedback"
   },
   {
    "id": "IT-ENGLISH-039",
    "title": "Revision"
   },
   {
    "id": "IT-ENGLISH-040",
    "title": "Delivery"
   },
   {
    "id": "IT-ENGLISH-041",
    "title": "Introduction"
   },
   {
    "id": "IT-ENGLISH-042",
    "title": "Experience"
   },
   {
    "id": "IT-ENGLISH-043",
    "title": "Strengths"
   },
   {
    "id": "IT-ENGLISH-044",
    "title": "Teamwork"
   },
   {
    "id": "IT-ENGLISH-045",
    "title": "Problem solving"
   },
   {
    "id": "IT-ENGLISH-046",
    "title": "Portfolio demo"
   },
   {
    "id": "IT-ENGLISH-047",
    "title": "Technical interview"
   },
   {
    "id": "IT-ENGLISH-048",
    "title": "Career goals"
   },
   {
    "id": "IT-ENGLISH-049",
    "title": "Questions for the team"
   },
   {
    "id": "IT-ENGLISH-050",
    "title": "Mock interview"
   }
  ]
 },
 {
  "course": "freelance",
  "id": "IT-FREELANCE",
  "title": "Freelancing",
  "topics": [
   {
    "id": "IT-FREELANCE-001",
    "title": "Xizmat tanlash"
   },
   {
    "id": "IT-FREELANCE-002",
    "title": "Maqsadli mijoz"
   },
   {
    "id": "IT-FREELANCE-003",
    "title": "Bozor tahlili"
   },
   {
    "id": "IT-FREELANCE-004",
    "title": "Vaqtni rejalash"
   },
   {
    "id": "IT-FREELANCE-005",
    "title": "Xizmat paketlari"
   },
   {
    "id": "IT-FREELANCE-006",
    "title": "Shaxsiy brend"
   },
   {
    "id": "IT-FREELANCE-007",
    "title": "Profil tavsifi"
   },
   {
    "id": "IT-FREELANCE-008",
    "title": "Portfolio tanlovi"
   },
   {
    "id": "IT-FREELANCE-009",
    "title": "Keys yozish"
   },
   {
    "id": "IT-FREELANCE-010",
    "title": "Ish namunalari"
   },
   {
    "id": "IT-FREELANCE-011",
    "title": "Upwork profili"
   },
   {
    "id": "IT-FREELANCE-012",
    "title": "Buyurtma saralash"
   },
   {
    "id": "IT-FREELANCE-013",
    "title": "Proposal"
   },
   {
    "id": "IT-FREELANCE-014",
    "title": "Fiverr xizmat kartasi"
   },
   {
    "id": "IT-FREELANCE-015",
    "title": "Tez-tez beriladigan savollar"
   },
   {
    "id": "IT-FREELANCE-016",
    "title": "Mijoz bilan suhbat"
   },
   {
    "id": "IT-FREELANCE-017",
    "title": "Ish hajmi"
   },
   {
    "id": "IT-FREELANCE-018",
    "title": "Narx hisoblash"
   },
   {
    "id": "IT-FREELANCE-019",
    "title": "Bosqichli kelishuv"
   },
   {
    "id": "IT-FREELANCE-020",
    "title": "Qo‘shimcha talablar"
   },
   {
    "id": "IT-FREELANCE-021",
    "title": "Ishni boshlash"
   },
   {
    "id": "IT-FREELANCE-022",
    "title": "Jarayon hisoboti"
   },
   {
    "id": "IT-FREELANCE-023",
    "title": "Sifat nazorati"
   },
   {
    "id": "IT-FREELANCE-024",
    "title": "Topshirish"
   },
   {
    "id": "IT-FREELANCE-025",
    "title": "Yakuniy buyurtma"
   }
  ]
 }
]
for (const {course, id, title, topics} of additions) {
  let track = active.find(c => c.id === course)
  if (!track) {
    track = {id: course, title, desc: title, sections: []}
    active.push(track)
  }
  track.sections.push({id, title, desc: title, topics: topics.map(t=>({...t, status:'locked'}))})
}
export const STUDENT_COURSES = active.map(course=>({...course,sections:course.sections.map(section=>({
  ...section,topics:section.topics.map(topic=>lessonTitles[topic.id]?{...topic,title:lessonTitles[topic.id]}:topic)
}))}))

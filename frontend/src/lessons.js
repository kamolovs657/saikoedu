// Darsga o'z ovozingizni qo'shish: faylni frontend/public/audio/ ga qo'ying
// va darsga  audio: "/audio/html-1.mp3"  deb yozing.
export const COURSES = [
  {
    id: "html", title: "HTML", about: "Sayt skeleti", icon: "</>", color: "#8a5a12",
    lessons: [
      {
        id: "html-1", title: "HTML nima va u haqida",
        text: [
          "HTML veb-sahifaning tuzilishini yaratadigan belgilash tili. U dasturlash tili emas.",
          "HTML teglardan iborat. Teg burchakli qavs ichida yoziladi va brauzerga qaysi qism nima ekanini aytadi.",
          "Har bir sahifada html, head va body qismlari bo'ladi. Ekranda ko'rinadigan narsalar body ichiga yoziladi.",
        ],
        code: "<!doctype html>\n<html>\n  <head>\n    <title>Birinchi sahifa</title>\n  </head>\n  <body>\n    Salom, dunyo!\n  </body>\n</html>",
        test: [
          ["HTML nima?", ["Dasturlash tili", "Belgilash tili", "Ma'lumotlar bazasi"]],
          ["Ekranda ko'rinadigan narsalar qayerga yoziladi?", ["body", "head", "title"]],
          ["Teg qanday qavs ichida yoziladi?", ["( )", "{ }", "< >"]],
        ],
      },
      {
        id: "html-2", title: "Sarlavha va matn",
        text: [
          "Sarlavhalar uchun h1 dan h6 gacha teglar bor. h1 eng katta va eng muhim sarlavha.",
          "Oddiy matn p tegi ichiga yoziladi.",
          "strong matnni muhim qilib ko'rsatadi, br esa yangi qatorga o'tkazadi.",
        ],
        code: "<h1>SAIKO EDU</h1>\n<p>Men <strong>dasturlashni</strong> o'rganyapman.</p>",
        test: [
          ["Eng katta sarlavha qaysi?", ["h1", "h6", "head"]],
          ["Oddiy matn qaysi tegga yoziladi?", ["text", "h1", "p"]],
          ["Yangi qatorga o'tkazuvchi teg?", ["nl", "br", "strong"]],
        ],
      },
      {
        id: "html-3", title: "Havola va rasm",
        text: [
          "a tegi boshqa sahifaga olib boradi. Manzil href atributiga yoziladi.",
          "img tegi rasm chiqaradi. Rasm manzili src atributiga yoziladi.",
          "alt atributi rasm chiqmasa o'rniga ko'rinadigan matn.",
        ],
        code: '<a href="https://google.com">Google</a>\n<img src="rasm.jpg" alt="Tog\' rasmi">',
        test: [
          ["Havola manzili qaysi atributda?", ["src", "alt", "href"]],
          ["Rasm chiqaruvchi teg?", ["picture-src", "img", "a"]],
          ["alt nima uchun kerak?", ["Rasm chiqmasa matn ko'rsatish", "Rasmni kattalashtirish", "Havola qo'yish"]],
        ],
      },
      {
        id: "html-4", title: "Ro'yxatlar",
        text: [
          "ul nuqtali ro'yxat yaratadi.",
          "ol raqamli ro'yxat yaratadi.",
          "Ro'yxatning har bir qatori li tegi ichiga yoziladi.",
        ],
        code: "<ul>\n  <li>HTML</li>\n  <li>CSS</li>\n</ul>",
        test: [
          ["Raqamli ro'yxat tegi?", ["ul", "ol", "li"]],
          ["Ro'yxat qatori qaysi tegda?", ["ul", "tr", "li"]],
          ["ul qanday ro'yxat?", ["Nuqtali", "Raqamli", "Jadval"]],
        ],
      },
      {
        id: "html-5", title: "Formalar",
        text: [
          "form tegi foydalanuvchidan ma'lumot oladi.",
          "input ma'lumot kiritish maydoni. Uning turi type atributida yoziladi.",
          "button tugma yaratadi.",
        ],
        code: '<form>\n  <input type="text" placeholder="Ismingiz">\n  <button>Yuborish</button>\n</form>',
        test: [
          ["Ma'lumot kiritish maydoni?", ["input", "label", "p"]],
          ["Parolni yashirib kiritish turi?", ["text", "password", "hidden-text"]],
          ["Tugma tegi?", ["btn", "click", "button"]],
        ],
      },
    ],
  },
  { id: "css", title: "CSS", about: "Dizayn va ranglar", icon: "{ }", color: "#1d4e73", lessons: [] },
  { id: "js", title: "JavaScript", about: "Saytni jonlantirish", icon: "JS", color: "#6b6410", lessons: [] },
  { id: "react", title: "React", about: "Zamonaviy interfeys", icon: "⚛", color: "#155e63", lessons: [] },
];
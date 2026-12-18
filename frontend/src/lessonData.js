// Mavzu ichidagi kontent. Keyin admin paneldan yaratiladi va serverdan keladi.
// Kalit = courses.js dagi mavzu id si.

export const LESSON_DATA = {
  "html-2": {
    audio: "", // masalan "/audio/html-2.mp3". Bo'sh bo'lsa brauzer ovozi ishlatiladi
    content: [
      { type: "p", text: "HTML sahifasi har doim bir xil skeletdan boshlanadi. Quyida eng oddiy sahifa ko'rsatilgan." },
      {
        type: "code",
        text: `<!DOCTYPE html>
<html>
  <head>
    <title>Mening sahifam</title>
  </head>
  <body>
    <h1>Salom, dunyo!</h1>
  </body>
</html>`,
      },
      { type: "p", text: "<html> butun sahifani o'rab turadi. <head> ichida sahifa haqidagi ma'lumot, <body> ichida esa ko'rinadigan narsalar yoziladi." },
      { type: "p", text: "<title> brauzer vkladkasidagi nomni beradi. <h1> eng katta sarlavhani chiqaradi." },
    ],
    questions: [
      { q: "HTML sahifa qaysi teg bilan o'raladi?", o: ["<body>", "<html>", "<head>", "<title>"] },
      { q: "Ko'rinadigan kontent qaysi teg ichiga yoziladi?", o: ["<head>", "<title>", "<body>", "<meta>"] },
      { q: "Brauzer vkladkasidagi nomni qaysi teg beradi?", o: ["<h1>", "<title>", "<p>", "<head>"] },
      { q: "Eng katta sarlavha qaysi teg?", o: ["<h6>", "<h3>", "<h1>", "<head>"] },
      { q: "<!DOCTYPE html> nima uchun kerak?", o: ["Rang berish", "Hujjat HTML5 ekanini bildirish", "Rasm qo'yish", "Havola yaratish"] },
      { q: "<head> ichida nima bo'ladi?", o: ["Sahifa haqidagi ma'lumot", "Faqat rasmlar", "Faqat tugmalar", "Hech narsa"] },
      { q: "Teg qanday yopiladi?", o: ["<h1>", "/h1", "</h1>", "<h1/>/"] },
      { q: "HTML fayl qaysi kengaytma bilan saqlanadi?", o: [".txt", ".html", ".png", ".doc"] },
      { q: "Paragraf tegi qaysi?", o: ["<p>", "<para>", "<pg>", "<text>"] },
      { q: "Qaysi teg eng tashqi (asosiy) teg hisoblanadi?", o: ["<body>", "<title>", "<html>", "<h1>"] },
    ],
    task: {
      title: "Amaliy ish: o'zingiz haqingizda sahifa",
      text: "Skeletni to'liq yozing: <title> ga ismingizni, <h1> ga \"Men haqimda\", <p> ga 2 ta gap yozing. Kod muharririda natijani ko'rib, ekran rasmini (yoki faylni) yuboring.",
    },
  },
};

// Kontenti hali yozilmagan mavzular uchun
export const DEFAULT_LESSON = {
  audio: "",
  content: [{ type: "p", text: "Bu mavzuning darsi tez orada qo'shiladi." }],
  questions: [],
  task: { title: "Amaliy ish", text: "Topshiriq tez orada qo'shiladi." },
};
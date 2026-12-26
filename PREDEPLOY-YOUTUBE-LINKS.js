// V9 admin panelining O'Z SAYTINGIZDA /admin sahifasi ochiq bo'lsin.
// DevTools Console: faqat o'qish, hech qanday yozuvni o'zgartirmaydi.
// V9 dagi videolarni alohida JSON sifatida saqlaydi.
(async () => {
  const r = await fetch('/api/admin/lessons', {
    credentials: 'same-origin',
    headers: {'X-Requested-With': 'saiko'}
  });
  if (!r.ok) throw Error("Admin hisobiga kiring.");
  const {lessons} = await r.json();
  const pattern = /^https:\/\/www\.youtube-nocookie\.com\/embed\/[A-Za-z0-9_-]{11}$/;
  const links = Object.fromEntries(Object.entries(lessons)
    .filter(([,v]) => pattern.test(v.video || ''))
    .map(([id,v]) => [id,v.video]));
  const blob = new Blob([JSON.stringify({links},null,2)], {type:'application/json'});
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'SAIKO-YOUTUBE-LINKS.json';
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
  console.log(Object.keys(links).length + ' ta YouTube havolasi saqlandi.');
})();

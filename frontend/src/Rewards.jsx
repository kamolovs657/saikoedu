import { FiZap, FiAward, FiCornerUpLeft } from "react-icons/fi";
import { useEffect, useRef } from "react";
import { api } from "./api.js";
import { STUDENT_COURSES as COURSES } from "./catalog";

const TOPIC_TITLE = Object.fromEntries(
  COURSES.flatMap((c) => c.sections.flatMap((s) => s.topics)).map((t) => [t.id, t.title])
);

/* ---------- Oltin konfetti ---------- */
export function Confetti() {
  const ref = useRef(null);
  useEffect(() => {
    const c = ref.current;
    const ctx = c.getContext("2d");
    const dpr = window.devicePixelRatio || 1;
    const W = (c.width = innerWidth * dpr);
    const H = (c.height = innerHeight * dpr);
    const colors = ["#d4af37", "#f3dc8b", "#fff3c4", "#ffffff", "#b8892a"];
    const bits = Array.from({ length: window.innerWidth<600?28:85 }, () => ({
      x: W / 2, y: H * 0.55, r: (3 + Math.random() * 5) * dpr,
      vx: (Math.random() - 0.5) * 22 * dpr, vy: (-8 - Math.random() * 16) * dpr,
      rot: Math.random() * 6, vr: (Math.random() - 0.5) * 0.4,
      color: colors[(Math.random() * colors.length) | 0],
    }));
    let raf, t = 0;
    const tick = () => {
      ctx.clearRect(0, 0, W, H);
      bits.forEach((b) => {
        b.vy += 0.45 * dpr; b.x += b.vx; b.y += b.vy; b.vx *= 0.99; b.rot += b.vr;
        ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(b.rot);
        ctx.fillStyle = b.color; ctx.fillRect(-b.r, -b.r / 2, b.r * 2, b.r);
        ctx.restore();
      });
      if (++t < 150) raf = requestAnimationFrame(tick);
    };
    tick();
    return () => cancelAnimationFrame(raf);
  }, []);
  return <canvas ref={ref} className="confetti" />;
}

/* ---------- Daraja, Coin, streak, reyting ---------- */
export function LevelCard({ data }) {
  if (!data) return null;
  const inLevel = data.xp % data.level_xp;
  return (
    <div className="level">
      <div className="level-top">
        <div className="level-badge">{data.level}</div>
        <div className="level-info">
          <b>{data.level}-daraja</b>
          <small>{data.xp} Coin · keyingi darajagacha {data.level_xp - inLevel} Coin</small>
        </div>
        <div className="level-chips">
          <span title="Ketma-ket kunlar"><FiZap/> {data.streak}</span>
          {data.rank && <span title="Reytingdagi o'rningiz"><FiAward/> #{data.rank}</span>}
        </div>
      </div>
      <div className="level-bar"><div style={{ width: `${(inLevel / data.level_xp) * 100}%` }} /></div>
    </div>
  );
}

export function Portrait({person,size=42}){
 const props={className:"portrait",style:{width:size,height:size}}
 return person.photo?<img {...props} loading="lazy" src={"/api/avatar/"+person.photo} alt=""/>:<span {...props}>{person.name?.split(" ").slice(0,2).map(w=>w[0]).join("").toUpperCase()}</span>
}
export function Leaderboard({board=[]}){
 return <div className="ranks">{board.map((b,i)=><div key={i} className={b.me?"mine":""}>
 <strong>#{i+1}</strong><Portrait person={b}/>
 <div><b>{b.name}{b.me?" (siz)":""}</b><small>{b.tests} test · {b.works} amaliy ish · {b.done} dars</small><small>Ustoz · {b.mentor}</small></div>
 <strong>{b.xp} Coin</strong>
 </div>)}</div>
}

/* ---------- Admin ishni tekshirgach chiqadigan oyna ---------- */
export function NewsModal({ news, onClose }) {
  if (!news?.length) return null;
  const s = news[0];
  const ok = s.status === "approved";
  const close = async () => {
    try { await api("seen", { ids: news.map((n) => n.id) }); } catch {}
    onClose();
  };
  return (
    <div className="news-back" onClick={close}>
      {ok && <Confetti />}
      <div className="news" onClick={(e) => e.stopPropagation()}>
        <div className="news-emoji">{ok ? <FiAward/> : <FiCornerUpLeft/>}</div>
        <h2>{ok ? "Amaliy ishingiz qabul qilindi!" : "Ishni qayta ko'rib chiqing"}</h2>
        <p className="news-topic">{TOPIC_TITLE[s.topic] || s.topic}</p>
        {ok && <div className="news-score">+{s.coins??s.score} <small>Coin</small></div>}
        {s.comment && <p className="news-comment">“{s.comment}”</p>}
        {news.length > 1 && <p className="muted">Yana {news.length - 1} ta yangi natija bor</p>}
        <button className="btn" onClick={close}>{ok ? "Zo'r, davom etaman" : "Tushunarli"}</button>
      </div>
    </div>
  );
}

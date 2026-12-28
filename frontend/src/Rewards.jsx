import StudentRooms,{MemberSummary} from './StudentRooms'
import { FiZap, FiAward, FiCornerUpLeft } from "react-icons/fi";
import {createPortal} from "react-dom"
import {PublicCard} from "./Campus"
import { useState, useEffect, useRef } from "react";
import { api } from "./api.js";
import { STUDENT_COURSES as COURSES } from "./catalog";

const TOPIC_TITLE = Object.fromEntries(
  COURSES.flatMap((c) => c.sections.flatMap((s) => s.topics)).map((t) => [t.id, t.title])
);

/* ---------- Oltin konfetti ---------- */
export function Confetti() {
  const ref = useRef(null);
  useEffect(() => {
    if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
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
          <b>{data.level}-daraja · {['Newbie','Junior Developer','Developer','Senior Developer','Architect','Master','Legendary Developer'][Math.max(0,Math.min(6,data.level-1))]}</b>
          <small>{data.xp} XP · keyingi darajagacha {data.level_xp - inLevel} XP</small>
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
 if(person.handle&&person.has_avatar)return <img {...props} loading="lazy" src={'/api/portfolio/'+person.handle+'/image/avatar'} alt=""/>
 return person.photo?<img {...props} loading="lazy" src={"/api/avatar/"+person.photo} alt=""/>:<span {...props}>{person.name?.split(" ").slice(0,2).map(w=>w[0]).join("").toUpperCase()}</span>
}
function RankProfile({student,close,edit,preview}){
 const ref=useRef()
 useEffect(()=>{const el=ref.current;el.showModal();return()=>el.close()},[])
 return createPortal(<dialog className="grad rank-sheet" aria-label="O‘quvchi profili" ref={ref} onCancel={close} onClick={e=>{if(e.target===ref.current)close()}}>
 <div><header><b>#{student.rank} · {student.xp} Coin</b><button onClick={close}>Yopish</button></header>
 {student.handle?<><h2>{student.name}</h2><PublicCard showcase handle={student.handle} interactive={!preview}/></>:<MemberSummary person={{key:student.member_key}}/>}
 {!student.me&&!preview&&student.member_key&&<StudentRooms contact={student.member_key}/>}
 {student.me&&!preview&&<button onClick={()=>{close();edit()}}>Profilimni sozlash</button>}
 </div></dialog>,document.body)
}
export function Leaderboard({board=[],edit,preview}){
 const [selected,pick]=useState(null)
 const [query,search]=useState('')
 const shown=board.filter(b=>(b.name+' '+(b.handle||'')).toLowerCase().includes(query.toLowerCase().trim().replace(/^@/,'')))
 return <section className="chart-board">
 <input type="search" aria-label="Reytingdan izlash" placeholder="Ism yoki @username" value={query} onChange={e=>search(e.target.value)}/>
 {!shown.length&&<p>O‘quvchi topilmadi.</p>}
 {shown.map(b=><button key={b.rank} className={'chart-row '+(b.me?'its-me':'')} onClick={()=>pick(b)}>
 <b>#{b.rank}</b><Portrait person={b}/>
 <span><strong>{b.name}{b.me?' (siz)':''}</strong><small>{b.handle?'@'+b.handle:b.me?'Profilimni sozlash':'O‘quvchi profili'}</small></span>
 <span><strong>{b.xp}</strong><small>Coin</small></span><span aria-hidden="true">›</span>
 </button>)}
 {selected&&<RankProfile student={selected} close={()=>pick(null)} edit={edit} preview={preview}/>}
 </section>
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

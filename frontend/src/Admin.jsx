import Safety from "./Safety"
import VideoCheck from "./VideoCheck"
import MemberPortrait from './MemberPortrait'
import DailyOverview from './DailyOverview'
import InviteDesk from './InviteDesk'
import {BillingAdmin} from './Billing'
import Connect,{Gifts} from './Connect'
import StudentRooms from './StudentRooms'
import MedalLab from './MedalLab'
import AdminCard,{OwnerShop} from './AdminCard'
import {StudioAdmin} from './Studio'
import Hub from "./Hub"
import {Chat,Reports} from "./Campus"
import {FiAward,FiMessageSquare,FiFlag,FiArrowRight,FiArrowLeft} from "react-icons/fi"
import "./adminNav.css"
import {uploadLesson} from "./upload.js"
import {Garland,Greeting} from "./Festival"
import Video from "./Video"
import {Value} from "./Practice";
import { Footer } from "./Layout.jsx";
import { useCallback, useEffect, useRef, useState } from "react";
import { api, prepare } from "./api.js";
import { FiBookOpen, FiLock, FiUnlock, FiRefreshCw, FiPlus, FiMinus, FiUsers, FiClipboard, FiCheckCircle, FiClock, FiPaperclip } from "react-icons/fi";
import { STUDENT_COURSES as COURSES } from "./catalog";

/* ======================= yordamchilar ======================= */

const ICONS = {
  home: "M3 11l9-8 9 8M5 10v10h5v-6h4v6h5V10",
  users: "M16 20v-2a4 4 0 00-4-4H6a4 4 0 00-4 4v2M9 10a4 4 0 100-8 4 4 0 000 8M22 20v-2a4 4 0 00-3-3.9M16 2.1a4 4 0 010 7.8",
  check: "M20 6L9 17l-5-5",
  star: "M12 2l3 6.9 7.5.7-5.7 5 1.7 7.4L12 18l-6.5 4 1.7-7.4-5.7-5 7.5-.7z",
  key: "M21 2l-2 2m-7.6 7.6a5.5 5.5 0 11-7.8 7.8 5.5 5.5 0 017.8-7.8zm0 0L15.5 7.5m0 0l3 3L22 7l-3-3m-3.5 3.5L19 4",
  bug: "M8 2l1.9 1.9M16 2l-1.9 1.9M9 7.1V6a3 3 0 016 0v1.1M12 20a6 6 0 01-6-6v-3a4 4 0 014-4h4a4 4 0 014 4v3a6 6 0 01-6 6zm0 0v-9M6 13H2m20 0h-4M3 6.5l3 2M21 6.5l-3 2M4 20l2.5-2.5M20 20l-2.5-2.5",
  out: "M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4M16 17l5-5-5-5M21 12H9",
  plus: "M12 5v14M5 12h14",
  zap: "M13 2L3 14h9l-1 8 10-12h-9z",
  search: "M11 19a8 8 0 100-16 8 8 0 000 16zm10 2l-4.3-4.3",
  x: "M18 6L6 18M6 6l12 12",
  copy: "M9 9h11v11H9zM5 15H4a1 1 0 01-1-1V4a1 1 0 011-1h10a1 1 0 011 1v1",
  eye: "M2 12s4-8 10-8 10 8 10 8-4 8-10 8S2 12 2 12zm10 3a3 3 0 100-6 3 3 0 000 6z",
};
const I = ({ n, s = 20 }) => (
  <svg className="ax-i" width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"><path d={ICONS[n]} /></svg>
);

const TOPICS = COURSES.flatMap((c) => c.sections.flatMap((s) => s.topics.map((t) => ({ ...t, course: c.title, section: s.title }))));
const TOPIC_TITLE = Object.fromEntries(TOPICS.map((t) => [t.id, t.title]));

const ago = (t) => {
  if (!t) return "hali kirmagan";
  const s = Math.max(0, Date.now() / 1000 - t);
  if (s < 60) return "hozirgina";
  if (s < 3600) return `${Math.floor(s / 60)} daqiqa oldin`;
  if (s < 86400) return `${Math.floor(s / 3600)} soat oldin`;
  return `${Math.floor(s / 86400)} kun oldin`;
};
const nameOf = (s) => s.name || s.phone;
const STATUS = {
  locked: ["Qulf", "lock"], open: ["Ochiq", "open"], passed: ["Test ✓", "pass"],
  submitted: ["Tekshiruvda", "wait"], done: ["Bajarildi", "done"],
};
const KIND = { login: "🔑", test: "📝", submit: "📤", review: "✅", points: "⭐", admin: "👤" };



const Avatar = ({s,size=48})=><MemberPortrait person={s} size={size}/>

const Empty = ({ icon = "✨", text }) => <div className="ax-empty"><span>{icon}</span>{text}</div>;
const Skeleton = () => <div className="ax-skel"><i /><i /><i /></div>;
const Title = ({ children, sub, right }) => (
  <div className="ax-title"><div><h2>{children}</h2>{sub && <p>{sub}</p>}</div>{right}</div>
);

/* ======================= asosiy ======================= */

const PAGES = [
  ["home", "Bosh"], ["users", "O'quvchilar"], ["check", "Ishlar"],
  ["star", "Sovg‘alar"], ["key", "Kirish"], ["bug", "Xatolar"], ["plus", "Darslar"],
  [FiAward,"Bitiruv loyihalari"],[FiMessageSquare,"Xabarlar"],[FiFlag,"Shikoyatlar"],
];

export default function Admin({ user, onLogout, onEnterAs }) {
 useEffect(()=>{window.dispatchEvent(new Event('entry-ready'))},[])
  const [card,setCard]=useState(null)
  const [idx, setIdx] = useState(0);
  const second = idx>=5;
  const [tick, setTick] = useState(0);
  const [students, setStudents] = useState([]);
  const [ov, setOv] = useState(null);
  const [toast, setToast] = useState(null);
  const [sheet, setSheet] = useState(null);
  const [creds, setCreds] = useState(null);
  const rail = useRef(null);

  const bump = useCallback(() => setTick((t) => t + 1), []);
  const say = useCallback((text, bad) => setToast({ text, bad, k: Date.now() }), []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2800);
    return () => clearTimeout(t);
  }, [toast]);

  useEffect(() => {
    api("admin/students").then((d) => setStudents(d.students)).catch((e) => say(e.message, true));
    api("admin/overview").then(result=>{setOv(result);if(!tick&&idx!==2)prepare('admin/submissions?status=pending','admin/medals')}).catch(e=>say(e.message,true));
  }, [tick, say]);

  // Har 30 soniyada jonli yangilanish
  useEffect(() => {
    const t = setInterval(()=>{if(!document.hidden)bump()}, 30000);
    return () => clearInterval(t);
  }, [bump]);

  const preloadTab=i=>{
    const paths={2:['admin/submissions?status=pending','admin/medals'],3:user.owner?['standings','admin/gifts']:['standings'],
      5:['admin/errors','admin/health'],6:['admin/lessons'],7:['admin/graduation'],9:['admin/reports']}
    if(paths[i]&&i!==idx)prepare(...paths[i])
  }
  useEffect(()=>{
    if(second){
      const ids=[setTimeout(()=>prepare('admin/lessons','admin/reports','admin/reels'),100),
        setTimeout(()=>prepare('admin/mentor-inbox','admin/studio','admin/mobile-news'),750),
        setTimeout(()=>prepare('admin/errors','admin/health'),1450)]
      return ()=>ids.forEach(clearTimeout)
    }
  },[second])
  useEffect(()=>{
    if(idx===1)prepare('admin/submissions?status=pending','admin/medals')
    else if(idx===2)preloadTab(3)
  },[idx,second])
  const goTo = i => {
    setIdx(i)
    rail.current?.scrollTo({left:i*rail.current.clientWidth,behavior:'instant'})
  }
  const onScroll = (e) => {
    const i = Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth);
    if (i !== idx) setIdx(i);
  };

  useEffect(() => {
    const key = (e) => {
      if (e.target.closest?.('dialog') || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName) || sheet) return;
      if (e.key === "ArrowRight") goTo(Math.min(PAGES.length - 1, idx + 1));
      if (e.key === "ArrowLeft") goTo(Math.max(0, idx - 1));
    };
    addEventListener("keydown", key);
    return () => removeEventListener("keydown", key);
  }, [idx, sheet]);

  // Kartalar ustida yoritish effekti
  const glow = (e) => {
    const el = e.target.closest?.(".ax-gl");
    if (!el) return;
    const r = el.getBoundingClientRect();
    el.style.setProperty("--mx", `${e.clientX - r.left}px`);
    el.style.setProperty("--my", `${e.clientY - r.top}px`);
  };

  const badge = [0, 0, ov?.pending || 0, 0, 0, ov?.errors_24h || 0];
  const [selected,setSelected]=useState(null)
  function navigate(student,course=null){
    history.pushState({student,course},"")
    setSheet(student);setSelected(course)
  }
  useEffect(()=>{
    function pop(e){setSheet(e.state?.student||null);setSelected(e.state?.course||null)}
    addEventListener("popstate",pop)
    return ()=>removeEventListener("popstate",pop)
  },[])
  const paymentButton=useRef(null)
  const shared={showBills:()=>paymentButton.current?.click(),owner:user.owner,say,bump,tick,students,ov,go:goTo,openStudent:navigate};


  return (
    <div className="ax" onPointerMove={glow}>
      <header className="ax-head">
        <div className="ax-brand">
          <span className="ax-mark"><img src="/saiko.png" alt="SAIKO EDU"/></span>
          <div>
            <b className="ax-shimmer">ADMIN PANEL</b>
            <small>SAIKO EDU</small>
          </div>
        </div>
        <Garland/><div className="ax-me">
          {user.owner&&<BillingAdmin buttonRef={paymentButton} receipts={ov?.receipts} bump={bump} say={say}/>}
          <span className="ax-live" title="Jonli ulanish" />{user.owner&&<a className="backup-link" href="/api/admin/backup" download title="Baza va yuklamalarni shaxsiy zaxiralash">Zaxira ZIP</a>}
          <AdminCard user={user} ov={ov} card={card} setCard={setCard} say={say}/>
          <button className="ax-icon" onClick={onLogout} aria-label="Chiqish" title="Chiqish"><I n="out" /></button>
        </div>
      </header>

      <div className="ax-rail" ref={rail} onScroll={onScroll}>
        <Slide active={idx===0}><Home {...shared} card={card} setCard={setCard} user={card?{...user,name:card.name}:user} /></Slide>
        <Slide active={idx===1}><Students owner={user.owner} {...shared} showCreds={setCreds} /></Slide>
        <Slide active={idx===2}><Works {...shared} active={idx === 2} /><MedalLab admin active={idx===2}/></Slide>
        <Slide active={idx===3}><Points active={idx===3} {...shared} /></Slide>
        <Slide active={idx===4}>{idx===4&&<Safety admin bump={bump}/>}<LoginAs {...shared} onEnterAs={onEnterAs} /></Slide>
        <Slide active={idx===5}><Errors {...shared} active={idx === 5} /></Slide>
        <Slide active={idx===6}><LessonManager say={say} active={idx===6} owner={user.owner}/></Slide>
        <Slide active={idx===7}>{idx===7&&<AwardDesk/>}</Slide>
        <Slide active={idx===8}>{idx===8&&<section className="grad tools"><Chat staff/><StudioAdmin/></section>}</Slide>
        <Slide active={idx===9}>{idx===9&&<section className="grad tools"><h2>Shikoyatlar</h2><Reports/></section>}</Slide>
      </div>
      <nav className="ax-dock admin-pages" aria-label="Admin bo‘limlari" data-page={second?2:1}>
        {PAGES.map(([Icon,name],i)=>(
          <button key={name} data-group={i<5?1:2} onPointerEnter={()=>preloadTab(i)} onFocus={()=>preloadTab(i)} aria-current={i===idx?"page":undefined} className={i===idx?"on":""} onClick={()=>goTo(i)}>
            {typeof Icon==="string"?<I n={Icon} s={22}/>:<Icon size={22}/>}
            <span>{name}</span>
            {badge[i]>0&&<em>{badge[i]>99?"99+":badge[i]}</em>}
          </button>
        ))}
        <button className="step-page" onPointerEnter={()=>preloadTab(second?0:7)} onClick={()=>goTo(second?0:7)}>
         {second?<FiArrowLeft size={23}/>:<FiArrowRight size={23}/>}<span>{second?'Oldingi':'Keyingi'}</span>
        </button>
      </nav>

      {sheet && (
        <StudentSheet key={sheet} selected={selected} choose={id=>navigate(sheet,id)} phone={sheet} onClose={()=>history.back()} say={say} bump={bump}
          showCreds={setCreds} onEnterAs={onEnterAs} />
      )}
      {creds && <Creds c={creds} onClose={() => setCreds(null)} say={say} />}
      {toast && <div key={toast.k} className={"ax-toast" + (toast.bad ? " bad" : "")}>{toast.text}</div>}
    </div>
  );
}

function Slide({children,active}){
  const [visited,mark]=useState(active)
  useEffect(()=>{if(active&&!visited)mark(true)},[active,visited])
  return <section className="ax-slide" aria-current={active}>
   {(active||visited)&&<div className="ax-in">{children}<Footer/></div>}
  </section>
}

/* ======================= Bosh ======================= */

function Chart({ series }) {
  const W = 320, H = 140, pad = 14;
  const max = Math.max(3, ...series.map((s) => Math.max(s.active, s.works)));
  const bw = (W - pad * 2) / series.length;
  const y = (v) => H - 26 - (v / max) * (H - 50);
  const pts = series.map((s, i) => `${pad + i * bw + bw / 2},${y(s.works)}`).join(" ");
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="ax-chart" role="img" aria-label="Haftalik faollik">
      <defs>
        <linearGradient id="axg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f3dc8b" /><stop offset="1" stopColor="#d4af37" stopOpacity=".15" />
        </linearGradient>
      </defs>
      {series.map((s, i) => (
        <g key={s.day}>
          <rect className="ax-bar" style={{ animationDelay: `${i * 70}ms` }} x={pad + i * bw + bw * 0.2} y={y(s.active)}
            width={bw * 0.6} height={H - 26 - y(s.active)} rx="6" fill="url(#axg)" />
          <text x={pad + i * bw + bw / 2} y={H - 8} textAnchor="middle" fontSize="9.5" fill="#928f86">{s.day}</text>
          {s.active > 0 && <text x={pad + i * bw + bw / 2} y={y(s.active) - 5} textAnchor="middle" fontSize="10" fill="#f3dc8b">{s.active}</text>}
        </g>
      ))}
      <polyline points={pts} fill="none" stroke="#8be0a8" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="ax-line" pathLength="1" />
      {series.map((s, i) => <circle key={i} cx={pad + i * bw + bw / 2} cy={y(s.works)} r="3" fill="#8be0a8" />)}
    </svg>
  );
}

function Stat({ icon, label, value, hot, onClick, i }) {
  const v = value;
  return (
    <button className={"ax-stat ax-gl ax-rise" + (hot ? " hot" : "")} style={{ "--i": i }} onClick={onClick}>
      <span className="ax-stat-ic"><I n={icon} /></span>
      <b>{v}</b>
      <small>{label}</small>
    </button>
  );
}

import {AwardDesk} from "./Graduation"
function Home({ ov, go, card, setCard, user, tick, students, openStudent, showBills, bump }) {
  const h = new Date().getHours();
  const hello = h < 6 ? "Xayrli tun" : h < 12 ? "Xayrli tong" : h < 18 ? "Xayrli kun" : "Xayrli kech";
  if (!ov) return <><Greeting/><Title>{hello}, {user.name||'Admin'}!</Title>
    <div className="ax-stats">
      <button className="ax-stat" onClick={()=>go(1)}><b>{user.quickStats?.students??'→'}</b><small>O‘quvchilar</small></button>
      <button className="ax-stat" onClick={()=>go(1)}><b>{user.quickStats?.active??'→'}</b><small>Bugun faol</small></button>
      <button className="ax-stat" onClick={()=>go(2)}><b>→</b><small>Amaliy ishlar</small></button>
      <button className="ax-stat" onClick={()=>go(6)}><b>→</b><small>Darslar</small></button>
    </div><Connect staff/></>;
  return (
    <>
      <Greeting/>
      {user.owner&&card&&<OwnerShop card={card} setCard={setCard}/>}
      <DailyOverview ov={ov} students={students} go={go} openStudent={openStudent} showBills={showBills} owner={user.owner} tick={tick} bump={bump}/>
      {user.owner&&<InviteDesk tick={tick}/>}
      <div className="ax-stats">
        <Stat i={1} icon="users" label="O'quvchilar" value={ov.students} onClick={() => go(1)} />
        <Stat i={2} icon="zap" label="Bugun faol" value={ov.active_today} onClick={() => go(1)} />
        <Stat i={3} icon="check" label="Tekshirilmagan" value={ov.pending} hot={ov.pending > 0} onClick={() => go(2)} />
        <Stat i={4} icon="bug" label="Xato · 24 soat" value={ov.errors_24h} hot={ov.errors_24h > 0} onClick={() => go(5)} />
      </div>

      <div className="ax-card ax-gl ax-rise" style={{ "--i": 5 }}>
        <div className="ax-card-h"><b>Haftalik faollik</b>
          <span className="ax-legend"><i className="g" />faol o'quvchi <i className="b" />yuborilgan ish</span></div>
        <Chart series={ov.series} />
      </div>

      <div className="ax-two">
        <div className="ax-card ax-gl ax-rise" style={{ "--i": 6 }}>
          <div className="ax-card-h"><b>Yetakchilar 🏆</b></div>
          {ov.board.map((b, i) => (
            <div className="ax-lb" key={b.phone}>
              <span>{["🥇", "🥈", "🥉"][i] || i + 1}</span><Avatar s={b} size={42}/><em>{b.name}</em><b>{b.xp} Coin</b>
            </div>
          ))}
          {!ov.board.length && <Empty icon="🏆" text="Hali o'quvchi yo'q" />}
        </div>
        <div className="ax-card ax-gl ax-rise" style={{ "--i": 7 }}>
          <div className="ax-card-h"><b>Jonli lenta</b><span className="ax-live" /></div>
          <div className="ax-feed">
            {ov.feed.map((f, i) => (
              <div key={i}><span>{KIND[f.kind] || "•"}</span>
                <p><b>{f.who}</b> {f.text}<small>{ago(f.created)}</small></p></div>
            ))}
            {!ov.feed.length && <Empty icon="🌙" text="Hozircha harakat yo'q" />}
          </div>
        </div>
      </div>
      <Connect staff/>
      {user.owner&&<details><summary>SAIKO · sinov hisoblari</summary>
 {['1','2','clean'].map(action=><button key={action} style={{padding:14,margin:6}} onClick={async e=>{
 if(action==='clean'&&!confirm('Faqat SAIKO QA 1 va SAIKO QA 2 hisoblarini o‘chirish?'))return
 e.currentTarget.disabled=true
 try{await api('admin/qa-reel-check',{action});location.assign(action==='clean'?'/admin':'/student')}catch(e){alert(e.message)}
 }}>{action==='clean'?'Ikkala sinov hisobini o‘chirish':'SAIKO QA '+action}</button>)}</details>}
 <StudentRooms admin/>
      <Hub staff/>
    </>
  );
}

/* ======================= O'quvchilar ======================= */

function Students({ owner,tick,students, ov, say, bump, openStudent, showCreds }) {
  const [adding, setAdding] = useState(false);
  const [form, setForm] = useState({ name: "", code: "998", number: "", password: "", role: "user" });
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState("all");
  const [reviewPhone, setReviewPhone] = useState(null);
  const [busy, setBusy] = useState(false);
  const total = TOPICS.length;
  const list = students.filter(s => (filter === "all" || (filter === "pending" ? s.pending > 0 : s.reviewed > 0)) && (s.name + s.phone).toLowerCase().replace(/\s/g, "").includes(q.toLowerCase().replace(/\s/g, "")));

  async function add(e) {
    e.preventDefault();
    setBusy(true);
    try {
      const r = await api("admin/students", form);
      showCreds({ title: form.role==="admin"?"Admin qo‘shildi":"O‘quvchi qo‘shildi", ...r });
      setForm({ ...form, name: "", number: "", password: "",days:"",role:"user",birth_date:"" });
      setAdding(false);
      bump();
    } catch (err) { say(err.message, true); }
    setBusy(false);
  }

  return (
    <>
      <Title sub={`Jami ${students.length} ta`} right={
        <button className="ax-btn" onClick={() => setAdding(!adding)}>
          <I n={adding ? "x" : "plus"} s={18} />{adding ? "Yopish" : "Yangi"}
        </button>}>O'quvchilar</Title>

      {owner&&<Team tick={tick} say={say} bump={bump}/>}
      {adding && (
        <form className="ax-card ax-gl ax-pop" onSubmit={add}>
          <label className="ax-l">Ism familiya</label>
          <input className="ax-input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })}
            placeholder="Masalan: Ali Valiyev" required autoFocus />
          {form.role==="user"&&<BirthField value={form} change={setForm}/>}
          <label className="ax-l">Telefon raqam (bu uning logini bo'ladi)</label>
          <div className="ax-phone">
            <select className="ax-input" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })}>
              {["998", "7", "992", "996", "993", "90", "971", "82", "49", "44", "1"].map((c) => <option key={c}>{c}</option>)}
            </select>
            <input className="ax-input" inputMode="numeric" placeholder="90 123 45 67" value={form.number}
              onChange={(e) => setForm({ ...form, number: e.target.value })} required />
          </div>
          <label className="ax-l" htmlFor="new-account-password">Parol</label>
          <button className="ax-btn ghost" type="button" onClick={()=>{
            const bytes=crypto.getRandomValues(new Uint8Array(15))
            setForm({...form,password:btoa(String.fromCharCode(...bytes))})
          }}>Tasodifiy parol yaratish</button>
          <input id="new-account-password" autoComplete="new-password" className="ax-input" type="password" minLength={8} maxLength={128} required value={form.password} onChange={e=>setForm({...form,password:e.target.value})}/><select className="ax-input" value={form.role} onChange={e=>setForm({...form,role:e.target.value})}><option value="user">O‘quvchi</option>{owner&&<option value="admin">Admin</option>}</select>{form.role==="user"&&<label className="ax-l">Kirish muddati (kun)<input type="number" min="1" max="3650" className="ax-input" placeholder="Bo‘sh bo‘lsa muddatsiz" value={form.days||""} onChange={e=>setForm({...form,days:e.target.value})}/></label>}<button className="ax-btn big" disabled={busy}>{busy ? "Yaratilmoqda..." : "Login va parol yaratish"}</button>
        </form>
      )}

      <div className="ax-search"><I n="search" s={18} />
        <input placeholder="Ism yoki raqam bo'yicha qidirish" value={q} onChange={(e) => setQ(e.target.value)} /></div>

      <div className="ax-review-tabs" role="group" aria-label="O‘quvchilar filtri">
        {[["all", "Barchasi", FiUsers, students.length], ["pending", "Uyga vazifalar", FiClipboard, students.filter(s=>s.pending>0).length], ["reviewed", "Tekshirilgan", FiCheckCircle, students.filter(s=>s.reviewed>0).length]].map(([id,label,Icon,count])=><button key={id} aria-pressed={filter===id} className={filter===id?"on":""} onClick={()=>setFilter(id)}><Icon/> {label} <span>{count}</span></button>)}
      </div>
      <div className="ax-list">
        {list.map((s, i) => (
          <button key={s.phone} className="ax-st ax-gl" style={{ "--i": Math.min(i, 10) }} onClick={() => filter === "all" ? openStudent(s.phone) : setReviewPhone(s.phone)}>
            <Avatar s={s} />
            <div className="ax-st-body">
              <b>{nameOf(s)}{s.blocked ? <em className="ax-chip bad">bloklangan</em> : null}</b>
              <small>{s.phone} · {ago(s.last_seen)}</small>
              <small>{duration(s)}</small>
              {s.latest_work&&<small>Amaliy ish · {ago(s.latest_work)}</small>}
              <div className="ax-prog"><i style={{ width: `${(s.done / total) * 100}%` }} /></div>
            </div>
            <div className="ax-st-side">
              <span className="ax-xp">{s.xp} Coin</span>
              {s.pending > 0 && <span className="ax-chip warn">{s.pending} ish</span>}
            </div>
          </button>
        ))}
        {!list.length && <Empty icon="🔍" text={students.length ? "Hech narsa topilmadi" : "Birinchi o'quvchini qo'shing"} />}
      </div>
      {reviewPhone && <div className="ax-back" onClick={()=>setReviewPhone(null)}><div className="ax-sheet" onClick={e=>e.stopPropagation()}><button className="ax-icon ax-close" onClick={()=>setReviewPhone(null)} aria-label="Yopish"><I n="x"/></button><h3>{students.find(s=>s.phone===reviewPhone)?.name || reviewPhone}</h3><Works active={true} tick={0} say={say} bump={bump} phone={reviewPhone} initialAll={filter==="reviewed"}/></div></div>}
    </>
  );
}

/* ----- o'quvchi oynasi ----- */

function BirthField({value,change}) {
  const today = new Date(Date.now()+5*3600000).toISOString().slice(0,10)
  return <label className="ax-l" style={{gridColumn:'1 / -1'}}>
    Tug‘ilgan sana (ixtiyoriy)
    <input className="ax-input" type="date" max={today} value={value.birth_date||""}
      onChange={e=>change({...value,birth_date:e.target.value})}/>
    <small>Kun, oy va yil barcha o‘quvchilarga profilda ko‘rinadi.</small>
  </label>
}

function StudentSheet({ selected,choose,phone, onClose, say, bump, showCreds, onEnterAs }) {
  const [d, setD] = useState(null);
  const [loadError, setLoadError] = useState("");
  const [edit, setEdit] = useState(null);
  const [del, setDel] = useState(false);
  const [courseTab, setCourseTab] = useState(false);
  const url = `admin/student/${encodeURIComponent(phone.replace(/^\+/,""))}`;

  const revisionId=useRef(0);
  const load = useCallback(() => { const id=++revisionId.current; setLoadError(""); return api(`admin/student-detail?phone=${encodeURIComponent(phone.replace(/^\+/,""))}`).then((r) => {
    if(id!==revisionId.current)return;
    setD(r);
    setEdit((e) => e || { name: r.student.name, birth_date:r.student.birth_date||"", number: r.student.phone.replace(/^\+/, "") });
  }).catch((e) => { if(id!==revisionId.current)return; setLoadError(e.message); say(e.message, true); }); }, [phone, say]);
  useEffect(() => { load(); }, [load]);

  const [saving,setSaving]=useState(false)
  const submitting=useRef(false)
  const act = async (path, body = {}, ok) => {
    if(submitting.current)return
    submitting.current=true
    setSaving(true)
    try {
      const r = await api(`${url}/${path}`, body);
      if (ok) say(ok);
      if(path!=="topic") bump();
      if(path==="topic") await load();
      return r;
    } catch (e) { say(e.message, true); }
    finally {submitting.current=false;setSaving(false)}
  };
  const topic = (t, action, ok) => act("topic", { topic: t, action }, ok);

  async function save(e) {
    e.preventDefault();
    const digits = edit.number.replace(/\D/g, "");
    const code = digits.startsWith("998") || (phone.startsWith("+998") && digits.length===9) ? "998" : "";
    const r = await act("update", { name: edit.name, birth_date:edit.birth_date, code, number: digits }, "Saqlandi ✓");
    if (!r) return;
    if (r.phone !== phone) onClose();
    else load();
  }

  if (!d) return <div className="ax-back" onClick={onClose}><div className="ax-sheet" onClick={e=>e.stopPropagation()}>{loadError ? <><p role="alert">{loadError}</p><button className="ax-btn" onClick={load}>Qayta urinish</button><button className="ax-btn ghost" onClick={onClose}>Orqaga</button></> : <div className="sc-loader" role="status"><img src="/saiko.png" width="72" height="72" alt="SAIKO EDU"/> Profil yuklanmoqda…</div>}</div></div>;
  const s = d.student;
  const course=COURSES.find(c=>c.id===selected&&d.courses.includes(c.id))
  const next=course?.sections.flatMap(x=>x.topics).find(t=>d.topics[t.id]?.status==="locked")


  return (
    <div className="studentPage" key={selected||phone}>
      <div className="studentInner" aria-busy={saving}>
        {loadError&&<div role="alert">{loadError} <button className="ax-btn" onClick={load}>Qayta yuklash</button></div>}
        <button className="ax-btn ghost" onClick={onClose}>‹ {selected?"O‘quvchiga qaytish":"O‘quvchilar"}</button>
        {!selected&&<>
        <div className="ax-sh-head">
          <Avatar s={s} size={74} />
          <div>
            <h3>{nameOf(s)}</h3>
            <small>{s.phone}</small>
            <div className="ax-chips">
              <span className="ax-chip">{d.xp} Coin</span>
              <span className="ax-chip">🔥 {d.streak} kun</span>
              <span className="ax-chip">{ago(s.last_seen)}</span>
              {s.blocked ? <span className="ax-chip bad">bloklangan</span> : null}
            </div>
          </div>
        </div>

        <form key={s.photo+s.mentor} className="profileForm" onSubmit={async e=>{
          e.preventDefault();const f=new FormData(e.currentTarget)
          if(e.nativeEvent.submitter?.value==="remove"){f.delete("photo");f.set("remove","1")}
          await act("profile",f,"Profil saqlandi");load()
        }}>
          <label>Mas’ul ustoz<input className="ax-input" name="mentor" defaultValue={s.mentor||"Saidbek · Saiko"} required/></label>
          <label>Profil rasmi · 5 MB gacha<input name="photo" type="file" accept="image/png,image/jpeg,image/webp"/></label>
          <button className="ax-btn">Profilni saqlash</button>
          {s.photo&&<button className="ax-btn ghost" value="remove">Rasmni olib tashlash</button>}
        </form>
        <div className="assigned">{COURSES.filter(c=>d.courses.includes(c.id)).map(c=><button key={c.id} onClick={()=>choose(c.id)}><b>{c.title}</b><small>{c.sections.length} bo‘lim · Sozlash →</small></button>)}</div>
        <button className="ax-btn" onClick={()=>setCourseTab(v=>!v)}><FiBookOpen/> Kurslar ({d.courses?.length || 0})</button>
        {courseTab && <div className="ax-sec"><div className="ax-sec-h">Kurs biriktirish va olib tashlash</div>{COURSES.map(c=>{const enabled=d.courses?.includes(c.id);return <div className="ax-tp" key={c.id}><div className="ax-tp-top"><strong>{c.title}</strong><span>{enabled?'Biriktirilgan':'Biriktirilmagan'}</span></div><button className="ax-btn ghost" onClick={async()=>{if(enabled&&!confirm('Kurs olib tashlansinmi? Natijalar saqlanadi.'))return;await act('course',{course:c.id,enabled:!enabled},enabled?'Kurs olib tashlandi':'Kurs biriktirildi');load();}}>{enabled?<FiMinus/>:<FiPlus/>}{enabled?'Olib tashlash':'Kurs qo‘shish'}</button></div>})}</div>}
        <div className="ax-acts">
          <button className="ax-btn" onClick={async () => { const r = await api("admin/impersonate?entry=1", { phone }); onEnterAs(r); }}>
            <I n="eye" s={17} />Uning ko'zi bilan kirish</button>
          <button className="ax-btn ghost" onClick={async () => {
            const password = prompt("Yangi parol (kamida 8 belgi)"); if (!password) return; const r = await act("password", {password}); if (r) showCreds({ title: "Yangi parol 🔑", name: nameOf(s), phone, password: r.password });
          }}>Parolni yangilash</button>
          <button className="ax-btn ghost" onClick={async () => { await act("block", { blocked: !s.blocked }, s.blocked ? "Blokdan chiqarildi" : "Bloklandi"); load(); }}>
            {s.blocked ? "Blokdan chiqarish" : "Bloklash"}</button>
        </div>

        <h4 className="ax-h4">Umumiy muddat · Toshkent</h4>
        {!!d.paid_terms?.length&&<><p>To‘langan kurslar alohida muddat bilan ishlaydi.</p>
        {d.paid_terms.map(t=><p key={t.course}>{COURSES.find(c=>c.id===t.course)?.title||t.course} · {new Date(t.expires*1000).toLocaleString('uz-UZ',{timeZone:'Asia/Tashkent'})}</p>)}</>}
        <form key={`${s.access_start}-${s.access_end}`} className="ax-edit" onSubmit={async e=>{e.preventDefault();const f=new FormData(e.currentTarget);await act("access",{start:f.get("start"),end:f.get("end")},"Muddat saqlandi");load();}}>
          <label>Boshlanish <input className="ax-input" type="datetime-local" name="start" defaultValue={s.access_start||""}/></label>
          <label>Tugash <input className="ax-input" type="datetime-local" name="end" defaultValue={s.access_end||""}/></label>
          <button className="ax-btn">Muddatni saqlash</button>
        </form>
        <h4 className="ax-h4">Ma'lumotlarni o'zgartirish</h4>
        <form onSubmit={save} className="ax-edit">
          <BirthField value={edit} change={setEdit}/>
          <input className="ax-input" value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} placeholder="Ism" required />
          <input className="ax-input" value={edit.number} inputMode="numeric" onChange={(e) => setEdit({ ...edit, number: e.target.value })} placeholder="Telefon" required />
          <button className="ax-btn">Saqlash</button>
        </form>

        </>}
        {course&&<><h2>{course.title}</h2><p>{nameOf(s)} · {s.phone}</p>
          {next&&<button className="ax-btn big" onClick={()=>topic(next.id,"unlock","Dars ochildi")}>Keyingi darsni ochish · {next.id}</button>}</>}
        {course && course.sections.map((sec) => (
          <details key={sec.id} className="ax-sec">
            <summary className="ax-sec-h">{sec.title} · {sec.topics.length} dars</summary>
            {sec.topics.some(t=>d.topics[t.id]?.status==="locked")&&<button className="ax-btn ghost" onClick={()=>topic(sec.topics.find(t=>d.topics[t.id]?.status==="locked").id,"unlock","Dars ochildi")}>Bo‘limdagi keyingi darsni ochish</button>}
            {sec.topics.map((t) => {
              const info = d.topics[t.id];
              if(!info||!STATUS[info.status])return null;
              const [label, cls] = STATUS[info.status];
              return (
                <div className="ax-tp" key={t.id}>
                  <div className="ax-tp-top">
                    <span>{t.title}</span>
                    <em className={"ax-chip " + cls}>{info.test_skipped?"Test o‘tkazildi":label}</em>
                  </div>
                  <div className="ax-tp-act">
                    {info.has_test && <small>{"❤️".repeat(info.tries_left)||"Jon qolmadi"}{info.best ? ` · eng yaxshi ${info.best}` : ""}</small>}
                    {info.status === "locked" && <button onClick={() => topic(t.id, "unlock", "Dars ochildi")}><FiUnlock/> Ochish</button>}
                    {info.status !== "locked" && <button onClick={() => topic(t.id, "lock", "Dars qulflandi")}><FiLock/> Qulflash</button>}
                    {info.status !== "done" && <button onClick={() => topic(t.id, "done", "Bajarildi deb belgilandi")}>Bajarildi</button>}
                    {info.has_test && info.status==="open" && !info.test_skipped && <button className="skip-test" onClick={()=>{if(confirm("Test o‘tkaziladi. Test balli va Coin berilmaydi. Davom etilsinmi?"))topic(t.id,"skip_test","Test o‘tkazildi · ball berilmadi")}}>⏩ Testni o‘tkazib yuborish</button>}
                    {info.test_skipped && info.status==="passed" && <button onClick={()=>topic(t.id,"unskip_test","Test qayta majburiy qilindi")}>Testni qaytarish</button>}

                    {info.attempts>0&&<button onClick={()=>topic(t.id,"life","Jon qo‘shildi")}>+1 ❤️</button>}
                    {info.attempts > 0 && <button onClick={() => topic(t.id, "reset", "Urinishlar yangilandi")}>Test urinishlarini tiklash</button>}
                    <button className="danger" onClick={() => {if(confirm("Bu mavzuning test natijalari, amaliy ishlari va ballari o‘chadi. Qaytadan boshlansinmi?")) topic(t.id, "wipe", "Mavzu qayta boshlandi");}}><FiRefreshCw/> Qaytadan boshlash</button>
                  </div>
                </div>
              );
            })}
          </details>
        ))}
        {!selected&&<>
        {d.subs.length > 0 && <>
          <h4 className="ax-h4">Amaliy ishlari</h4>
          {d.subs.map((x) => (
            <div className="ax-row" key={x.id}>
              <span>{TOPIC_TITLE[x.topic] || x.topic}<small>{ago(x.created)}</small></span>
              <em className={"ax-chip " + (x.status === "approved" ? "done" : x.status === "rejected" ? "bad" : "wait")}>
                {x.status === "approved" ? `${x.score} ball` : x.status === "rejected" ? "qaytarilgan" : "kutmoqda"}</em>
            </div>
          ))}
        </>}

        {d.points.length > 0 && <>
          <h4 className="ax-h4">Coin tarixi</h4>
          {d.points.map((p, i) => (
            <div className="ax-row" key={i}>
              <span>{p.reason}<small>{ago(p.created)}</small></span>
              <b className={p.delta > 0 ? "plus" : "minus"}>{p.delta > 0 ? "+" : ""}{p.delta}</b>
            </div>
          ))}
        </>}

        <div className="ax-danger">
          {!del ? <button className="ax-btn ghost red" onClick={() => setDel(true)}>O'quvchini o'chirish</button> : (
            <>
              <p>Profil va ishlar arxivga o‘tadi. Kirish bo‘limidan 30 kun ichida tiklay olasiz.</p>
              <button className="ax-btn ghost" onClick={() => setDel(false)}>Bekor qilish</button>
              <button className="ax-btn red" onClick={async () => { if(await act("delete", {}, "Arxivga olindi")) onClose(); }}>Arxivga o‘tkazish</button>
            </>
          )}
        </div>
      </>}
      </div>
    </div>
  );
}

function Creds({ c, onClose, say }) {
  const text = `SAIKO EDU\nLogin: ${c.phone}\nParol: ${c.password}`;
  const copy = async () => {
    try { await navigator.clipboard.writeText(text); say("Nusxa olindi ✓"); } catch { say("Nusxa olib bo'lmadi, qo'lda yozib oling", true); }
  };
  return (
    <div className="ax-back" style={{ zIndex: 70 }} onClick={onClose}>
      <div className="ax-modal ax-pop" onClick={(e) => e.stopPropagation()}>
        <h3>{c.title}</h3>
        <p className="ax-muted">{c.name}</p>
        <div className="ax-cred"><small>Login</small><b>{c.phone}</b></div>
        <div className="ax-cred gold"><small>Parol</small><b>{c.password}</b></div>
        <p className="ax-muted">Parol faqat hozir ko'rinadi. O'quvchiga yuboring.</p>
        <div className="ax-acts">
          <button className="ax-btn" onClick={copy}><I n="copy" s={17} />Nusxa olish</button>
          <button className="ax-btn ghost" onClick={onClose}>Yopish</button>
        </div>
      </div>
    </div>
  );
}

/* ======================= Amaliy ishlar ======================= */

function Work({ w, say, bump, done }) {
  const [score, setScore] = useState(80);
  const [comment, setComment] = useState("");
  const [busy, setBusy] = useState(false);
  const [gone, setGone] = useState(false);
  const pending = w.status === "pending";

  async function review(approve) {
    setBusy(true);
    try {
      await api(`admin/submissions/${w.id}/review`, { approve, score, comment });
      say(approve ? `Qabul qilindi: +${Math.floor(score/10)} Coin 🎉` : "Qaytarildi");
      setGone(true);
      setTimeout(() => { done(); bump(); }, 350);
    } catch (e) { say(e.message, true); setBusy(false); }
  }

  const file = `/api/file/${w.id}`;
  return (
    <div className={"ax-work ax-gl" + (gone ? " gone" : "")}>
      <div className="ax-work-h">
        <Avatar s={w} size={38} />
        <div><b>{nameOf(w)}</b><small>{TOPIC_TITLE[w.topic] || w.topic} · {ago(w.created)}</small></div>
        {!pending && <em className={"ax-chip " + (w.status === "approved" ? "done" : "bad")}>{w.status === "approved" ? `${w.score} ball` : "qaytarilgan"}</em>}
      </div>
      <Solutions topic={w.topic}/>
      {w.kind === "image" && <a href={file} target="_blank" rel="noreferrer"><img className="ax-prev" src={file} alt={w.filename} loading="lazy" /></a>}
      {w.kind === "video" && <video className="ax-prev" src={file} controls playsInline preload="metadata" />}
      {w.kind === "file" && <a className="ax-file" href={file} download><FiPaperclip/> {w.filename}<small>yuklab olish</small></a>}
      {w.note && <p className="ax-muted">O‘quvchi izohi: {w.note}</p>}
      {w.comment && !pending && <p className="ax-muted">“{w.comment}”</p>}

      {pending && (
        <>
          <div className="ax-score">
            <b>{score}</b><small>ball · +{Math.floor(score/10)} Coin</small>
            <input type="range" min="0" max="100" step="5" value={score} onChange={(e) => setScore(+e.target.value)} />
          </div>
          <div className="ax-quick">{[100, 90, 80, 60, 40].map((n) => (
            <button key={n} className={n === score ? "on" : ""} onClick={() => setScore(n)}>{n}</button>))}</div>
          <input className="ax-input" placeholder="Izoh (ixtiyoriy)" value={comment} maxLength={300} onChange={(e) => setComment(e.target.value)} />
          <div className="ax-acts">
            <button className="ax-btn big" disabled={busy} onClick={() => review(true)}>✓ Qabul qilish</button>
            <button className="ax-btn ghost red" disabled={busy} onClick={() => review(false)}>Qaytarish</button>
          </div>
        </>
      )}
    </div>
  );
}

function Works({ active, tick, say, bump, phone, initialAll=false }) {
  const [list, setList] = useState(null);
  const [all, setAll] = useState(initialAll);
  const [revision,setRevision]=useState(0);
  useEffect(() => {
    if (!active) return;
    api(`admin/submissions?${new URLSearchParams({...(!all?{status:"pending"}:{}),...(phone?{phone}: {})})}`).then((d) => setList(d.submissions)).catch((e) => say(e.message, true));
  }, [active, all, tick, phone, revision]); // eslint-disable-line
  return (
    <>
      <Title sub="Rasm, video yoki faylni ko'rib, ball qo'ying" right={
        <div className="ax-seg">
          <button className={!all ? "on" : ""} onClick={() => setAll(false)}>Kutayotgan</button>
          <button className={all ? "on" : ""} onClick={() => setAll(true)}>Hammasi</button>
        </div>}>Amaliy ishlar</Title>
      {!list ? <Skeleton /> : list.map((w) => (
        <Work key={w.id + w.status} w={w} say={say} bump={bump} done={() => {setList(l=>l.filter(x=>x.id!==w.id));setRevision(v=>v+1);}} />
      ))}
      {list && !list.length && <Empty icon="🎬" text="Tekshiriladigan ish yo'q. Dam oling!" />}
    </>
  );
}

/* ======================= Coin ======================= */

const DELTAS = [5, 10, 20, 50, -5, -10];
const REASONS = ["Faollik uchun", "Amaliy ishga bonus", "Testda yordam", "Intizom jarimasi", "Xato uchun"];

function Points({ owner,active,tick,students, say, bump }) {
  const [phone, setPhone] = useState("");
  const [delta, setDelta] = useState(10);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const sel = students.find((s) => s.phone === phone);
  const [top,setTop]=useState([])
  useEffect(()=>{
    if(!active)return
    const update=()=>{if(!document.hidden)api("standings").then(r=>setTop(r.board)).catch(e=>say(e.message,true))}
    update();const id=setInterval(update,15000);return ()=>clearInterval(id)
  },[active,tick]);
  const max = Math.max(1, top[0]?.xp || 1);

  async function send(e) {
    e.preventDefault();
    if (!sel) return say("Avval o'quvchini tanlang", true);
    setBusy(true);
    try {
      const r = await api("admin/points", { phone, delta, reason });
      say(`${nameOf(sel)}: ${delta > 0 ? "+" : ""}${delta} → jami ${r.xp} Coin ⭐`);
      setReason("");
      bump();
    } catch (err) { say(err.message, true); }
    setBusy(false);
  }

  return (
    <>
      <Title sub="O‘quvchini tanlang va mukofot yuboring">Sovg‘alar</Title>
      <form className="ax-card ax-gl" onSubmit={send}>
        <label className="ax-l">O'quvchi</label>
        <select className="ax-input" value={phone} onChange={(e) => setPhone(e.target.value)} required>
          <option value="">Tanlang...</option>
          {students.map((s) => <option key={s.phone} value={s.phone}>{nameOf(s)} — {s.xp} Coin</option>)}
        </select>

        {owner&&active&&<Gifts phone={phone} name={sel?nameOf(sel):''} say={say}/>}
        <h3>Coin</h3>
        <div className="ax-delta">
          <button type="button" onClick={() => setDelta((d) => d - 1 || -1)}>−</button>
          <b className={delta > 0 ? "plus" : "minus"}>{delta > 0 ? "+" : ""}{delta}</b>
          <button type="button" onClick={() => setDelta((d) => d + 1 || 1)}>+</button>
        </div>
        <div className="ax-quick">{DELTAS.map((n) => (
          <button type="button" key={n} className={n === delta ? "on" : ""} onClick={() => setDelta(n)}>{n > 0 ? "+" : ""}{n}</button>))}</div>

        <label className="ax-l">Sabab</label>
        <input className="ax-input" value={reason} maxLength={80} onChange={(e) => setReason(e.target.value)} placeholder="Masalan: testda xato qildi" />
        <div className="ax-quick wrap">{REASONS.map((r) => <button type="button" key={r} onClick={() => setReason(r)}>{r}</button>)}</div>

        {sel && <p className="ax-muted">Coin: {sel.xp} → <b>{sel.xp + delta}</b></p>}
        <button className="ax-btn big" disabled={busy}>{busy ? "..." : "Coinni qo'llash"}</button>
      </form>

      <div className="ax-card ax-gl">
        <div className="ax-card-h"><b>Reyting 🏆</b></div>
        {top.map((s, i) => (
          <div className="ax-rank" key={i}>
            <span>{["🥇", "🥈", "🥉"][i] || i + 1}</span>
            <Avatar s={s} size={46}/>
            <div><em>{nameOf(s)}{s.tests!=null&&<> · {s.tests} test · {s.works} ish</>}{s.mentor&&' · '+s.mentor}</em><div className="ax-prog"><i style={{ width: `${(s.xp / max) * 100}%` }} /></div></div>
            <b>{s.xp} Coin</b>
          </div>
        ))}
        {!top.length && <Empty icon="🏆" text="Hali o'quvchi yo'q" />}
      </div>
    </>
  );
}

/* ======================= Kirish ======================= */

function LoginAs({ students, onEnterAs, say }) {
  const [q, setQ] = useState("");
  const list = students.filter((s) => (s.name + s.phone).toLowerCase().includes(q.toLowerCase().replace(/\s/g, "")));
  async function enter(s) {
    try { onEnterAs(await api("admin/impersonate?entry=1", { phone: s.phone })); } catch (e) { say(e.message, true); }
  }
  return (
    <>
      <Title sub="O'quvchi nimani ko'rsa, o'shani ko'ring. Parol kerak emas">O'quvchi sifatida kirish</Title>
      <div className="ax-search"><I n="search" s={18} />
        <input placeholder="Qidirish" value={q} onChange={(e) => setQ(e.target.value)} /></div>
      <div className="ax-list">
        {list.map((s, i) => (
          <div key={s.phone} className="ax-st ax-gl" style={{ "--i": Math.min(i, 10) }}>
            <Avatar s={s} />
            <div className="ax-st-body"><b>{nameOf(s)}</b><small>{s.phone}</small></div>
            <button className="ax-btn" onClick={() => enter(s)}><I n="eye" s={17} />Kirish</button>
          </div>
        ))}
        {!list.length && <Empty icon="👀" text="O'quvchi topilmadi" />}
      </div>
    </>
  );
}

/* ======================= Xatolar ======================= */

const fmtUp = (s) => (s < 3600 ? `${Math.floor(s / 60)} daq` : s < 86400 ? `${Math.floor(s / 3600)} soat` : `${Math.floor(s / 86400)} kun`);

function errorTitle(e){
 const match=e.message?.match(/failed to fetch dynamically imported module:.*\/assets\/([\w]+)-/i)
 if(match){
  const section={Site:'O‘quvchi kabineti',RoomCall:'Guruh qo‘ng‘irog‘i',Lesson:'Dars',Admin:'Admin paneli',Account:'Kirish sahifasi'}[match[1]]||'Sahifa'
  return section+' yuklanmadi. Internet uzilgan yoki sahifa eski versiyada qolgan bo‘lishi mumkin.'
 }
 if(e.diagnostic==='HiBrowser')return 'HiBrowser ichki funksiyasi ishlamadi.'
 if(e.diagnostic==='Manbasi noma’lum')return 'Brauzer xato manbasini ko‘rsatmadi.'
 return e.message
}

function Errors({ active, tick, say, bump }) {
  const [filter,search]=useState(''),[source,select]=useState('')
  useEffect(()=>{
   if(!active)return
   const timer=setInterval(()=>{if(!document.hidden)api('admin/errors').then(d=>setList(d.errors)).catch(()=>{})},60000)
   return ()=>clearInterval(timer)
  },[active])
  const [list, setList] = useState(null);
  const [h, setH] = useState(null);
  const [open, setOpen] = useState(null);
  useEffect(() => {
    if (!active) return;
    api("admin/errors").then((d) => setList(d.errors)).catch((e) => say(e.message, true));
    api("admin/health").then(setH).catch(() => {});
  }, [active, tick]); // eslint-disable-line
  return (
    <>
      <Title sub="Oxirgi 24 soatdagi sayt va server xatolari hisoblanadi. Tafsilot uchun yozuvni bosing." right={
        list?.length > 0 && <button className="ax-btn ghost" onClick={async () => { await api("admin/errors/clear", {}); setList([]); bump(); say("Tozalandi"); }}>Tozalash</button>}>
        Xatolar</Title>
      {h && (
        <div className="ax-health">
          <div><b>{fmtUp(h.uptime)}</b><small>server ishlayapti</small></div>
          <div><b>{h.database==="turso"?"Turso": "SQLite"}</b><small>{h.db_kb} KB · baza</small></div>
          <div><b>{h.uploads_mb} MB</b><small>fayllar</small></div>
          <div><b>{h.python}</b><small>Python</small></div>
        </div>
      )}
      <div className="edu-filter">
        <input type="search" aria-label="Xato qidirish" placeholder="Xato yoki sahifa…" value={filter} onChange={e=>search(e.target.value)}/>
        {['','backend','frontend'].map((s,i)=><button key={s} aria-pressed={source===s} onClick={()=>select(s)}>{source===s?'✓ ':''}{['Barchasi','Server','Sayt'][i]} · {list?.filter(e=>!s||e.source===s).length||0}</button>)}
        <p>Oxirgi 80 yozuv · har daqiqada yangilanadi</p>
      </div>
      {!list ? <Skeleton /> : list.filter(e=>(!source||e.source===source)&&[e.message,e.url,e.detail].join(' ').toLowerCase().includes(filter.toLowerCase())).sort((a,b)=>Number(!!a.diagnostic)-Number(!!b.diagnostic)).map((e) => (
        <button key={e.id} className="ax-err ax-gl" onClick={() => setOpen(open === e.id ? null : e.id)}>
          <div className="ax-err-top">
            <em className={"ax-chip " + (e.source === "backend" ? "bad" : "wait")}>{e.diagnostic || (e.source === "backend" ? "server" : "sayt")}</em>
            <small>{ago(e.created)}</small>
          </div>
          <b>{errorTitle(e)}</b>
          <small>{[e.url, e.name || e.phone].filter(Boolean).join(" · ")}</small>
          {open === e.id && <pre>{errorTitle(e)!==e.message?e.message+"\n\n":""}{e.detail || "Batafsil ma'lumot yo'q"}{e.agent ? `\n\n${e.agent}` : ""}</pre>}
        </button>
      ))}
      {list && !list.length && <Empty icon="🎉" text="Hech qanday xato yo'q. Platforma sog'lom!" />}
    </>
  );
}

function LessonManager({say,active,owner}){
 const [id,select]=useState(TOPICS[0].id)
 const [all,setAll]=useState({})
 const [busy,setBusy]=useState(false)
 const [msg,setMsg]=useState("")
 const [link,setLink]=useState("")
 const [chunked,setChunked]=useState(false)
 const [progress,setProgress]=useState(null)
 const [uploadLimit,setUploadLimit]=useState(20)
 const current=TOPICS.find(t=>t.id===id)
 const sections=COURSES.find(c=>c.title===current.course).sections
 const topics=TOPICS.filter(t=>t.course===current.course&&t.section===current.section)
 const d=all[id]
 const count=TOPICS.filter(t=>all[t.id]?.video).length
 useEffect(()=>{if(!active)return;api("admin/lessons").then(r=>{setAll(r.lessons);setChunked(!!r.chunked);setUploadLimit(r.upload_limit_mb||20)}).catch(e=>setMsg(e.message))},[active])
 function choose(value){select(value);setMsg("");setLink("")}
 async function save(kind,file,remove=false){
  if(busy)return
  if(file&&file.size>uploadLimit*1024*1024){setMsg(uploadLimit+" MB gacha fayl tanlang.");return}
  if(d[kind]&&!confirm(remove?"Darsdan olib tashlansinmi?":"Mavjud yozuv almashtirilsinmi?"))return
  const form=new FormData()
  form.append("kind",kind)
  if(remove)form.append("remove","1")
  else if(file)form.append("file",file)
  else if(link.trim())form.append("link",link.trim())
  else return
  setBusy(true);setProgress(null);setMsg("Saqlanmoqda…")
  try{
    const r=chunked&&file
      ? await uploadLesson(id,kind,file,d[kind],n=>{setProgress(n);setMsg(n===100?"Tekshirilmoqda…":"Yuklanmoqda · "+n+"%")})
      : await api("admin/lesson/"+id,form)
    setAll(prev=>({...prev,[id]:r.lesson}))
    setLink("");setMsg("Saqlandi · "+id);say("Saqlandi")
  }catch(e){setMsg(e.message)}
  finally{setBusy(false)}
 }
 function exportLinks(){
  const links=Object.fromEntries(Object.entries(all).filter(([,d])=>/^https:\/\/www\.youtube-nocookie\.com\/embed\/[A-Za-z0-9_-]{11}$/.test(d.video||"")).map(([id,d])=>[id,d.video]))
  const url=URL.createObjectURL(new Blob([JSON.stringify({links},null,2)],{type:"application/json"}))
  const a=document.createElement("a");a.href=url;a.download="SAIKO-YOUTUBE-LINKS.json";a.click();setTimeout(()=>URL.revokeObjectURL(url),1500)
 }
 async function importLinks(file){
  if(!file||busy)return
  if(file.size>1000000){setMsg("Fayl juda katta.");return}
  try{
   const data=JSON.parse(await file.text())
   if(!data.links||!confirm("Faqat videosi bo‘sh mavzularga YouTube havolalari qaytariladi. Mavjud video almashtirilmaydi. Davom etasizmi?"))return
   setBusy(true)
   const r=await api("admin/youtube-import",data)
   setAll((await api("admin/lessons")).lessons)
   say(r.added+" ta qaytarildi · "+r.existing+" ta mavjud · "+r.unknown+" ta noma’lum")
  }catch(e){say(e.message,true)}finally{setBusy(false)}
 }
 return <><Title sub={count+" / "+TOPICS.length+" darsga video qo‘shilgan"}>Darslar</Title>
 {owner&&active&&<VideoCheck all={all} topics={TOPICS} choose={choose}/>}
 {owner&&<section className="ax-card media-recovery"><h3>Video manzillarini zaxiralash</h3><p>Faqat havolalar. Katta fayllar uchun Turso bazasini to‘liq eksport qiling.</p><button className="ax-btn" disabled={busy||!Object.keys(all).length} onClick={exportLinks}>Havolalarni saqlash (JSON)</button><label>Avvalgi JSON faylidan tiklash (mavjud videolar saqlanadi)<input type="file" accept=".json,application/json" disabled={busy} onChange={e=>{importLinks(e.target.files[0]);e.target.value=""}}/></label></section>}
 <div className="mediaGrid">
 <section className="ax-card">
 <h3>Darsni tanlang</h3>
 <label>Yo‘nalish<select className="ax-input" disabled={busy} value={current.course} onChange={e=>choose(TOPICS.find(t=>t.course===e.target.value).id)}>{COURSES.map(c=><option key={c.id}>{c.title}</option>)}</select></label>
 <label>Bo‘lim<select className="ax-input" disabled={busy} value={current.section} onChange={e=>choose(TOPICS.find(t=>t.course===current.course&&t.section===e.target.value).id)}>{sections.map(s=><option key={s.id}>{s.title}</option>)}</select></label>
 <label>Mavzu<select className="ax-input" disabled={busy} value={id} onChange={e=>choose(e.target.value)}>{topics.map((t,i)=><option key={t.id} value={t.id}>{i+1}. {all[t.id]?.video?"✓ ":""}{t.title}</option>)}</select></label>
 <p>{id}</p><h3>{d?.title||current.title}</h3>
 </section>
 <section className="ax-card">
 {d&&<>
 {busy&&progress!==null&&<div className="transfer"><progress max="100" value={progress} aria-label="Yuklanmoqda"/><b>{progress}%</b></div>}
 {d.video?<Video key={d.video} start={d.video_start} title={d.title} src={d.video}/>:<h3>Video qo‘shish</h3>}
 <label>Telefon yoki kompyuterdan · MP4, WebM · {uploadLimit} MB gacha<input type="file" accept="video/mp4,video/webm" disabled={busy} onChange={e=>{const f=e.target.files[0];if(f)save("video",f);e.target.value=""}}/></label>
 <form onSubmit={e=>{e.preventDefault();save("video")}}>
 <label>Yoki YouTube manzili (faqat admin uchun)<input className="ax-input" type="url" placeholder="https://youtu.be/…" value={link} onChange={e=>setLink(e.target.value)} required disabled={busy}/></label>
 <button className="ax-btn" disabled={busy||!link.trim()}>Havolani saqlash</button>
 {d.video&&<button type="button" className="ax-btn ghost red" disabled={busy} onClick={()=>save("video",null,true)}>Videoni olib tashlash</button>}</form>
 <hr/><h3>Audio dars</h3>
 {d.audio&&<audio src={d.audio} controls preload="none"/>}
 <label>Ovozli fayl · {uploadLimit} MB gacha<input type="file" accept=".mp3,.wav,.ogg,.m4a" disabled={busy} onChange={e=>{const f=e.target.files[0];if(f)save("audio",f);e.target.value=""}}/></label>
 {d.audio&&<button className="ax-btn ghost red" disabled={busy} onClick={()=>save("audio",null,true)}>Audioni olib tashlash</button>}
 </>}
 <p role="status">{msg}</p>
 </section></div></>
}
function duration(s){
 const now=Date.now()/1000
 const days=t=>Math.ceil(t/86400)
 if(s.access_start>now)return days(s.access_start-now)+" kundan so‘ng ochiladi"
 const ends=Object.values(s.deadlines||{})
 if(ends.length){
  const live=ends.filter(t=>!t||t>now),limited=live.filter(Boolean)
  if(!live.length)return "Muddati tugagan"
  return live.length+"/"+ends.length+" kurs faol · "+(limited.length?days(Math.min(...limited)-now)+" kun qoldi":"Muddatsiz")
 }
 if(!s.access_end)return "Muddatsiz"
 if(s.access_end<=now)return "Muddati tugagan"
 return days(s.access_end-now)+" kun qoldi · jami "+days(s.access_end-(s.access_start||s.created))+" kun"
}
function Team({tick,say,bump}){
 const [items,set]=useState([])
 useEffect(()=>{api("admin/team").then(r=>set(r.items)).catch(e=>say(e.message,true))},[tick])
 return <details className="ax-card"><summary>Adminlar ({items.length})</summary>
 {items.map(a=><div key={a.phone} className="ax-row"><span>{a.name}<small>{a.phone}</small></span>
 {a.phone==="+998942236823"?"Bosh admin":<button className="ax-btn red" onClick={async()=>{
 if(!confirm(a.name+" hisobini o‘chirasizmi?"))return
 try{await api("admin/team/remove",{phone:a.phone});bump();say("Admin o‘chirildi")}catch(e){say(e.message,true)}
 }}>O‘chirish</button>}</div>)}</details>
}
function Solutions({topic}){
 const [items,set]=useState(null)
 const [previous,setPrevious]=useState(null)
 return <details className="tasks" onToggle={e=>{if(e.currentTarget.open&&!items)api("admin/answers/"+topic).then(r=>{set(r.items);setPrevious(r.previous)}).catch(e=>set([e.message]))}}>
 <summary>Admin uchun yechim va tekshiruv</summary><Value v={items||"Yuklanmoqda…"}/>{previous&&<details><summary>Avvalgi topshiriq yechimi</summary><Value v={previous}/></details>}</details>
}

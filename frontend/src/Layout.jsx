import MemberPortrait from './MemberPortrait'
import {Display} from "./Display"
import {Garland,Greeting} from "./Festival"
import { FiInstagram, FiHelpCircle, FiUser, FiChevronLeft, FiChevronRight } from "react-icons/fi";
import { FaTelegramPlane } from "react-icons/fa";
import { useRef, useState } from "react";

// Footer havolalarini o'zingiznikiga almashtiring
export const ADMIN_URL = "https://t.me/kamolovsaiko";
const TELEGRAM_URL = "https://t.me/saikoeduuz";
const INSTAGRAM_URL = "https://www.instagram.com/saidbek.ai/";

export const getName = (user) =>
  user?.name || user?.full_name || user?.fullname || user?.phone || "O'quvchi";

// Mavzular ichidan tugaganlari foizi
export const progressOf = (topics) => {
  if (!topics.length) return 0;
  return Math.round((topics.filter((t) => t.status === "done").length / topics.length) * 100);
};

/* ---------- Navbar ---------- */
export function Navbar({ user, onLogout, onBack, openProfile }) {
  const [open, setOpen] = useState(false);
  const name = getName(user);
  return (
    <header className="nav">
      <div className="nav-left">
        {onBack && (
          <button className="back" onClick={onBack}>‹ Orqaga</button>
        )}
        <div className="nav-logo"><img src="/saiko.png" alt=""/>SAIKO <span>EDU</span></div>
      </div>
      <Garland/><div className="nav-user">
        <span className="nav-name">{name}</span>
        <button className="nav-avatar" onClick={() => setOpen(!open)} aria-expanded={open} aria-label="Profil menyusi">
          {user.badge?<MemberPortrait person={user} size={42}/>:user.photo?<img className="portrait" width="36" height="36" src={"/api/avatar/"+user.photo} alt=""/>:<FiUser size={22}/>}
        </button>
        {open && (
          <div className="nav-menu">
            <div className="nav-menu-name">{name}</div>
            {user?.phone && <div className="nav-menu-phone">{user.phone}</div>}
            <Display/>
            {openProfile&&<button onClick={()=>{setOpen(false);openProfile()}}>Profilim</button>}<button onClick={onLogout}>Chiqish</button>
          </div>
        )}
      </div>
    </header>
  );
}

/* ---------- Footer ---------- */
export function Footer() {
  return (
    <footer className="footer">
      <div className="footer-logo"><img src="/saiko.png" alt=""/>SAIKO <span>EDU</span></div>
      <div className="footer-links">
        <a href={TELEGRAM_URL} target="_blank" rel="noreferrer"><FaTelegramPlane/> Telegram</a>
        <a href={INSTAGRAM_URL} target="_blank" rel="noreferrer"><FiInstagram/> Instagram</a>
        <a href={ADMIN_URL} target="_blank" rel="noopener noreferrer"><FiHelpCircle/> Admin bilan bog‘lanish</a>
      </div>
      <div className="footer-copy">© {new Date().getFullYear()} SAIKO EDU</div>
    </footer>
  );
}

/* ---------- Katta carousel ---------- */
export function BigCarousel({ children }) {
  const ref = useRef(null);
  const move = (dir) =>
    ref.current?.scrollBy({ left: dir * 380, behavior: "smooth" });
  return (
    <div className="bcarousel">
      <button className="bcar-btn left" onClick={() => move(-1)} aria-label="Orqaga"><FiChevronLeft/></button>
      <div className="btrack" ref={ref}>{children}</div>
      <button className="bcar-btn right" onClick={() => move(1)} aria-label="Oldinga"><FiChevronRight/></button>
    </div>
  );
}

/* ---------- Katta karta ---------- */
export function BigCard({ icon, title, desc, meta, progress, onClick }) {
  return (
    <button className="bcard" onClick={onClick}>
      <div className="bcard-icon">{icon}</div>
      <div className="bcard-title">{title}</div>
      <div className="bcard-desc">{desc}</div>
      <div className="bcard-meta">{meta}</div>
      <div className="bcard-bar"><div style={{ width: `${progress}%` }} /></div>
      <div className="bcard-progress">{progress}% bajarildi</div>
      <div className="bcard-go">Kirish →</div>
    </button>
  );
}

/* ---------- Umumiy sahifa qobig'i ---------- */
export function Page({ user, onLogout, onBack, openProfile, children }) {
  return (
    <div className="site">
      <Navbar openProfile={openProfile} user={user} onLogout={onLogout} onBack={onBack} />
      <main className="site-main">{!onBack&&<Greeting/>}{children}</main>
      <Footer />
    </div>
  );
}
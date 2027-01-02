import './safety.css'
import Milestones from './Milestones'
import { FiCode, FiLock, FiPlay, FiFileText, FiClock, FiCheck } from "react-icons/fi";
import { useState,useEffect } from "react";
import {prepare} from "./api";
import { Page } from "./Layout.jsx";

const STATUS = {
  locked: { label: "Qulflangan", icon: <FiLock/> },
  open: { label: "Ochiq", icon: <FiPlay/> },
  passed: { label: "Test topshirildi", icon: <FiFileText/> },
  submitted: { label: "Tekshirilmoqda", icon: <FiClock/> },
  done: { label: "Bajarildi", icon: <FiCheck/> },
};

export default function SectionPage({ user, onLogout, openProfile, course, section, onBack, onOpenTopic }) {
  const [toast, setToast] = useState("");

  const next=section.topics.find(t=>t.status==="open"||t.status==="passed")
  useEffect(()=>{
    if(!next)return
    prepare('lesson/'+next.id)
  },[next?.id])
  const warm=t=>{if(t.status!=="locked")prepare('lesson/'+t.id)}
  const pick = (t) => {
    if (t.status === "locked") {
      setToast("Bu mavzu qulflangan. Oldingi mavzu tugagach, admin tekshirib ochadi.");
      setTimeout(() => setToast(""), 2800);
      return;
    }
    onOpenTopic(t);
  };

  return (
    <Page openProfile={openProfile} user={user} onLogout={onLogout} onBack={onBack}>
      <section className="hero">
        <div className="crumbs">{course.title}</div>
        <div className="hero-icon">{<FiCode/>}</div>
        <h1>{section.title}</h1>
        <p>{section.desc}</p>
      </section>

      <details className="edu-path"><summary>O‘quv xaritasi · {section.topics.filter(t=>t.status==='done').length}/{section.topics.length}</summary>
       <ol>{section.topics.map((t,i)=><li key={t.id}><button className={t.status} aria-current={next===t?'step':undefined} aria-disabled={t.status==='locked'} onClick={()=>pick(t)}>
       <b>{i+1} · {t.status==='done'?'✓ ':''}{STATUS[t.status].label}</b>{t.title}</button></li>)}</ol>
      </details>
      <h2 className="block-title">Mavzular</h2>
      <div className="topics">
        {section.topics.map((t, i) => {
          const st = STATUS[t.status];
          return (
            <button key={t.id} className={"topic " + t.status} onPointerEnter={()=>warm(t)} onFocus={()=>warm(t)} onClick={() => pick(t)}>
              <div className="topic-num">{i + 1}</div>
              <div className="topic-body">
                <div className="topic-title">{t.title}</div>
                <div className="topic-status">{t.test_skipped && t.status!=="locked" ? (t.status==="done"?"Bajarildi · test o‘tkazildi":"Test o‘tkazildi · amaliyot") : st.label}</div>
              </div>
              <div className="topic-icon">{st.icon}</div>
            </button>
          );
        })}
      </div>

      <Milestones key={section.id} courses={[course]} section={section} preview={user.impersonating}/>
      {toast && <div className="toast">{toast}</div>}
    </Page>
  );
}

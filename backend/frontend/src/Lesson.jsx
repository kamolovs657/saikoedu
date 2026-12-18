import { Footer } from "./Layout.jsx";
import { useState, useRef, useEffect } from "react";
import Test from "./Test.jsx";
import { api } from "./api.js";
import { LESSON_DATA, DEFAULT_LESSON } from "./lessonData";

export default function Lesson({ topic, info, review, section, course, onBack, refresh, onNext }) {
  const [data,setData] = useState(null);
  const [loadError,setLoadError]=useState("");
  useEffect(()=>{api("lesson/"+topic.id).then(r=>setData(r.lesson||LESSON_DATA[topic.id]||DEFAULT_LESSON)).catch(e=>setLoadError(e.message));},[topic.id]);
  const status = info?.status || topic.status;
  const initialStatus = useRef(status);
  const noTest = !data?.questions.length;
  const contentOnly = data?.content_revision && noTest;
  const theoryOnly = data?.requires_practice === false;
  const [step, setStep] = useState(status === "open" || topic.id === "WEB-INTRO-001" || topic.id.startsWith("WEB-HTML-") ? 1 : 3); // 1 dars, 2 test, 3 amaliy ish
  const [read, setRead] = useState(status !== "open");
  const [passedNow, setPassedNow] = useState(false);
  const passed = passedNow || noTest || ["passed", "submitted", "done"].includes(status);
  const [file, setFile] = useState(null);
  const [sentNow, setSentNow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const sent = sentNow || status === "submitted" || status === "done";
  const [speaking, setSpeaking] = useState(false);
  const audioRef = useRef(null);

  // Sahifadan chiqqanda ovozni o'chirish
  useEffect(() => () => window.speechSynthesis?.cancel(), []);

  const lessonText = (data?.content||[]).filter((b) => b.type === "p").map((b) => b.text).join(" ");

  const toggleVoice = () => {
    if (data.audio) {
      const a = audioRef.current;
      if (!a) return;
      if (a.paused) { a.play(); setSpeaking(true); } else { a.pause(); setSpeaking(false); }
      return;
    }
    const synth = window.speechSynthesis;
    if (!synth) return alert("Brauzeringiz ovozli o'qishni qo'llamaydi");
    if (speaking) { synth.cancel(); setSpeaking(false); return; }
    const u = new SpeechSynthesisUtterance(lessonText);
    u.lang = "uz-UZ";
    u.onend = () => setSpeaking(false);
    synth.speak(u);
    setSpeaking(true);
  };

  const go = (n) => {
    if (n === 2 && !read) return;
    if (n === 3 && !passed) return;
    setStep(n);
  };

  const submit = async () => {
    if (!file) return;
    setBusy(true);
    setError("");
    try {
      const form = new FormData();
      form.append("topic", topic.id);
      form.append("file", file);
      await api("submit", form);
      setSentNow(true);
      refresh?.();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };

  useEffect(()=>{if(status==="done" && onNext && (sentNow || initialStatus.current==="submitted")){const t=setTimeout(onNext,1500);return ()=>clearTimeout(t);}},[status,sentNow]);
  if(!data)return <div className="panel">{loadError||"Yuklanmoqda..."}<button onClick={onBack}>Orqaga</button></div>;
  return (
    <div className="site">
      <header className="nav">
        <button className="back" onClick={onBack}>‹ Orqaga</button>
        <div className="nav-logo">SAIKO <span>EDU</span></div>
        <div style={{ width: 70 }} />
      </header>

      <main className="site-main">
        <div className="crumbs">{course.title} › {section.title}</div>
        <h1 className="lesson-title">{data.title||topic.title}</h1>

        <div className="steps">
          <button className={"step" + (step === 1 ? " on" : "")} onClick={() => go(1)}>1. Dars</button>
          {!contentOnly && <button className={"step" + (step === 2 ? " on" : "") + (!read ? " off" : "")} onClick={() => go(2)}>
            {!read && "🔒 "}2. Test
          </button>}
          {!contentOnly && !theoryOnly && <button className={"step" + (step === 3 ? " on" : "") + (!passed ? " off" : "")} onClick={() => go(3)}>
            {!passed && "🔒 "}3. Amaliy ish
          </button>}
        </div>

        {/* 1. DARS */}
        {step === 1 && (
          <div className="panel fade-in">
            {data.audio && <audio controls src={data.audio} onError={e=>{e.currentTarget.hidden=true;}} />}
            {data.video && <video controls style={{width:"100%"}} src={data.video} onError={e=>{e.currentTarget.hidden=true;}} />}
            {data.content.map((b, i) =>
              b.type === "code" ? (
                <pre key={i} className="code"><code>{b.text}</code></pre>
              ) : b.type === "heading" ? (
                <h3 key={i} style={{marginTop:24}}>{b.text}</h3>
              ) : (
                <p key={i} className="lesson-p">{b.text}</p>
              )
            )}
            {contentOnly && <p className="lesson-p">Test va amaliy topshiriq keyingi yangilanishda qo‘shiladi.</p>}
            {!contentOnly && !data.draft && <button
              className="btn"
              onClick={() => { setRead(true); setStep(2); window.speechSynthesis?.cancel(); setSpeaking(false); }}
            >
              Darsni tugatdim, testga o'tish
            </button>}
          </div>
        )}

        {/* 2. TEST */}
        {step === 2 && !contentOnly && (
          <div className="fade-in">
            <Test
              topicId={topic.id}
              questions={data.questions}
              triesLeft={info?.tries_left ?? 3}
              onDone={(r) => { if (r.passed) setPassedNow(true); refresh?.(); }}
            />
            {passed && theoryOnly && <button className="btn" onClick={onNext||onBack}>Keyingi mavzu</button>}
            {passed && !theoryOnly && (
              <button className="btn" style={{ marginTop: 14 }} onClick={() => setStep(3)}>
                Amaliy ishga o'tish
              </button>
            )}
          </div>
        )}

        {/* 3. AMALIY ISH */}
        {step === 3 && !contentOnly && !theoryOnly && !data.draft && (
          <div className="panel fade-in">
            <h3>{data.task.title}</h3>
            <p className="lesson-p">{data.task.text}</p>
            {review?.status === "rejected" && !sent && (
              <div className="sent" style={{ borderColor: "#e0645c", background: "#24100e" }}>
                ↩ Oldingi ish qaytarildi{review.comment ? `: ${review.comment}` : "."} Qayta yuboring.
              </div>
            )}
            {status === "done" ? (
              <div className="sent">
                🏆 Qabul qilindi{review?.score != null ? ` — ${review.score} ball` : ""}.
                {review?.comment && <><br />Admin: {review.comment}</>}{onNext&&<button className="btn" onClick={onNext}>Keyingi mavzu</button>}
              </div>
            ) : sent ? (
              <div className="sent">
                ✅ Yuborildi{file ? <>: <b>{file.name}</b></> : ""}
                <br />
                Admin tekshirib, ball qo'yadi va keyingi mavzuni ochadi.
              </div>
            ) : (
              <>
                <label className="upload">
                  <input
                    type="file"
                    accept="image/*,video/mp4,video/webm,.html,.zip,.txt,.pdf"
                    onChange={(e) => setFile(e.target.files?.[0] || null)}
                  />
                  {file ? `📎 ${file.name}` : "📎 Rasm, video yoki fayl tanlang"}
                </label>
                {error && <p className="error" role="alert">{error}</p>}
                <button className="btn" disabled={!file || busy} onClick={submit}>
                  {busy ? "Yuborilmoqda..." : "Yuborish"}
                </button>
              </>
            )}
          </div>
        )}
      </main><Footer/>
    </div>
  );
}
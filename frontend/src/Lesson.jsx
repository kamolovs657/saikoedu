import Drill from "./Drill"
import Video from "./Video"
import { Footer } from "./Layout.jsx";
import { useState, useRef, useEffect } from "react";
import Test from "./Test.jsx";
import { api, prepared } from "./api.js";
import Practice from "./Practice.jsx";
import { LESSON_DATA, DEFAULT_LESSON } from "./lessonData";

export default function Lesson({ preview,readToday,onVisit,guard,topic, info, review, section, course, onBack, refresh, onNext }) {
  const [data,setData] = useState(()=>prepared("lesson/"+topic.id)?.lesson||null);
  const [loadError,setLoadError]=useState("");
  const status = info?.status || topic.status;
  const skipped=Boolean(info?.test_skipped);
  const noTest = !data?.questions?.length;
  const practiceAvailable = skipped || status!=="open";
  const [marking,setMarking]=useState(false)
  const [readDay,setReadDay]=useState('')
  const visited=useRef(false)
  const [saveError,setSaveError]=useState('')
  async function read(){
    setMarking(true)
    try{
      const result=await api("learning",{topic:topic.id,read:true})
      setReadDay(result.day)
      await refresh()
    }catch(e){setError(e.message)}finally{setMarking(false)}
  }
  const marked=readToday||readDay===new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Tashkent'}).format(new Date())
  const [retry,setRetry]=useState(0)
  useEffect(()=>{
    let active=true
    setLoadError("")
    api("lesson/"+topic.id).then(r=>{
      if(active)setData(r.lesson||LESSON_DATA[topic.id]||DEFAULT_LESSON)
    }).catch(e=>{if(active)setLoadError(e.message)})
    return ()=>{active=false}
  },[topic.id,retry,practiceAvailable]);
  useEffect(()=>{
    if(!data||preview||visited.current)return
    visited.current=true
    onVisit(topic.id)
    api("learning",{topic:topic.id}).catch(()=>setSaveError('Oxirgi darsni serverda saqlab bo‘lmadi.'))
  },[data,preview,topic.id])
  const theoryOnly = !data?.requires_practice;
  const passed = noTest || status!=="open";
  const [step,setStep]=useState(1);
  const [attempt,setAttempt]=useState(null);
  const [live,setLive]=useState(false);
  const [loadingTest,setLoadingTest]=useState(false);
  async function start(){
    if(loadingTest)return
    setLoadingTest(true)
    setError("")
    try{
      const r=await api("test/start",{topic:topic.id})
      setAttempt(r);setLive(true);setStep(2);window.scrollTo(0,0)
    }catch(e){setError(e.message);refresh()}
    finally{setLoadingTest(false)}
  }
  async function leave(){
    if(live){
      if(!confirm("Hozir chiqsangiz, bitta jon olib tashlanadi. Chiqasizmi?"))return
      await api("test/leave",{topic:topic.id,token:attempt.token}).catch(()=>{})
      setLive(false);refresh()
    }
    setStep(1);window.scrollTo(0,0)
  }
  useEffect(()=>{
    if(!live)return
    const pop=e=>{e.stopImmediatePropagation();history.pushState(saved,"");leave()}
    const saved=history.state
    const warn=e=>{e.preventDefault();e.returnValue=""}
    guard.current=pop;addEventListener("beforeunload",warn)
    return ()=>{guard.current=null;removeEventListener("beforeunload",warn)}
  },[live,attempt])
  useEffect(()=>{if(skipped&&live){setLive(false);setStep(1);setError("")}},[skipped,live]);
  const [file, setFile] = useState(null);
  const [sentNow, setSentNow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const sent = (sentNow && review?.status!=="rejected") || status === "submitted" || status === "done";
  const submit = async () => {
    if (!file) return;
    if(file.size>(data?.upload_limit_mb||20)*1024*1024){setError((data?.upload_limit_mb||20)+" MB gacha fayl tanlang.");return;}
    setBusy(true);
    setError("");
    try {
      const form = new FormData();
      form.append("topic", topic.id);
      form.append("file", file);
      await api("submit", form);
      setSentNow(true);setFile(null);
      refresh?.();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };

  if(!data||loadError)return <div className="site"><header className="nav"><button className="back" onClick={onBack}>‹ Orqaga</button><div className="nav-logo">SAIKO <span>EDU</span></div></header><main className="panel" aria-busy={!loadError}><h1 className="lesson-title">{topic.title}</h1>{loadError||<progress aria-label="Dars ochilmoqda"/>}{loadError&&<button className="btn" onClick={()=>setRetry(n=>n+1)}>Qayta urinish</button>}</main></div>;
  return (
    <div className="site">
      <header className="nav">
        <button className="back" onClick={step===1?onBack:leave}>‹ Orqaga</button>
        <div className="nav-logo">SAIKO <span>EDU</span></div>
        <div style={{ width: 70 }} />
      </header>

      <main className="site-main">
        <div className="crumbs">{course.title} › {section.title}</div>
        <h1 className="lesson-title">{data.title||topic.title}</h1>

        {step===3 && <button className="back" onClick={()=>setStep(1)}>Darsga qaytish</button>}
        {/* 1. DARS */}
        {step === 1 && (
          <div className="panel fade-in">
            {data.audio && <audio controls preload="none" src={data.audio} onError={e=>{e.currentTarget.hidden=true;}} />}
            <Video src={data.video} start={data.video_start} title={data.title||topic.title}/>
            {Number.isInteger(data.video_start)&&<p className="lesson-p">{topic.id.startsWith('IT-ENGLISH-')
              ? <>Videodagi vaziyatga mos inglizcha gap tuzing. Unda <b>{topic.title}</b> iborasini ishlating.</>
              : <>Bu video bo‘limdagi bir nechta mavzuga yordam berishi mumkin. <b>{topic.title}</b> bo‘yicha izoh va topshiriqlar quyida.</>}</p>}
            {data.content.map((b, i) =>
              b.type === "code" ? (
                <pre key={i} className="code"><code>{b.text}</code></pre>
              ) : b.type === "heading" ? (
                <h3 key={i} style={{marginTop:24}}>{b.text}</h3>
              ) : (
                <p key={i} className="lesson-p">{b.text}</p>
              )
            )}
            {saveError&&<small role="alert">{saveError}</small>}
            {!preview&&<button className="read-lesson" disabled={marking||marked} onClick={read}>{marked?'✓ Bugun o‘qildi':marking?'Saqlanmoqda…':'Darsni o‘qidim'}<small>Kunlik reja</small></button>}
            {!preview&&data?.has_drill&&<Drill key={topic.id} topic={topic.id}/>}
            {skipped&&<p className="skip-note">Admin bu testni o‘tkazib yubordi. Test balli va Coin berilmagan.</p>}
            {!noTest&&!passed&&<button className="btn" disabled={loadingTest||!info?.tries_left} onClick={start}>{info?.tries_left?"Testga o‘tish "+"❤️".repeat(info.tries_left):"Jon tugadi. Adminga yozing"}</button>}
            {passed&&!theoryOnly&&<button className="btn" disabled={!data.practice} onClick={()=>{setStep(3);window.scrollTo(0,0)}}>Amaliy ishga o‘tish</button>}
            {passed&&theoryOnly&&<button className="btn" onClick={onNext||onBack}>{onNext?"Keyingi mavzu":"Mavzularga qaytish"}</button>}
            {error&&<p role="alert">{error}</p>}
          </div>
        )}
        {step===2&&<><Test key={attempt.token} attempt={attempt} leave={leave} retry={start} topicId={topic.id} questions={data.questions} onDone={()=>{setLive(false);refresh()}} onExpired={()=>{setLive(false);setStep(1);setError("Test vaqti tugadi. Qayta boshlashingiz mumkin.");refresh()}}/>
        {error&&<p role="alert">{error}</p>}
        {!live&&passed&&<button className="btn" disabled={!theoryOnly&&!data.practice} onClick={theoryOnly?onNext||onBack:()=>{setStep(3);window.scrollTo(0,0)}}>{theoryOnly?"Davom etish":"Amaliy ishga o‘tish"}</button>}</>}
        {step===3&&data.practice&&<div className="panel">
            <Practice items={data.practice}/>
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
                    accept="image/*,video/mp4,video/webm,.html,.zip,.txt,.pdf,.docx,.xlsx,.pptx,.csv,.py,.js,.css,.sql,.svg,.psd,.ai,.fig,.json,.md,.mov,.blend"
                    onChange={(e) => setFile(e.target.files?.[0] || null)}
                  />
                  {file ? `📎 ${file.name}` : `📎 Rasm, video yoki fayl tanlang · ${data.upload_limit_mb||20} MB gacha`}
                </label>
                {error && <p className="error" role="alert">{error}</p>}
                <button className="btn" disabled={!file || busy} onClick={submit}>
                  {busy ? "Yuborilmoqda..." : "Yuborish"}
                </button>
              </>
            )}
          </div>
        }
      </main><Footer/>
    </div>
  );
}
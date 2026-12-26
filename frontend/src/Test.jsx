import { useState, useEffect, useRef } from "react";
import { api } from "./api.js";

// Javoblar serverda tekshiriladi, shuning uchun to'g'ri javobni brauzerdan topib bo'lmaydi
export default function Test({ topicId, questions, attempt,leave,retry, onDone, onExpired }) {
  const [i, setI] = useState(0);
  const [answers, setAnswers] = useState([]);
  const [picked, setPicked] = useState(null);
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [seconds,setSeconds]=useState(()=>Math.max(0,(attempt?.expires_at||Math.floor(Date.now()/1000)+600)-Math.floor(Date.now()/1000)));
  const expired=useRef(false);
  useEffect(()=>{
    if(!attempt||result)return;
    const tick=()=>{
      const remain=Math.max(0,(attempt.expires_at||Math.floor(Date.now()/1000)+600)-Math.floor(Date.now()/1000));
      setSeconds(remain);
      if(remain===0&&!expired.current){
        expired.current=true;
        api("test/leave",{topic:topicId,token:attempt.token}).catch(()=>{}).finally(()=>onExpired?.());
      }
    };
    tick();const interval=setInterval(tick,1000);return()=>clearInterval(interval)
  },[attempt,result,topicId]);


  if (!questions.length) {
    return <div className="panel">Bu mavzu uchun test yo'q. Amaliy ishga o'ta olasiz.</div>;
  }
  if (!attempt && !result) {
    return <div className="panel">Urinishlar tugadi. Admin sizga yangi urinish beradi.</div>;
  }

  const q = questions[i];

  async function next() {
    const all = [...answers, picked];
    if (i + 1 < questions.length) {
      setAnswers(all);
      setPicked(null);
      setI(i + 1);window.scrollTo(0,0);
      return;
    }
    setBusy(true);
    setError("");
    try {
      const r = await api("test", { topic: topicId, answers: all,token:attempt.token });
      setResult(r);
      onDone?.(r);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  if (result) {
    return (
      <div className="panel test-result">
        <div className="test-big">{result.passed ? "🎉" : "😕"}</div>
        <h3>{result.score} / {result.total}</h3>
        <p>
          {result.passed
            ? `Ajoyib! Testdan o'tdingiz${result.xp ? ` va +${result.xp} Coin oldingiz` : ""}.`
            : `O'tish uchun kamida 80% to'g'ri javob kerak. Xato qilgan savollar: ${result.wrong.map((n) => n + 1).join(", ")}. Darsni qayta o'qing.`}
        </p>
        {!result.passed && result.tries_left > 0 && (
          <button className="btn" onClick={retry}>Qayta topshirish {"❤️".repeat(result.tries_left)}</button>
        )}
        {!result.passed && result.tries_left <= 0 && <p>Urinishlar tugadi. Admin yangilab beradi.</p>}
      </div>
    );
  }

  return (
    <div className="panel">
      <div className="test-head">
        <span>Savol {i + 1} / {questions.length}</span>
        <span className={"test-timer"+(seconds<=60?" urgent":"")} aria-label="Qolgan vaqt">{Math.floor(seconds/60)}:{String(seconds%60).padStart(2,"0")}</span><span>{"❤️".repeat(attempt.lives)}</span>
      </div>
      <div className="test-bar"><div style={{ width: `${(i / questions.length) * 100}%` }} /></div>
      <h3 className="test-q">{q.q}</h3>
      <div className="test-opts">
        {q.o.map((text, idx) => (
          <button key={idx} className={"opt" + (picked === idx ? " right" : "")} onClick={() => setPicked(idx)}>
            {text}
          </button>
        ))}
      </div>
      {error && <p className="error" role="alert">{error}</p>}
      <div className="testActions">
        <button className="back" disabled={busy} onClick={leave}>‹ Ortga</button>
        <button className="btn" disabled={busy||picked===null||seconds<=0} onClick={next}>{i+1<questions.length?"Keyingi savol":busy?"Tekshirilmoqda…":"Testni tugatish"}</button>
      </div>
    </div>
  );
}

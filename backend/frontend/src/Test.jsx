import { useState } from "react";
import { api } from "./api.js";

// Javoblar serverda tekshiriladi, shuning uchun to'g'ri javobni brauzerdan topib bo'lmaydi
export default function Test({ topicId, questions, triesLeft, onDone }) {
  const [i, setI] = useState(0);
  const [answers, setAnswers] = useState([]);
  const [picked, setPicked] = useState(null);
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  if (!questions.length) {
    return <div className="panel">Bu mavzu uchun test yo'q. Amaliy ishga o'ta olasiz.</div>;
  }
  if (triesLeft <= 0 && !result) {
    return <div className="panel">Urinishlar tugadi. Admin sizga yangi urinish beradi.</div>;
  }

  const q = questions[i];

  async function next() {
    const all = [...answers, picked];
    if (i + 1 < questions.length) {
      setAnswers(all);
      setPicked(null);
      setI(i + 1);
      return;
    }
    setBusy(true);
    setError("");
    try {
      const r = await api("test", { topic: topicId, answers: all });
      setResult(r);
      onDone?.(r);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  const retry = () => {
    setI(0); setAnswers([]); setPicked(null); setResult(null);
  };

  if (result) {
    return (
      <div className="panel test-result">
        <div className="test-big">{result.passed ? "🎉" : "😕"}</div>
        <h3>{result.score} / {result.total}</h3>
        <p>
          {result.passed
            ? `Ajoyib! Testdan o'tdingiz${result.xp ? ` va +${result.xp} XP oldingiz` : ""}. Endi amaliy ishga o'ting.`
            : `O'tish uchun kamida 80% to'g'ri javob kerak. Xato qilgan savollar: ${result.wrong.map((n) => n + 1).join(", ")}. Darsni qayta o'qing.`}
        </p>
        {!result.passed && result.tries_left > 0 && (
          <button className="btn" onClick={retry}>Qayta topshirish ({result.tries_left} ta urinish qoldi)</button>
        )}
        {!result.passed && result.tries_left <= 0 && <p>Urinishlar tugadi. Admin yangilab beradi.</p>}
      </div>
    );
  }

  return (
    <div className="panel">
      <div className="test-head">
        <span>Savol {i + 1} / {questions.length}</span>
        <span>{triesLeft} ta urinish</span>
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
      {picked !== null && (
        <button className="btn" disabled={busy} onClick={next}>
          {i + 1 < questions.length ? "Keyingi savol" : busy ? "Tekshirilmoqda..." : "Natijani ko'rish"}
        </button>
      )}
    </div>
  );
}

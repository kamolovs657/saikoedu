import { useState } from "react";
import { api, startSession } from "./api.js";

const COUNTRIES = [
  ["998", "UZ"], ["7", "RU/KZ"], ["992", "TJ"], ["996", "KG"],
  ["993", "TM"], ["90", "TR"], ["971", "AE"], ["82", "KR"],
  ["49", "DE"], ["44", "GB"], ["1", "US"],
];

export default function Login({ onLogin }) {
  const [code, setCode] = useState("998");
  const [number, setNumber] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    if (busy) return;
    setError("");
    setBusy(true);
    try {
      await api("login", { code, number, password });
      const account=await startSession().catch(()=>null)
      if(!account)throw new Error("Sessiya saqlanmadi. Saytni HTTPS orqali oching va cookie ruxsatini tekshiring.")
      onLogin(account);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <p className="sub">Darslarni davom ettirish uchun hisobingizga kiring.</p>
      {error && <p className="error" role="alert">{error}</p>}

      <form onSubmit={submit}>
        <label htmlFor="number">Telefon raqam</label>
        <div className="phone">
          <select value={code} onChange={(e) => setCode(e.target.value)} aria-label="Davlat kodi">
            {COUNTRIES.map(([c, name]) => (
              <option key={c} value={c}>
                +{c} {name}
              </option>
            ))}
          </select>
          <input
            id="number"
            type="tel"
            inputMode="numeric"
            autoComplete="username"
            placeholder="90 123 45 67"
            value={number}
            onChange={(e) => setNumber(e.target.value.replace(/[^\d ]/g, "").slice(0, 18))}
            required
          />
        </div>

        <label htmlFor="password">Parol</label>
        <div className="pass">
          <input
            id="password"
            type={show ? "text" : "password"}
            autoComplete="current-password"
            placeholder="Parolingiz"
            maxLength={128}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
          <button type="button" aria-pressed={show} onClick={() => setShow(!show)}>
            {show ? "Yashirish" : "Ko'rsatish"}
          </button>
        </div>

        <button type="submit" className="gold" disabled={busy}>
          {busy ? "Tekshirilmoqda..." : "Kirish"}
        </button>
      </form>
    </>
  );
}
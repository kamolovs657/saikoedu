import { Footer } from "./Layout.jsx";
import { lazy, Suspense, useRef, useEffect, useState } from "react";
import { api } from "./api.js";
import {Garland,Greeting} from "./Festival"
import Login from "./Login.jsx";
import Loading from "./Loading"
import {routeModule} from "./routeModule"
const Student=routeModule(()=>import("./Student.jsx"),location.pathname==="/student"||location.pathname==="/student/")
import Recovery from "./Recovery";
const Admin=lazy(()=>import('./Admin.jsx'))

const HOME = { page: "home" };

export default function Account({sessionCheck}){
  const guard=useRef(null);
  const [user, setUser] = useState(null);
  const bootstrapped=useRef(false)
  const submitted = useRef(false);
  const [loading, setLoading] = useState(()=>!/^\/login\/?$/.test(location.pathname));
  const [view, setView] = useState(HOME);
  const [data, setData] = useState(null); // o'quvchi holati: mavzular, XP, reyting

  useEffect(() => {
    (sessionCheck||api("me"))
      .then(u=>{if(u&&!submitted.current)authenticated(u)})
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const isStudent = user && (user.role === "user" || user.impersonating);
  const [stateError,setStateError]=useState("")
  const revision=useRef(0)
  const liveTopic=useRef('')
  liveTopic.current=view.page==='lesson'?view.topicId:''
  const refresh = async () => {
    const id=++revision.current
    setStateError("")
    try {
      const next=await api(document.hidden?'state':'state?live=1&topic='+encodeURIComponent(liveTopic.current||''))
      if(id===revision.current)setData(next)
    } catch(err) {
      if(id===revision.current)setStateError(err.message)
    }
  }
  useEffect(() => {
    if (!isStudent) { setData(null); return }
    if (!bootstrapped.current) refresh()
    bootstrapped.current=false
    const t=setInterval(()=>{if(!document.hidden)refresh()},30000)
    return ()=>{revision.current++;clearInterval(t)}
  }, [user?.phone, isStudent, view.page, view.topicId]);

  useEffect(()=>{
    if(!isStudent)return
    const visible=()=>{if(!document.hidden)refresh()}
    document.addEventListener('visibilitychange',visible)
    const times=Object.values(data?.deadlines||{}).concat(data?.access_end,data?.access_start).map(v=>v*1000-Date.now()).filter(v=>v>0&&v<=30000)
    const timer=times.length?setTimeout(visible,Math.min(...times)+250):null
    return ()=>{clearTimeout(timer);document.removeEventListener('visibilitychange',visible)}
  },[data,isStudent])

  // Brauzer / telefon "orqaga" tugmasi
  useEffect(() => {
    window.history.replaceState(HOME, "");
    const onPop = (e) => guard.current ? guard.current(e) : setView(e.state || HOME);
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  const go = (v) => {
    window.history.pushState(v, "");
    setView(v);
    window.scrollTo(0, 0);
  };
  const back = () => window.history.back();

  const logout = async () => {
    try {
      await api("logout", { method: "POST" });
      window.location.replace("/");
    } catch (e) {
      window.alert("Chiqish amalga oshmadi. Qayta urinib ko‘ring.");
    }
  };

  const enterAs = (u) => {
    window.history.replaceState(HOME, "");
    setView(HOME);
    setData(null);
    setUser(u);
  };
  const leaveStudent = async () => {
    try { enterAs(await api("unimpersonate", {}));history.replaceState(HOME,"","/admin") } catch (e) { window.alert(e.message); }
  };

  function authenticated({initialState,...account}){
    if(initialState){
      setData(initialState)
      bootstrapped.current=true
    }
    const dest=account.role==="admin"&&!account.impersonating?"/admin":"/student"
    history.replaceState(HOME,"",dest)
    setUser(account)
  }
  if (loading) return <Loading label="Hisob tekshirilmoqda…"/>;

  if (!user) {
    return (
      <div className="auth academy">
        <main className="gateway">
          <aside className="academy-art"><Garland/>
            <a className="academy-brand" href="/"><img src="/saiko.png" alt=""/>SAIKO EDU</a>
            <div className="orbit" aria-hidden="true">
              <i/><i/><i/>
              <img className="core" src="/saiko.png" alt=""/>
              {["web","python","design","blender"].map((name,i)=><img key={name} className={"sat s"+i} src={"/course-icons/"+name+".png"} alt=""/>)}
            </div>
            <div className="art-note"><Greeting/><strong>Har darsda yangi ko‘nikma.</strong><p>Videoni ko‘ring, testni yeching va amalda sinab ko‘ring.</p></div>
          </aside>
          <section className="entry-form" onSubmitCapture={()=>{submitted.current=true}}>
            <h1>Xush kelibsiz!</h1>
          <Login onLogin={authenticated} /><div className="login-extras"><a href="/" className="returnHome">‹ Bosh sahifa</a></div>{location.pathname.replace(/\/$/,"")==="/admin"&&<Recovery/>}
          </section>
        </main><Footer/>
      </div>
    );
  }

  if (user.role === "admin" && !user.impersonating) {
    return <Suspense fallback={<Loading label="Admin panel ochilmoqda…"/>}><Admin user={user} onLogout={logout} onEnterAs={enterAs} /></Suspense>;
  }

  if (!data&&!stateError) return <Loading label="Kurslar yuklanmoqda…"/>;
  if (!data) return <div className="auth"><div className="panel" role="status">{stateError||"Kurslar yuklanmoqda…"}{stateError&&<><button className="btn" onClick={refresh}>Qayta urinish</button><button className="btn" onClick={user.impersonating?leaveStudent:logout}>Chiqish</button></>}</div></div>;
  return <Suspense fallback={<Loading/>}>
    <Student {...{user,data,setData,guard,view,go,back,refresh,leaveStudent,logout}}/>
  </Suspense>
}

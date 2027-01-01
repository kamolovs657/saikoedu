import {DraftOwner} from './LessonSample'
import {Locked} from "./Billing"
import { Footer } from "./Layout.jsx";
import { useRef,useEffect, useState } from "react";
import { api, loadSession, prepare } from "./api.js";
import { STUDENT_COURSES as COURSES } from "./catalog";
import {Garland,Greeting} from "./Festival"
import Login from "./Login.jsx";
import Loading from "./Loading"
import Site from './Site.jsx'
import CoursePage from "./CoursePage.jsx";
import SectionPage from "./SectionPage.jsx";
import Lesson from './Lesson.jsx'
import {lazy,Suspense,useMemo} from "react";
import Recovery from "./Recovery";
let readyAdmin
const loadAdmin=()=>import("./Admin.jsx").then(module=>{
  readyAdmin=module.default
  return module
})
const Admin=lazy(loadAdmin)

const HOME = { page: "home" };

export default function Account({sessionCheck}){
  const guard=useRef(null);
  const [user, setUser] = useState(null);
  const submitted = useRef(false);
  const [loading, setLoading] = useState(()=>!/^\/login\/?$/.test(location.pathname));
  const [view, setView] = useState(HOME);
  const [data, setData] = useState(null); // o'quvchi holati: mavzular, XP, reyting

  useEffect(() => {
    // An explicit sign-in test keeps the form available without signing out
    // the current account. A new session still needs full authentication.
    if(/^\/login\/?$/.test(location.pathname)&&new URLSearchParams(location.search).get("speed")==="1")return
    (sessionCheck||loadSession())
      .then(u=>{if(u&&!submitted.current)authenticated(u)})
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const isStudent = user && (user.role === "user" || user.impersonating);
  const [stateError,setStateError]=useState("")
  const initialSnapshot=useRef(false)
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
    // Course and section navigation use the current snapshot. Only lesson
    // transitions change the live topic reported to the teacher.
    if (!initialSnapshot.current) refresh()
    initialSnapshot.current=false
    const t=setInterval(()=>{if(!document.hidden)refresh()},30000)
    return ()=>{revision.current++;clearInterval(t)}
  }, [user?.phone, isStudent, view.page==='lesson' ? view.topicId : ''])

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

  const enterAs = ({initialState,...u}) => {
    window.history.replaceState(HOME, "");
    setView(HOME);
    setData(initialState||null);
    setUser(u);
  };
  const leaveStudent = async () => {
    try { enterAs(await api("unimpersonate", {}));history.replaceState(HOME,"","/admin") } catch (e) { window.alert(e.message); }
  };

  // Server holatini (qulf, tugagan mavzular) kurslar ro'yxatiga qo'shamiz
  const courses = useMemo(()=>COURSES.filter(c => data?.courses?.includes(c.id)).map((c) => ({
    ...c,
    sections: c.sections.map((s) => ({
      ...s,
      topics: s.topics.map((t) => ({ ...t, status: data?.topics?.[t.id]?.status || "locked", test_skipped: data?.topics?.[t.id]?.test_skipped || false })),
    })),
  })), [data?.courses,data?.topics]);

  function authenticated({initialState,...account}){
    if(initialState){
      initialSnapshot.current=!initialState.partial
      setData(initialState)
    }
    setStateError("")
    const dest=account.role==="admin"&&!account.impersonating?"/admin":"/student"
    if(dest==="/admin")prepare('admin/students','admin/overview','admin/card')
    history.replaceState(HOME,"",dest)
    setUser(account)
  }
  useEffect(()=>{
    if(!user)return
    const ended=()=>{
      revision.current++
      setData(null)
      setView(HOME)
      setUser(null)
      history.replaceState(HOME,'','/login')
      setStateError("Sessiya tugadi yoki cookie saqlanmadi. Qayta kiring.")
    }
    window.addEventListener('saiko-session-ended',ended)
    return ()=>window.removeEventListener('saiko-session-ended',ended)
  },[user])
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
          <section className="entry-form" onFocusCapture={()=>{if(!navigator.connection?.saveData)loadAdmin().catch(()=>{})}} onSubmitCapture={()=>{submitted.current=true}}>
            <h1>Xush kelibsiz!</h1>
          {stateError&&<p className="error" role="alert">{stateError}</p>}
          <Login onLogin={authenticated} /><div className="login-extras"><a href="/" className="returnHome">‹ Bosh sahifa</a></div>{location.pathname.replace(/\/$/,"")==="/admin"&&<Recovery/>}
          </section>
        </main><Footer/>
      </div>
    );
  }

  if (user.role === "admin" && !user.impersonating) {
    const Panel=readyAdmin||Admin
    return <Suspense fallback={<Loading label="Admin panel ochilmoqda…"/>}><Panel user={user} onLogout={logout} onEnterAs={enterAs} /></Suspense>;
  }

  if (!data&&!stateError) return <Loading label="Kurslar yuklanmoqda…"/>;
  if (!data) return <div className="auth"><div className="panel" role="status">{stateError||"Kurslar yuklanmoqda…"}{stateError&&<><button className="btn" onClick={refresh}>Qayta urinish</button><button className="btn" onClick={user.impersonating?leaveStudent:logout}>Chiqish</button></>}</div></div>;
  if (data?.expired) return <Locked data={data} admin={user.impersonating} preview={user.impersonating&&!user.testClip} refresh={refresh} exit={user.impersonating?leaveStudent:logout}/>
  const course = courses.find((c) => c.id === view.courseId);
  const section = course?.sections.find((s) => s.id === view.sectionId);
  const topic = section?.topics.find((t) => t.id === view.topicId);

  const latest = (id) => data?.subs?.find((x) => x.topic === id);
  const banner = user.impersonating && (
    <div className="ax-banner">
      <span>👁 Admin sifatida <b>{user.name || user.phone}</b> ko'zi bilan ko'ryapsiz</span>
      <button onClick={leaveStudent}>Admin panelga qaytish</button>
    </div>
  );
  const wrap = (el) => <DraftOwner.Provider value={user.impersonating?'':user.phone}>{banner}{el}</DraftOwner.Provider>;

  if (view.page === "lesson" && topic && topic.status !== "locked") {
    return wrap(
      <Lesson preview={user.impersonating} readToday={data.learning?.read.includes(topic.id)}
        onVisit={id=>setData(prev=>prev?.learning?{...prev,learning:{...prev.learning,last_topic:id}}:prev)}
        guard={guard} key={topic.id} topic={topic} info={data?.topics?.[topic.id]} review={latest(topic.id)}
        section={section} course={course} onBack={back} refresh={refresh} onNext={section.topics[section.topics.indexOf(topic)+1]?.status && section.topics[section.topics.indexOf(topic)+1].status!=="locked" ? ()=>go({ ...view, topicId:section.topics[section.topics.indexOf(topic)+1].id }) : null} />
    );
  }

  if (view.page === "section" && section) {
    return wrap(
      <SectionPage
        user={user}
        onLogout={logout}
        openProfile={()=>go({...HOME,tab:"profile"})}
        course={course}
        section={section}
        onBack={back}
        onOpenTopic={(t) =>
          go({ page: "lesson", courseId: course.id, sectionId: section.id, topicId: t.id })
        }
      />
    );
  }

  if (view.page === "course" && course) {
    return wrap(
      <CoursePage data={data} refresh={refresh}
        user={user}
        onLogout={logout}
        openProfile={()=>go({...HOME,tab:"profile"})}
        course={course}
        onBack={back}
        onOpenSection={(id) => go({ page: "section", courseId: course.id, sectionId: id })}
      />
    );
  }

  return wrap(
    <Site
      user={user}
      courses={courses}
      initialTab={view.tab}
      onResume={go}
      data={data}
      onNewsRead={refresh}
      onLogout={logout}
      onOpenCourse={(id) => {
        history.replaceState({...HOME,tab:"courses"},"")
        go({ page: "course", courseId: id })
      }}
    />
  );
}
import {Deadlines} from './Billing'
import {STUDENT_COURSES as allCourses} from './catalog'
import StudentRooms,{MemberSummary} from './StudentRooms'
import MedalLab from './MedalLab'
import Showcase from './Showcase'
import Personalize from './Personalize'
import {lazy,Suspense} from 'react'
const Channel=lazy(()=>import('./Channel'))
import Connect from './Connect'
import {Counter} from "./Display"
import Hub from "./Hub"
import Campus from "./Campus"
const Graduation=lazy(()=>import('./Graduation'))
import Journey from "./Journey"
import {Greeting,Satellites} from "./Festival"
import {api} from "./api";
import { useEffect, useState } from 'react';
import { FiRadio, FiUser, FiHome, FiBookOpen, FiAward, FiCode, FiClock, FiCheckCircle, FiZap } from 'react-icons/fi';
import { Page, BigCarousel, BigCard, getName, progressOf } from './Layout.jsx';
import { Portrait, LevelCard, Leaderboard, NewsModal } from './Rewards.jsx';
const Editor=lazy(()=>import('./Editor.jsx'))
export default function Site({user,courses,data,onNewsRead,onLogout,onOpenCourse,onResume}) {
 const [settings,configure]=useState(0)
 const [tab,setTab]=useState('home'); const [clock,setClock]=useState(new Date());
 useEffect(()=>{const t=setInterval(()=>setClock(new Date()),30000);return()=>clearInterval(t)},[]);
 const [period,periodSet]=useState('all')
 const [board,setBoard]=useState(null)
 const [offline,setOffline]=useState(false)
 useEffect(()=>{
   if(tab!=='rank'){setBoard(null);return}
   let active=true,pending=false
   async function update(){
     if(document.hidden||pending)return;pending=true
     try{const r=await api("standings?period="+period);if(active){setBoard(r.board);setOffline(false)}}catch{if(active)setOffline(true)}finally{pending=false}
   }
   update();const id=setInterval(update,20000)
   return ()=>{active=false;clearInterval(id)}
 },[tab,period])
 const ranking=board||(period==='all'?data?.board:[])||[]
 const me={...user,...data?.profile,xp:data?.xp,rank:data?.rank,...data?.board?.find(b=>b.me)}
 const topics=courses.flatMap(c=>c.sections.flatMap(s=>s.topics));
 const tabs=[['home','Asosiy',FiHome],['courses','Kurslar',FiBookOpen],['rank','Reyting',FiAward],['editor','Kod',FiCode],['cert','Sertifikat',FiCheckCircle],['profile','Profil',FiUser]];
 return <Page openProfile={()=>{configure(0);setTab("profile");window.scrollTo(0,0)}} user={{...user,...data?.profile}} onLogout={onLogout}>
 <Suspense fallback={<p role="status">Yuklanmoqda…</p>}>
 {tab==="home"&&<section className="hero learner-welcome"><Satellites/><Greeting/><div className="dash-clock"><FiClock/> Toshkent · {clock.toLocaleString('uz-UZ',{timeZone:'Asia/Tashkent',hour:'2-digit',minute:'2-digit'})}</div><h1>Salom, <span>{me.name}</span></h1><p>Bugungi rejangiz va o‘quv natijalaringiz</p></section>}
 {['home','courses'].includes(tab)&&<Deadlines test={user.testClip} data={data} catalog={allCourses} preview={user.impersonating&&!user.testClip} refresh={onNewsRead}/>}
 {['home','profile'].includes(tab)&&<Connect preview={user.impersonating&&!user.testClip} qa={user.testClip}/>}
 {tab==="home"&&<><button className="channelOpen" onClick={()=>user.impersonating&&!user.testClip?alert("Yangiliklar o‘quvchining o‘z hisobida ochiladi."):setTab("channel")}><FiRadio/> Yangiliklar ↗</button>{!user.impersonating&&<Hub unread={data.unread} refresh={onNewsRead}/>}</>}
 {tab==='home'&&(!user.impersonating||user.testClip)&&<button className="ml-open" onClick={()=>{setTab('medals');window.scrollTo(0,0)}}><FiAward size={24}/> Medal <span>Kod topshirish →</span></button>}
 {tab==='home'&&user.impersonating&&!user.testClip&&<button className="sr-open" onClick={()=>alert('Shaxsiy chatlar faqat o‘quvchining o‘z hisobida ochiladi.')}>Chatlar</button>}
 {tab==='home'&&(!user.impersonating||user.testClip)&&<StudentRooms count={data.room_invites} onChange={onNewsRead}/>}
 {tab==='medals'&&<><button className="btn" onClick={()=>setTab('home')}>‹ Asosiy</button><MedalLab/></>}
 {tab==="channel" &&(!user.impersonating||user.testClip)&&<Channel/>}

 {tab==="profile"&&(!user.impersonating||user.testClip)&&<Campus me={me} courses={courses} refresh={onNewsRead} key={settings} settings={!!settings}/>}
 {['home','profile'].includes(tab)&&<Journey awards={()=>{setTab('cert');window.scrollTo(0,0)}} key={tab} profile={tab==='profile'} courses={courses} data={data} open={onResume} refresh={onNewsRead} preview={user.impersonating&&!user.testClip}/>}
 {tab==='home'&&<><div className="dash-grid"><div className="dash-stat"><FiCheckCircle/><strong>{topics.filter(t=>t.status==='done').length}</strong><small>Tugatilgan darslar</small></div><div className="dash-stat"><FiZap/><strong><Counter value={data?.xp??0}/></strong><small>XP</small></div><div className="dash-stat"><FiAward/><strong>{data?.streak??0}</strong><small>Ketma-ket kunlar</small></div></div><LevelCard data={data}/></>}
 {(tab==='home'||tab==='courses')&&<><h2 className="block-title">Mening kurslarim</h2>{!courses.length && <p className="muted">Hozircha kurs biriktirilmagan. Administrator kurs qo‘shgach shu yerda ko‘rinadi.</p>}<BigCarousel>{courses.map(c=><BigCard key={c.id} icon={<img src={"/course-icons/"+c.id+".png"} alt=""/>} title={c.title} desc={c.desc} meta={`${c.sections.length} ta bo'lim`} progress={progressOf(c.sections.flatMap(s=>s.topics))} onClick={()=>onOpenCourse(c.id)}/>)}</BigCarousel></>}
 {tab==="profile"&&user.impersonating&&!user.testClip&&<><section className="myProfile"><Portrait person={me} size={94}/><div><small>SHAXSIY PROFIL</small><h1>Salom, {me.name}!</h1><p>Mas’ul ustoz · {me.mentor}</p></div><div><strong>{me.xp} Coin</strong><p>{me.rank}-o‘rin · {data?.board?.length} o‘quvchi</p></div></section>
 <section className="grad tools account-tools"><p>Admin ko‘rish rejimi. Profilni tahrirlash va dizayn tanlash uchun o‘quvchi o‘z hisobidan kiradi.</p>
 {me.member_key&&<MemberSummary person={{key:me.member_key}}/>}</section></>}
 {tab==='rank'&&<><h2 className="block-title">Admin profili</h2><Showcase who="creator"/><h2 className="block-title">O‘quvchilar reytingi</h2><div className="segments">{[['all','Umumiy'],['week','Haftalik'],['month','Oylik']].map(([id,t])=><button key={id} aria-pressed={period===id} onClick={()=>{if(period!==id){setBoard(null);periodSet(id)}}}>{t}</button>)}</div>
 {period==='month'&&ranking.some(i=>i.xp>0)&&<div className="podium"><b>Oyning yetakchilari</b>{ranking.filter(i=>i.xp>0).slice(0,3).map(i=><span key={i.rank}>#{i.rank} · {i.name} · {i.xp} Coin</span>)}</div>}
 <p className="liveInfo">{offline?"Aloqa uzildi. Qayta ulanmoqda…":"Har 20 soniyada yangilanadi"}</p><Leaderboard board={ranking} preview={user.impersonating&&!user.testClip} edit={()=>{configure(i=>i+1);setTab('profile');window.scrollTo(0,0)}}/></>}
 {tab==='editor'&&<><h2 className="block-title">Kod muharriri</h2><Editor storageKey={`editor:${me.name}`}/></>}
 {tab==='cert'&&<Graduation courses={courses} data={data} refresh={onNewsRead} preview={user.impersonating&&!user.testClip}/>}
 </Suspense>
 {tab==='home'&&<Personalize/>}
 <nav className="student-dock"   aria-label="Asosiy navigatsiya">{tabs.map(([id,label,Icon])=><button key={id} aria-current={tab===id} onClick={()=>{configure(0);setTab(id);window.scrollTo(0,0)}}><Icon/><span>{label}</span></button>)}</nav>
 <NewsModal news={data?.news} onClose={onNewsRead}/></Page>;
}
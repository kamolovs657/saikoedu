import Safety from './Safety'
import CourseIcon from './CourseIcon'
import {Deadlines} from './Billing'
import {STUDENT_COURSES as allCourses} from './catalog'
import StudentRooms,{MemberSummary} from './StudentRooms'
import MedalLab from './MedalLab'
import Showcase from './Showcase'
import Personalize from './Personalize'
import {lazy,Suspense} from 'react'
import Channel from './Channel'
import Connect from './Connect'
import {Counter} from "./Display"
import Hub from "./Hub"
import Campus from "./Campus"
import Graduation from './Graduation'
import Journey from "./Journey"
import {FiGift,FiGrid,FiMessageCircle,FiUserPlus,FiChevronRight,FiArrowLeft} from 'react-icons/fi'
const FriendInvite=lazy(()=>import('./FriendInvite'))
import './studentSimple.css'
import {api,prepare} from "./api";
import { useEffect, useState } from 'react';
import { FiRadio, FiUser, FiHome, FiBookOpen, FiAward, FiCode, FiCheckCircle, FiZap } from 'react-icons/fi';
import { Page, BigCarousel, BigCard, getName, progressOf } from './Layout.jsx';
import { Portrait, LevelCard, Leaderboard, NewsModal } from './Rewards.jsx';
const Editor=lazy(()=>import('./Editor.jsx'))
const LessonFinder=lazy(()=>import('./LessonFinder'))
const loadMarket=()=>import('./Market')
const Market=lazy(loadMarket)
export default function Site({user,courses,data,initialTab,onNewsRead,onLogout,onOpenCourse,onResume}) {
 useEffect(()=>{window.dispatchEvent(new Event('entry-ready'))},[])
 const [settings,configure]=useState(0)
 const [tab,setTab]=useState(()=>initialTab||(new URLSearchParams(location.search).has('github')?'more':'home'))

 const [worn,wear]=useState(null)
 useEffect(()=>{
  const apply=e=>wear(e.detail)
  window.addEventListener('saiko-appearance',apply)
  return ()=>window.removeEventListener('saiko-appearance',apply)
 },[])
 const [period,periodSet]=useState('all')
 const [board,setBoard]=useState(null)
 const [offline,setOffline]=useState(false)
 const [retry,reload]=useState(0)
 useEffect(()=>{
   if(tab!=='rank'){setBoard(null);return}
   let active=true,pending=false
   async function update(){
     if(document.hidden||pending)return;pending=true
     try{const r=await api("standings");if(active){setBoard(r.board);setOffline(false)}}catch{if(active)setOffline(true)}finally{pending=false}
   }
   document.addEventListener('visibilitychange',update);update();const id=setInterval(update,20000)
   return ()=>{active=false;document.removeEventListener('visibilitychange',update);clearInterval(id)}
 },[tab,retry])
 const source=board||data?.board||[]
 const ranking=period==='all'?source:source.map(b=>({...b,xp:b[period]??0}))
   .sort((a,b)=>b.xp-a.xp||a.tie-b.tie).map((b,i)=>({...b,rank:i+1}))
 const me={...user,...data?.profile,xp:data?.xp,rank:data?.rank,...data?.board?.find(b=>b.me)}
 if(worn)me.badge={...me.badge,equipped:worn}
 const topics=courses.flatMap(c=>c.sections.flatMap(s=>s.topics));
 const resume=topics.find(t=>t.id===(data.learning?.last_topic||data.resume_topic)&&['open','passed'].includes(t.status))
   ||topics.find(t=>['open','passed'].includes(t.status))
 useEffect(()=>{
   if(resume)prepare('lesson/'+resume.id)
 },[resume?.id])
 const tabs=[['home','Asosiy',FiHome],['courses','Kurslar',FiBookOpen],['chat','Chat',FiMessageCircle],['rank','Reyting',FiAward],['profile','Profil',FiUser]]
 const preview=user.impersonating&&!user.testClip
 const extras=[['market','SAIKO Coin · Market',FiGift],['editor','Kod muharriri',FiCode],['cert','Sertifikatlar',FiCheckCircle],['medals','Medallar',FiAward],['channel','Yangiliklar',FiRadio],['invite','Do‘st taklif qilish',FiUserPlus]]
 const extra=extras.find(([id])=>id===tab)
 function warmTab(id){
   if(id===tab)return
   if(id==='rank')prepare('showcase/creator','standings')
   if(preview)return
   if(id==='courses')import('./LessonFinder').catch(()=>{})
   if(id==='market'){loadMarket().catch(()=>{});prepare('market')}
   if(id==='profile')prepare('my-card','showcase/self')
   if(id==='cert')prepare('section-awards')
   if(id==='chat')prepare('rooms','people')
   if(id==='medals'){prepare('medals');import('./Emblem').catch(()=>{})}
   if(id==='channel')prepare('channel?before=0')
 }
 useEffect(()=>{
   if(preview||navigator.connection?.saveData||/2g/.test(navigator.connection?.effectiveType||''))return
   const timers=[
    setTimeout(()=>{if(!document.hidden){loadMarket().catch(()=>{});import('./Emblem').catch(()=>{});prepare('market','medals')}},650),
    setTimeout(()=>prepare('my-card','showcase/self'),1500),
    setTimeout(()=>prepare('showcase/creator','people'),2500)
   ]
   return ()=>timers.forEach(clearTimeout)
 },[user.phone,preview])
 useEffect(()=>{
   if(tab==='more'&&!preview)prepare('medals','channel?before=0','market')
   if(tab==='home'&&!preview&&!navigator.connection?.saveData){
    const timer=setTimeout(()=>prepare('medals','market'),4000)
    return ()=>clearTimeout(timer)
   }
 },[tab,preview])
 function go(id){warmTab(id);configure(0);setTab(id);window.scrollTo(0,0)}
 return <Page openProfile={()=>{configure(0);setTab("profile");window.scrollTo(0,0)}} user={{...user,...data?.profile,badge:me.badge}} onLogout={onLogout}>
 <Suspense fallback={<p role="status">Yuklanmoqda…</p>}>
 <div className="study-head">
 {extra||tab==='more'?<button onClick={()=>go(extra?'more':'home')}><FiArrowLeft/>{extra?'Boshqa':'Asosiy'}</button>:<h1>{tab==='home'?'Salom, '+(me.name||'o‘quvchi')+'!':tabs.find(t=>t[0]===tab)?.[1]}</h1>}
 {extra||tab==='more'?<h1>{extra?.[1]||'Boshqa'}</h1>:<button onClick={()=>go('more')}><FiGrid/>Boshqa{data.unread>0&&<b>{data.unread}</b>}</button>}
 </div>
 {tab==='courses'&&courses.length>0&&<Suspense fallback={null}><LessonFinder courses={courses} open={v=>{
  history.replaceState({page:'home',tab:'courses'},'')
  onResume(v)
 }}/></Suspense>}
 {tab==='home'&&!courses.length&&<div className="study-note">Hozircha kurs biriktirilmagan.
 {!preview&&<button className="study-action" onClick={()=>go('chat')}><FiMessageCircle/> Administratorga yozish</button>}</div>}
 {tab==='home'&&courses.length>0&&!resume&&<button className="study-action" onClick={()=>go('courses')}>Kurslarimni ko‘rish <FiChevronRight/></button>}
 {tab==='more'&&<>
 <div className="study-menu">{extras.filter(([id])=>(!preview||['editor','cert'].includes(id))&&!(id==='invite'&&user.impersonating)).map(([id,title,Icon])=>
 <button key={id} onPointerEnter={()=>warmTab(id)} onFocus={()=>warmTab(id)} onClick={()=>go(id)}><Icon/>{title}<FiChevronRight/></button>)}</div>
 {!user.impersonating&&<Hub unread={data.unread} refresh={onNewsRead}/>}
 <Personalize/></>}
 {tab==='market'&&!preview&&<Market name={me.name} photo={me.photo?'/api/avatar/'+me.photo:null}/>}
 {tab==='invite'&&!user.impersonating&&<FriendInvite/>}
 {tab==='chat'&&(preview?<p>Shaxsiy chatlarni o‘quvchining o‘zi ochadi.</p>:<section className="study-chat">
 <p>O‘quvchiga yozish uchun uni ismi bo‘yicha toping.</p>
 <Connect chat qa={user.testClip}/>
 <StudentRooms count={data.room_invites} onChange={onNewsRead} label="Guruhlar va qo‘ng‘iroqlar"/>
 </section>)}
 {tab==='courses'&&<Deadlines test={user.testClip} data={data} catalog={allCourses} preview={user.impersonating&&!user.testClip} refresh={onNewsRead}/>}
 {tab==='profile'&&!user.impersonating&&<Safety/>}
 {tab==='profile'&&<Connect preview={user.impersonating&&!user.testClip} qa={user.testClip}/>}
 {tab==='medals'&&!preview&&<MedalLab/>}
 {tab==="channel" &&(!user.impersonating||user.testClip)&&<Channel/>}

 {tab==="profile"&&(!user.impersonating||user.testClip)&&<Campus me={me} courses={courses} refresh={onNewsRead} key={settings} settings={!!settings}/>}
 {['home','profile'].includes(tab)&&<Journey awards={()=>{setTab('cert');window.scrollTo(0,0)}} key={tab} profile={tab==='profile'} courses={courses} data={data} open={onResume} refresh={onNewsRead} preview={user.impersonating&&!user.testClip}/>}
 {tab==='home'&&!preview&&<div className="sc-links">
 <button onPointerEnter={()=>warmTab('market')} onFocus={()=>warmTab('market')} onClick={()=>go('market')}><b>S</b> SAIKO Coin · Market <FiChevronRight/></button>
 <button onPointerEnter={()=>warmTab('medals')} onClick={()=>go('medals')}><FiAward/> Medallar</button></div>}
 {tab==='home'&&!user.impersonating&&<button className="invite-banner" onClick={()=>go('invite')}>
 <span><FiGift/></span><span><small>Do‘stingizni taklif qiling</small>
 <strong>15 kun bepul o‘qish + 300 Coin</strong>
 <span>Do‘stingiz kodingizni kiritib, o‘z kursi uchun to‘laydi. To‘lov tasdiqlangach, sovg‘a sizga beriladi.</span>
 <b>Taklif kodim <FiChevronRight/></b></span></button>}
 {tab==='profile'&&<><div className="dash-grid"><div className="dash-stat"><FiCheckCircle/><strong>{topics.filter(t=>t.status==='done').length}</strong><small>Tugatilgan darslar</small></div><div className="dash-stat"><FiZap/><strong><Counter value={data?.xp??0}/></strong><small>XP</small></div><div className="dash-stat"><FiAward/><strong>{data?.streak??0}</strong><small>Ketma-ket kunlar</small></div></div><LevelCard data={data}/></>}
 {tab==='courses'&&<>{!courses.length && <p className="muted">Hozircha kurs biriktirilmagan. Administrator kurs qo‘shgach shu yerda ko‘rinadi.</p>}<BigCarousel>{courses.map(c=><BigCard key={c.id} icon={<CourseIcon id={c.id}/>} title={c.title} desc={c.desc} meta={`${c.sections.length} ta bo'lim`} progress={progressOf(c.sections.flatMap(s=>s.topics))} onClick={()=>onOpenCourse(c.id)}/>)}</BigCarousel></>}
 {tab==="profile"&&user.impersonating&&!user.testClip&&<><section className="myProfile"><Portrait person={me} size={94}/><div><small>SHAXSIY PROFIL</small><h1>Salom, {me.name}!</h1><p>Mas’ul ustoz · {me.mentor}</p></div><div><strong>{me.xp} Coin</strong><p>{me.rank}-o‘rin · {data?.board?.length} o‘quvchi</p></div></section>
 <section className="grad tools account-tools"><p>Admin ko‘rish rejimi. Profilni tahrirlash va dizayn tanlash uchun o‘quvchi o‘z hisobidan kiradi.</p>
 {me.member_key&&<MemberSummary person={{key:me.member_key}}/>}</section></>}
 {tab==='rank'&&<><h2 className="block-title">O‘quvchilar reytingi</h2><div className="segments">{[['all','Umumiy'],['day','Bugun'],['week','Haftalik'],['month','Oylik']].map(([id,t])=><button key={id} aria-pressed={period===id} onClick={()=>{if(period!==id){periodSet(id)}}}>{t}</button>)}</div>
 {ranking.length>0&&<div className="sc-top">{ranking.slice(0,3).map(i=><div key={i.rank}><Portrait person={i} size={60}/><b>#{i.rank}</b><strong>{i.name}</strong>{i.xp} Coin</div>)}</div>}
 {ranking.filter(i=>i.me).map(i=><strong key={i.rank}>Siz · {i.rank}-o‘rin · {i.xp} Coin</strong>)}
  <p className="liveInfo">{offline?<button className="study-action" onClick={()=>{setOffline(false);reload(n=>n+1)}}>Aloqa uzildi · Qayta urinish</button>:!board&&!ranking.length?'Reyting yuklanmoqda…':'Har 20 soniyada yangilanadi'}</p>{!board&&!ranking.length?null:<Leaderboard board={ranking} preview={user.impersonating&&!user.testClip} edit={()=>{configure(i=>i+1);setTab('profile');window.scrollTo(0,0)}}/>}<h2 className="block-title">Admin profili</h2><Showcase who="creator"/></>}
 {tab==='editor'&&<><Editor storageKey={`editor:${user.phone}`} legacyKey={`editor:${me.name}`}/></>}
 {tab==='cert'&&<Graduation courses={courses} data={data} refresh={onNewsRead} preview={user.impersonating&&!user.testClip}/>}
 </Suspense>

 <nav className="student-dock study-dock" aria-label="Asosiy navigatsiya">{tabs.map(([id,label,Icon])=><button key={id} aria-current={tab===id} onPointerEnter={()=>warmTab(id)} onFocus={()=>warmTab(id)} onClick={()=>go(id)}><Icon/><span>{label}</span>{id==='chat'&&data.room_invites>0&&<b>{data.room_invites}</b>}</button>)}</nav>
 <NewsModal news={data?.news} onClose={onNewsRead}/></Page>;
}
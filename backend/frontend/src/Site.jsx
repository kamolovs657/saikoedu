import { useEffect, useState } from 'react';
import { FiHome, FiBookOpen, FiAward, FiCode, FiClock, FiCheckCircle, FiZap } from 'react-icons/fi';
import { Page, BigCarousel, BigCard, getName, progressOf } from './Layout.jsx';
import { LevelCard, Leaderboard, NewsModal } from './Rewards.jsx';
import Editor from './Editor.jsx';
export default function Site({user,courses,data,onNewsRead,onLogout,onOpenCourse}) {
 const [tab,setTab]=useState('home'); const [clock,setClock]=useState(new Date());
 useEffect(()=>{const t=setInterval(()=>setClock(new Date()),1000);return()=>clearInterval(t)},[]);
 const topics=courses.flatMap(c=>c.sections.flatMap(s=>s.topics));
 const month=Number(new Intl.DateTimeFormat('en',{timeZone:'Asia/Tashkent',month:'numeric'}).format(clock));
 const tabs=[['home','Asosiy',FiHome],['courses','Kurslar',FiBookOpen],['rank','Reyting',FiAward],['editor','Kod',FiCode]];
 return <Page user={user} onLogout={onLogout}>
 {month===12&&<div className="winter-lights" aria-hidden="true">{Array.from({length:20},(_,i)=><i key={i} style={{'--bulb':['#b8afff','#7ee5da','#f4c879','#f6a4cf'][i%4]}}/>)}</div>}
 <section className="hero"><div className="dash-clock"><FiClock/> Toshkent · {clock.toLocaleString('uz-UZ',{timeZone:'Asia/Tashkent',hour:'2-digit',minute:'2-digit',second:'2-digit'})}</div><h1>Salom, <span>{getName(user)}</span></h1><p>Bugun yangi bilimlar sari bir qadam.</p></section>
 {tab==='home'&&<><div className="dash-grid"><div className="dash-stat"><FiCheckCircle/><strong>{topics.filter(t=>t.status==='done').length}</strong><small>Tugatilgan darslar</small></div><div className="dash-stat"><FiZap/><strong>{data?.xp??0}</strong><small>XP ballari</small></div><div className="dash-stat"><FiAward/><strong>{data?.streak??0}</strong><small>Ketma-ket kunlar</small></div></div><LevelCard data={data}/><div className="panel"><FiClock/> Foydalanish muddati: {data?.access_end ? new Date(data.access_end*1000).toLocaleString("uz-UZ",{timeZone:"Asia/Tashkent"}) : "Cheklanmagan"}</div></>}
 {(tab==='home'||tab==='courses')&&<><h2 className="block-title">Mening kurslarim</h2>{!courses.length && <p className="muted">Hozircha kurs biriktirilmagan. Administrator kurs qo‘shgach shu yerda ko‘rinadi.</p>}<BigCarousel>{courses.map(c=><BigCard key={c.id} icon={<FiCode/>} title={c.title} desc={c.desc} meta={`${c.sections.length} ta bo'lim`} progress={progressOf(c.sections.flatMap(s=>s.topics))} onClick={()=>onOpenCourse(c.id)}/>)}</BigCarousel></>}
 {tab==='rank'&&<><h2 className="block-title">Reyting</h2>{data?.board?.length?<Leaderboard board={data.board}/>:<p className="muted">Hozircha natijalar yo'q.</p>}</>}
 {tab==='editor'&&<><h2 className="block-title">Kod muharriri</h2><Editor storageKey={`editor:${getName(user)}`}/></>}
 <nav className="student-dock" aria-label="Asosiy navigatsiya">{tabs.map(([id,label,Icon])=><button key={id} aria-current={tab===id} onClick={()=>{setTab(id);window.scrollTo(0,0)}}><Icon/><span>{label}</span></button>)}</nav>
 <NewsModal news={data?.news} onClose={onNewsRead}/></Page>;
}

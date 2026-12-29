import {lazy, useMemo} from 'react'
import {Locked} from "./Billing"
import { STUDENT_COURSES as COURSES } from "./catalog";
import Site from './Site.jsx'
import CoursePage from "./CoursePage.jsx";
import SectionPage from "./SectionPage.jsx";
const Lesson=lazy(()=>import('./Lesson.jsx'))

export default function Student({user,data,setData,guard,view,go,back,refresh,leaveStudent,logout}){
  // Server holatini (qulf, tugagan mavzular) kurslar ro'yxatiga qo'shamiz
  const courses = useMemo(()=>COURSES.filter(c => data?.courses?.includes(c.id)).map((c) => ({
    ...c,
    sections: c.sections.map((s) => ({
      ...s,
      topics: s.topics.map((t) => ({ ...t, status: data?.topics?.[t.id]?.status || "locked", test_skipped: data?.topics?.[t.id]?.test_skipped || false })),
    })),
  })),[data.courses,data.topics]);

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
  const wrap = (el) => <>{banner}{el}</>;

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
      onResume={go}
      data={data}
      onNewsRead={refresh}
      onLogout={logout}
      onOpenCourse={(id) => go({ page: "course", courseId: id })}
    />
  );
}
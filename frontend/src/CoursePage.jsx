import {AiLab} from "./AiLab"
import CourseIcon from './CourseIcon'
import Graduation from "./Graduation"
import { Page, BigCarousel, BigCard, progressOf } from "./Layout.jsx";

export default function CoursePage({ data, refresh, user, onLogout, openProfile, course, onBack, onOpenSection }) {
  return (
    <Page openProfile={openProfile} user={user} onLogout={onLogout} onBack={onBack}>
      <section className="hero">
        <div className="hero-icon">{<CourseIcon id={course.id}/>}</div>
        <h1>{course.title}</h1>
        <p>{course.desc}</p>
      </section>

      {course.id==='ai' && <AiLab/>}
      <h2 className="block-title">Bo'limni tanlang</h2>
      <BigCarousel>
        {course.sections.map((s) => (
          <BigCard
            key={s.id}
            icon={<CourseIcon id={course.id}/>}
            title={s.title}
            desc={s.desc}
            meta={`${s.topics.filter(t=>!t.is_final).length} ta mavzu`}
            progress={progressOf(s.topics)}
            onClick={() => onOpenSection(s.id)}
          />
        ))}
      </BigCarousel><Graduation data={data} courses={[course]} preview={user.impersonating} refresh={refresh}/>
    </Page>
  );
}
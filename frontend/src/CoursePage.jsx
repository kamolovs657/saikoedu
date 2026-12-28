import Graduation from "./Graduation"
import { Page, BigCarousel, BigCard, progressOf } from "./Layout.jsx";

export default function CoursePage({ data, refresh, user, onLogout, course, onBack, onOpenSection }) {
  return (
    <Page user={user} onLogout={onLogout} onBack={onBack}>
      <section className="hero">
        <div className="hero-icon">{<img src={"/course-icons/"+course.id+".png"} alt=""/>}</div>
        <h1>{course.title}</h1>
        <p>{course.desc}</p>
      </section>

      <h2 className="block-title">Bo'limni tanlang</h2>
      <BigCarousel>
        {course.sections.map((s) => (
          <BigCard
            key={s.id}
            icon={<img src={"/course-icons/"+course.id+".png"} alt=""/>}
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
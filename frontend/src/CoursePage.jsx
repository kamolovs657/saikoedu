import { FiCode } from "react-icons/fi";
import { Page, BigCarousel, BigCard, progressOf } from "./Layout.jsx";

export default function CoursePage({ user, onLogout, course, onBack, onOpenSection }) {
  return (
    <Page user={user} onLogout={onLogout} onBack={onBack}>
      <section className="hero">
        <div className="hero-icon">{<FiCode/>}</div>
        <h1>{course.title}</h1>
        <p>{course.desc}</p>
      </section>

      <h2 className="block-title">Bo'limni tanlang</h2>
      <BigCarousel>
        {course.sections.map((s) => (
          <BigCard
            key={s.id}
            icon={<FiCode/>}
            title={s.title}
            desc={s.desc}
            meta={`${s.topics.length} ta mavzu`}
            progress={progressOf(s.topics)}
            onClick={() => onOpenSection(s.id)}
          />
        ))}
      </BigCarousel>
    </Page>
  );
}
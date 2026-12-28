import {COURSES} from './courses.js'
// Keep original course records available to administrators reviewing older submissions.
export const STUDENT_COURSES=COURSES.map(c=>c.id==='web'
 ? {...c,sections:c.sections.filter(s=>s.id!=='WEB-INTRO')} : c)

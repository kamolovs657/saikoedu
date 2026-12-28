import {COURSES} from './courses.js'
// Use the same active catalog on all screens. Historical records stay in storage.
export const STUDENT_COURSES=COURSES.map(c=>c.id==='web'
 ? {...c,sections:c.sections.filter(s=>s.id!=='WEB-INTRO')} : c)

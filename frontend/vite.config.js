import {STUDENT_COURSES} from "./src/catalog.js"
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  define: {
    __COURSE_SUMMARY__: JSON.stringify(STUDENT_COURSES.map(({id,title,desc,sections})=>({
      id,title,desc,sections:sections.length,outline:sections.map(s=>s.title),
      lessons:sections.reduce((n,s)=>n+s.topics.filter(t=>!t.is_final).length,0)
    })))
  },
  build: { target: 'chrome76', cssTarget: 'chrome76' },
  plugins: [react()],
  server: { proxy: { "/api": "http://127.0.0.1:5000" } },
});
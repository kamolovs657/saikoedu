const labels={objective:"Maqsad",description:"Vazifa",scenario:"Vaziyat",design_brief:"Dizayn topshirig‘i",requirements:"Talablar",steps:"Ish tartibi",technologies:"Texnologiyalar",tools:"Vositalar",starter_code:"Boshlang‘ich kod",starter_files:"Fayllar",terminal_commands:"Terminal",api_endpoints:"API",database_requirements:"Baza talablari",testing_instructions:"Tekshirish",design_requirements:"Dizayn talablari",export_requirements:"Eksport",sample_data:"Namuna",formula_examples:"Formulalar",file_requirements:"Fayl talablari",functional_requirements:"Funksiyalar",technical_requirements:"Texnik talablar",milestones:"Bosqichlar",deliverables:"Natijalar",database_models:"Modellar",security_requirements:"Xavfsizlik",expected_result:"Kutilgan natija",submission_instructions:"Topshirish",grading_criteria:"Baholash mezonlari"}
export function Value({v}){
 if(Array.isArray(v))return <ol>{v.map((x,i)=><li key={i}><Value v={x}/></li>)}</ol>
 if(v && typeof v==="object")return Object.entries(v).map(([k,x])=><div key={k}><b>{k.replaceAll("_"," ")}</b> · <Value v={x}/></div>)
 return String(v??"")
}
export default function Practice({items}){
 return <div className="tasks">{items.map(a=><article key={a.assignment_id||a.project_id}>
 <small>{a.project_id?"Yakuniy loyiha":"Amaliy ish"} · {a.estimated_minutes?a.estimated_minutes+" daqiqa":a.estimated_hours+" soat"} · {a.max_score} ball</small>
 <h2>{a.title}</h2>
 {Object.entries(labels).map(([k,title])=>a[k]&&Object.keys(a[k]).length?<section key={k}><h4>{title}</h4><Value v={a[k]}/></section>:null)}
 </article>)}{items.length>1&&<p>Amaliy ish va loyihani bitta ZIP faylda yuboring.</p>}</div>
}

import {api} from "./api"
import {useState} from "react"
export default function Recovery(){
 const [msg,setMsg]=useState("")
 return <details className="recover"><summary>Bosh admin kirishini tiklash</summary>
 <form onSubmit={async e=>{e.preventDefault();const f=e.currentTarget;try{await api("owner/reset",Object.fromEntries(new FormData(f)));f.reset();setMsg("Yangi parol saqlandi. Yuqorida tizimga kiring.")}catch(e){setMsg(e.message)}}}>
 <input required name="number" placeholder="Bosh admin telefoni"/>
 <input required name="key" type="password" autoComplete="off" placeholder="Bir martalik tiklash kaliti"/>
 <details><summary>Qo‘shimcha savollar</summary>
 {["Ism","Taxallus","Tug‘ilgan sana","Otangizning ismi","Bobongizning ismi"].map((x,i)=><label key={x}>{x}<input name={["name","alias","birth","father","grandfather"][i]} type={i===2?"date":"text"}/></label>)}
 <label>Sevimli qo‘shig‘ingiz qaysi?<select name="song"><option>Blinding Lights</option><option>Let It Happen</option><option>Believer</option><option>Shape of You</option></select></label></details>
 <input required type="password" name="password" minLength={12} autoComplete="new-password" placeholder="Yangi parol (12+ belgi)"/>
 <button className="btn">Parolni yangilash</button><p role="status">{msg}</p></form></details>
}

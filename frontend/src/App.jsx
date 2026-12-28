import Landing from "./Landing"
import {useEffect,lazy,Suspense} from "react"
const PracticeBattle=lazy(()=>import("./Hub").then(m=>({default:m.PracticeBattle})))
const Portfolio=lazy(()=>import("./Campus").then(m=>({default:m.Portfolio})))
const Verify=lazy(()=>import('./Certificate').then(m=>({default:m.Verify})))
const Account=lazy(()=>import("./Account.jsx"))

export default function App() {
  const route=location.pathname.replace(/\/$/,"")
  useEffect(()=>{
    const restore=e=>{if(e.persisted)location.reload()}
    addEventListener("pageshow",restore)
    return ()=>removeEventListener("pageshow",restore)
  },[])
  if(route==="/battle")return <Suspense fallback="Yuklanmoqda…"><PracticeBattle/></Suspense>
  if(route.startsWith("/u/"))return <Suspense fallback="Yuklanmoqda…"><Portfolio/></Suspense>
  if(route==='/verify'||route.startsWith('/verify/'))return <Suspense fallback="Yuklanmoqda…"><Verify/></Suspense>
  if(["","/landing.html","/index.html"].includes(route))return <Landing/>
  return <Suspense fallback="Yuklanmoqda…"><Account/></Suspense>
}

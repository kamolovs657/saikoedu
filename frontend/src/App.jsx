import Landing from "./Landing"
import {useEffect,lazy,Suspense} from "react"
const Account=lazy(()=>import("./Account.jsx"))

export default function App() {
  const route=location.pathname.replace(/\/$/,"")
  useEffect(()=>{
    const restore=e=>{if(e.persisted)location.reload()}
    addEventListener("pageshow",restore)
    return ()=>removeEventListener("pageshow",restore)
  },[])
  if(["","/landing.html","/index.html"].includes(route))return <Landing/>
  return <Suspense fallback="Yuklanmoqda…"><Account/></Suspense>
}

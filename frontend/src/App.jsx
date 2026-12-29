const Family=lazy(()=>import('./Control').then(m=>({default:m.Family})))
import Loading from "./Loading"
import Landing from "./Landing"
import {loadSession} from "./api"
import {useEffect,lazy,Suspense} from "react"
const Portfolio=lazy(()=>import("./Campus").then(m=>({default:m.Portfolio})))
const Verify=lazy(()=>import('./Certificate').then(m=>({default:m.Verify})))
const sessionCheck=['/admin','/student','/login'].includes(location.pathname.replace(/\/$/,''))?(window.saikoSession||loadSession().catch(()=>null)):null
delete window.saikoSession
const loadAccount=()=>import("./Account.jsx")
const Account=lazy(loadAccount)
function warmAccount(){
  if(!navigator.connection?.saveData) loadAccount().catch(()=>{})
}

export default function App() {
  const route=location.pathname.replace(/\/$/,"")
  useEffect(()=>{
    dispatchEvent(new Event('saiko-ready'))
    const idle=route===''||route==='/index.html'?setTimeout(warmAccount,1200):null
    const restore=e=>{if(e.persisted)location.reload()}
    addEventListener("pageshow",restore)
    return ()=>{clearTimeout(idle);removeEventListener("pageshow",restore)}
  },[])
  if(route==="/family")return <Suspense fallback={<Loading/>}><Family/></Suspense>
  if(route.startsWith("/u/"))return <Suspense fallback={<Loading/>}><Portfolio/></Suspense>
  if(route==='/verify'||route.startsWith('/verify/'))return <Suspense fallback={<Loading/>}><Verify/></Suspense>
  if(["","/landing.html","/index.html"].includes(route))return <Landing warmAccount={warmAccount}/>
  return <Suspense fallback={<Loading/>}><Account sessionCheck={sessionCheck}/></Suspense>
}

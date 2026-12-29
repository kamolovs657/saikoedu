import {Component} from "react"
import {reportError} from "./api"

// Only retry a failed initial module import. Never refresh during an active lesson.
const key='saiko:entry-retry'
const isImport=error=>/failed to fetch dynamically imported module|importing a module script failed|error loading dynamically imported module|unable to preload css|loading chunk .* failed/i.test(error?.message||'')
function retryOnce(){
 if(!navigator.onLine)return
 try{
  const previous=Number(sessionStorage.getItem(key))
  const now=Date.now()
  if(previous&&now-previous<120000)return
  sessionStorage.setItem(key,String(now))
 }catch{return}
 location.reload()
}
export default class StartupBoundary extends Component {
 state={failed:false}
 static getDerivedStateFromError(error){
  if(!isImport(error))throw error
  return {failed:true}
 }
 componentDidCatch(error){
  reportError(error.message,error.stack)
  if(navigator.onLine)retryOnce()
  else window.addEventListener('online',retryOnce,{once:true})
 }
 componentWillUnmount(){window.removeEventListener('online',retryOnce)}
 render(){
  if(!this.state.failed)return this.props.children
  return <div className="saiko-start" role="alert"><div className="splash-core" style={{maxWidth:360,padding:22}}>
   <strong>SAIKO EDU</strong>
   <small>{navigator.onLine?'Sahifa to‘liq yuklanmadi. Qayta urinib ko‘ring.':'Internetga ulaning va sahifani qayta yuklang.'}</small>
   <button className="btn" onClick={()=>location.reload()}>Qayta yuklash</button>
  </div></div>
 }
}
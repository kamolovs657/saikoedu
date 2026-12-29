import {useEffect, useState} from 'react'
import Loading from './Loading'

// Begin route I/O in parallel with the session check. Avoid consecutive
// Suspense fallback transitions for modules which have already resolved.
export function routeModule(load,preload){
  let pending
  function start(){
    if(!pending) pending=load().then(m=>({View:m.default}),error=>({error}))
    return pending
  }
  if(preload) start()
  return function Route(props){
    const [result,setResult]=useState(null)
    useEffect(()=>{
      let active=true
      start().then(value=>{if(active)setResult(value)})
      return ()=>{active=false}
    },[])
    if(!result)return <Loading/>
    if(result.error)throw result.error
    const View=result.View
    return <View {...props}/>
  }
}

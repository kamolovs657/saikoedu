import {renderToString} from 'react-dom/server'
import {Festival} from './Festival'
import Landing from './Landing'

// Public content only. The private routes use a separate, empty app shell.
export function render(){
  return renderToString(<Festival initialPublic><Landing/></Festival>)
}

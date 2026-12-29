import {renderToStaticMarkup} from 'react-dom/server'
import {Festival} from './Festival'
import {FirstScreen} from './Landing'
export const preview=renderToStaticMarkup(<Festival><FirstScreen/></Festival>)

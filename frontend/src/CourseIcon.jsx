import {reels} from './courseReels'

const artwork = new Set(['web','python','design','literacy','backend','blender','cyber','kali'])

export default function CourseIcon({id}) {
  if (artwork.has(id)) return <img src={'/course-icons/'+id+'.png'} alt=""/>
  const [Icon,color] = reels[id] || reels.web
  return <Icon size={44} color={color} aria-hidden="true"/>
}

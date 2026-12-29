import {Portrait} from './AtelierArt'
import './memberPortrait.css'

// The server supplies only catalog art and public portfolio image flags.
// Private photos are fallbacks only on pages that already received them.
export default function MemberPortrait({person={},size=44,source}){
  const badge=person.badge||{}
  const look=badge.equipped||{}
  const handle=badge.handle||person.handle
  const creator=badge.creator
  const rev=badge.revision||0
  const personal=creator
    ?badge.image?'/api/showcase/creator/avatar?v='+rev:badge.portrait?'/api/showcase/creator/portrait?v='+badge.art_revision:null
    :handle&&(badge.image||person.has_avatar)?'/api/portfolio/'+handle+'/image/avatar':null
  const src=source||personal||(person.photo?'/api/avatar/'+person.photo:null)
  const layer=badge.frame&&(creator||handle)
    ?'/api/showcase/'+(creator?'creator':'@'+handle)+'/frame?v='+(badge.art_revision||rev):null
  const ring=look.frame?0:badge.ring||0
  return <i aria-hidden="true" className="mp-face" data-paused={!!badge.still} data-frame-id={look.frame} data-avatar-id={look.avatar}
    style={{'--mp-size':size+'px','--mp-tone':badge.color||'#92caff'}}>
    <i className="mp-disc" data-art={!!(look.frame||layer)} data-ring={ring}>
      <Portrait look={look} src={src} name={person.name||person.nickname||person.by||'S'}>
        {layer&&<img alt="" loading="lazy" className="mp-overlay" src={layer}/>}
      </Portrait>
    </i>
  </i>
}

import {sha256} from '@noble/hashes/sha2.js'
import {bytesToHex} from '@noble/hashes/utils.js'
import {api} from './api.js'

async function sendPart(token, index, bytes) {
  const headers = {
    'X-Requested-With': 'saiko',
    'X-Upload-Token': token,
    'X-Part-SHA256': bytesToHex(sha256(bytes)),
    'Content-Type': 'application/octet-stream'
  }
  for(let attempt=0; attempt<3; attempt++){
    let res
    try {
      res=await fetch('/api/admin/media/part/'+index,{method:'POST',headers,body:bytes,signal:AbortSignal.timeout(90000)})
    } catch {
      if(attempt===2) throw new Error('Aloqa uzildi. Avvalgi fayl saqlandi. Internetni tekshiring.')
    }
    if(res?.ok && (await res.json()).ok) return
    if(res && (res.status<500 || attempt===2)){
      const detail=await res.json().catch(()=>null)
      throw new Error(detail?.error || 'Yuklash tugamadi. Server va Turso bo‘sh joyini tekshiring.')
    }
    await new Promise(done=>setTimeout(done,1000*(attempt+1)))
  }
}

export async function uploadLesson(topic,kind,file,previous,progress) {
  const ext=file.name.split('.').pop().toLowerCase()
  const {token,partSize}=await api('admin/media/start',{topic,kind,size:file.size,ext,previous:previous||''})
  if(!token || !partSize) throw new Error('Yuklash xizmati ishlamayapti.')
  const hash=sha256.create()
  for(let offset=0;offset<file.size;offset+=partSize){
    const bytes=new Uint8Array(await file.slice(offset,offset+partSize).arrayBuffer())
    hash.update(bytes)
    await sendPart(token,offset/partSize,bytes)
    progress(Math.floor(100*(offset+bytes.length)/file.size))
  }
  return api('admin/media/finish',{sha256:bytesToHex(hash.digest())},token)
}

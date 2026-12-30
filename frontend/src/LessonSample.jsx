import {useRef,useState} from 'react'
import {FiCheck,FiCopy} from 'react-icons/fi'

export function Sample({text,label='Kod namunasi',editable=false}) {
  const [status,setStatus]=useState('')
  const [value,setValue]=useState(text)
  const sample=useRef(null)
  async function copy(){
    try {
      await navigator.clipboard.writeText(value)
      setStatus('Nusxalandi')
    } catch {
      if(editable) sample.current.select()
      else {
        const range=document.createRange()
        range.selectNodeContents(sample.current)
        const selection=window.getSelection()
        selection.removeAllRanges()
        selection.addRange(range)
      }
      setStatus('Matnni nusxalang')
    }
  }
  return <div className="eduSample">
    <div><span>{label}</span>
      <button type="button" onClick={copy} disabled={!value.trim()} aria-live="polite">
        {status==='Nusxalandi'?<FiCheck/>:<FiCopy/>}{status||'Nusxalash'}
      </button>
    </div>
    {editable ? <textarea aria-label={label+'ni tahrirlash'} ref={sample} value={value}
      onChange={e=>{setValue(e.target.value);setStatus('')}} rows={Math.min(9,Math.max(3,value.split('\n').length,Math.ceil(value.length/33)))}/>
      :<pre ref={sample}><code>{value}</code></pre>}
    {editable && value!==text && <button type="button" onClick={()=>{setValue(text);setStatus('')}}>Asl namunaga qaytish</button>}
  </div>
}

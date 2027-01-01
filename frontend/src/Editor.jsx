import {useState,useRef,useEffect} from 'react';
import './studio.css';
const HTML_START='<!DOCTYPE html>\n<html lang="en">\n<head>\n    <meta charset="UTF-8">\n    <meta name="viewport" content="width=device-width, initial-scale=1.0">\n    <title>Document</title>\n</head>\n<body>\n    \n</body>\n</html>';
const initial={'index.html':HTML_START,'style.css':'/* CSS kodlaringiz */\n','script.js':'// JavaScript kodlaringiz\n','main.py':'print("Salom!")'};
const snippets={'index.html':['<div></div>','<h1></h1>','<p></p>','<button></button>','<a href=""></a>'],'style.css':['display: flex;','color: ','margin: ','padding: ','@media (max-width: 600px) {}'],'script.js':['console.log()','const ','function () {}','document.querySelector()'],'main.py':['print()','for i in range(5):','def main():','if __name__ == "__main__":']};
export function highlight(code){
 const chunks=code.split(/(<!--[\s\S]*?-->|\/\*[\s\S]*?\*\/|\/\/[^\n]*|#[^\n]*|"[^"\n]*"|'[^'\n]*'|<\/?[a-zA-Z][\w:-]*|<!DOCTYPE|\b(?:const|let|var|function|return|if|else|for|while|class|def|import|from|print|console)\b|\b\d+(?:\.\d+)?\b|[<>])/g);
 return chunks.map((x,i)=>{let c=/^(<!--|\/\*|\/\/|#)/.test(x)?'comment':/^["']/.test(x)?'string':/^</.test(x)||x==='>'?'tag':/^\d/.test(x)?'number':/^(const|let|var|function|return|if|else|for|while|class|def|import|from|print|console)$/.test(x)?'keyword':'';return <span key={i} className={c?"studio-token-"+c:undefined}>{x}</span>})
}
export default function Editor({storageKey='studio',legacyKey}){
 const [saved,note]=useState(''),[online,network]=useState(navigator.onLine)
 useEffect(()=>{const check=()=>network(navigator.onLine);addEventListener('online',check);addEventListener('offline',check);return()=>{removeEventListener('online',check);removeEventListener('offline',check)}},[])
 const [files,S]=useState(()=>{try{return {...initial,...JSON.parse(localStorage.getItem(storageKey+':studio')??localStorage.getItem(legacyKey+':studio'))}}catch{return initial}}),[file,F]=useState('index.html'),[out,O]=useState(['SAIKO shell — help buyrug‘ini yozing.']),[cmd,C]=useState(''),[preview,P]=useState(''),[busy,B]=useState(false),[mobileView,M]=useState('code');
 const area=useRef(),worker=useRef(),frame=useRef(),color=useRef(),lines=useRef();
 useEffect(()=>{try{localStorage.setItem(storageKey+':studio',JSON.stringify(files));note('Saqlandi')}catch{note('Saqlanmadi • faylni yuklab oling')}},[files,storageKey]);
 useEffect(()=>{const receive=e=>{if(e.source===frame.current?.contentWindow&&e.data?.studio===true)O(o=>[...o,String(e.data.text)].slice(-200))};window.addEventListener('message',receive);return()=>{window.removeEventListener('message',receive);worker.current?.terminate()}},[]);
 function cursor(pos){requestAnimationFrame(()=>{const a=area.current;if(a){a.focus();a.setSelectionRange(pos,pos);sync()}})}
 function insert(t){const a=area.current;if(!a)return;const start=a.selectionStart,end=a.selectionEnd;S(f=>({...f,[file]:f[file].slice(0,start)+t+f[file].slice(end)}));cursor(start+t.length)}
 function boilerplate(force=false){
   if(files['index.html'].trim() && files['index.html'].trim()!=='!' && !force){if(!confirm("index.html ichidagi kod HTML boshlang‘ich shabloniga almashtirilsinmi?"))return;}
   F('index.html');M('code');S(f=>({...f,'index.html':HTML_START}));cursor(HTML_START.indexOf('    \n</body>')+4);
 }
 function sync(){const a=area.current;if(a){if(color.current){color.current.scrollTop=a.scrollTop;color.current.scrollLeft=a.scrollLeft}if(lines.current)lines.current.scrollTop=a.scrollTop}}
 const [wide,expand]=useState(false),[feedback,tell]=useState('')
 function addFile(folder=''){
  const name=prompt('Fayl yoki papka bilan yo‘l. Masalan, src/app.js',folder)?.trim()
  if(!name)return
  if(!/^(?:[\w-]+\/)*[\w-]+\.(html|js|css|py|txt|json|md)$/.test(name)||name.length>90||name in files){tell('Boshqa nom tanlang. Masalan, src/app.js');return}
  S(v=>({...v,[name]:''}));F(name);M('code');tell('')
 }
 async function download(){
  try{
   const {zipSync,strToU8}=await import('fflate')
   const zip=zipSync(Object.fromEntries(Object.entries(files).map(([k,v])=>[k,strToU8(v)])))
   const a=document.createElement('a')
   a.href=URL.createObjectURL(new Blob([zip],{type:'application/zip'}));a.download='SAIKO-Studio.zip';a.click()
   setTimeout(()=>URL.revokeObjectURL(a.href),30000)
  }catch{tell('ZIP yaratib bo‘lmadi.')}
 }
 function key(e){
   if(e.key==='Enter'&&!(file==='index.html'&&files[file].trim()==='!')){
    const line=files[file].slice(0,e.currentTarget.selectionStart).split('\n').pop()
    e.preventDefault();insert('\n'+line.match(/^\s*/)[0]+(/[{:[]\s*$/.test(line)?'    ':''))
   }
   if(e.key==='Tab'){e.preventDefault();if(file==='index.html'&&files[file].trim()==='!')boilerplate(true);else insert('    ')}
   if(e.key==='Enter'&&file==='index.html'&&files[file].trim()==='!'){e.preventDefault();boilerplate(true)}
 }
 function web(){
   // Compose a full document; browser sandbox prevents access to platform cookies or DOM.
   const doc=new DOMParser().parseFromString(files[file.endsWith('.html')?file:'index.html'],'text/html');
   const style=doc.createElement('style');style.textContent=files[file.endsWith('.css')?file:'style.css'].replace(/<\/style/gi,'<\\/style');doc.head.append(style)
   const logger=doc.createElement('script');logger.textContent='for(const k of ["log","error","warn"]){console[k]=(...a)=>parent.postMessage({studio:true,text:a.map(String).join(" ")},"*")}window.onerror=(m)=>console.error(m);';doc.head.prepend(logger)
   const script=doc.createElement('script');script.textContent=files[file.endsWith('.js')?file:'script.js'].replace(/<\/script/gi,'<\\/script');doc.body.append(script)
   P('<!DOCTYPE html>\n'+doc.documentElement.outerHTML);M('preview')
 }
 function python(){if(busy)return;B(true);M('terminal');const w=new Worker(import.meta.env.BASE_URL+'python-worker.js');worker.current=w;const timer=setTimeout(()=>{w.terminate();B(false);O(o=>[...o,'Vaqt limiti tugadi.'])},60000);w.onmessage=e=>{O(o=>[...o,e.data.text]);if(e.data.done){clearTimeout(timer);w.terminate();B(false)}};w.onerror=()=>{clearTimeout(timer);w.terminate();B(false);O(o=>[...o,'Python muhiti yuklanmadi. Internetni tekshiring.'])};w.postMessage(files[file.endsWith('.py')?file:'main.py'])}
 function execute(e){e.preventDefault();const c=cmd.trim();C('');O(o=>[...o,'~/saiko $ '+c]);if(c==='clear')O([]);else if(c==='help')O(o=>[...o,'help, ls, pwd, cat <file>, clear, python main.py, run']);else if(c==='ls')O(o=>[...o,Object.keys(files).join('  ')]);else if(c==='pwd')O(o=>[...o,'/home/saiko']);else if(c.startsWith('cat '))O(o=>[...o,files[c.slice(4)]??'Fayl topilmadi']);else if(c==='python main.py')python();else if(c==='run')web();else O(o=>[...o,'Bu buyruq virtual terminalda mavjud emas.'])}
 return <section className={"studio v10-studio"+(wide?" studio-expanded":"")} data-view={mobileView}>
  <header><div><strong>SAIKO CODE STUDIO</strong><small>Mahalliy kod muharriri</small></div><button className="studio-run" onClick={()=>file.endsWith('.py')?python():web()} disabled={busy}>▶ Run</button></header>
  <div className="studio-actions"><button onClick={()=>addFile()}>+ Fayl</button><button onClick={()=>{const folder=prompt('Papka nomi')?.trim();if(folder&&/^[a-zA-Z0-9_-]+$/.test(folder))addFile(folder+'/');else if(folder)tell('Papka nomini tekshiring')}}>+ Papka</button><button onClick={()=>expand(!wide)}>{wide?'Kichraytirish':'To‘liq ekran'}</button>
  <button onClick={async()=>{try{await navigator.clipboard.writeText(files[file]);tell('Nusxalandi')}catch{tell('Kodni qo‘lda nusxalang')}}}>Nusxa</button><button onClick={download}>ZIP yuklash</button><small>{feedback}</small></div>
  <nav className="studio-file-nav">{Object.keys(files).map(k=><button key={k} aria-pressed={file===k} onClick={()=>{F(k);M('code')}}>{k}</button>)}</nav>
  <div className="studio-mobile-tabs">{[['code','Kod'],['preview','Natija'],['terminal','Terminal']].map(([id,label])=><button key={id} aria-pressed={mobileView===id} onClick={()=>M(id)}>{label}</button>)}</div>
  <div className="studio-grid"><div className="studio-edit"><div className="studio-tools"><button className="studio-template" onClick={()=>boilerplate()} title="HTML5 boshlang‘ich shablon">! HTML5</button><span>! + Enter / Tab</span></div><div className="studio-keys">{['  ','<','>','/','=','(',')','{','}','[',']',"'",':',';','"',...(snippets[file]||[])].map((k,i)=><button key={i} onClick={()=>insert(k)}>{k==='  '?'Tab':k}</button>)}</div>
   <div className="studio-code"><pre ref={lines} aria-hidden="true" className="studio-lines">{files[file].split('\n').map((_,i)=>i+1).join('\n')}</pre><div className="editor-layer"><pre ref={color} aria-hidden="true" className="studio-highlight">{highlight(files[file])}{'\n'}</pre><textarea ref={area} aria-label={file+" kod muharriri"} spellCheck={false} autoCapitalize="off" autoCorrect="off" value={files[file]} onScroll={sync} onChange={e=>S(f=>({...f,[file]:e.target.value}))} onKeyDown={key}/></div></div>
  <div className="studio-status"><span>{file} · UTF-8</span><span>{files[file].split('\n').length} qator · {online?'':'Oflayn · '}{saved}</span></div></div>
   <div className="studio-preview"><div className="studio-preview-head">Web natija {!preview&&<small>Run bosing</small>}</div><iframe ref={frame} title="Web natija" sandbox="allow-scripts" srcDoc={preview}/></div></div>
  <div className="studio-terminal"><strong>TERMINAL {busy?'— Python yuklanmoqda':''}</strong><pre>{out.join('\n')}</pre><form onSubmit={execute}><label>~/saiko $ </label><input aria-label="Terminal buyrug‘i" value={cmd} onChange={e=>C(e.target.value)} autoCapitalize="off"/><button>Enter</button></form></div>
 </section>
}

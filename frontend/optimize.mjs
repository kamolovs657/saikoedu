import sharp from 'sharp'
import {mkdir,writeFile,readdir,readFile} from 'node:fs/promises'
import {gzipSync} from 'node:zlib'
await sharp('public/saiko.png').resize(240,240,{fit:'inside'}).png({palette:true,quality:96}).toFile('dist/saiko.png')
for(const f of await readdir("dist/assets")){
 if(/\.(js|css)$/.test(f)){
 const path="dist/assets/"+f
 await writeFile(path+".gz",gzipSync(await readFile(path),{level:9}))
 }
}

await mkdir('dist/icons',{recursive:true})
for(const [file,n,pad] of [['app-192',192,0],['app-512',512,0],['apple-180',180,0],['maskable-512',512,54]]){
 const edge=n-2*pad
 let icon=sharp('public/saiko.png').resize(edge,edge,{fit:'contain'})
 if(pad)icon=icon.extend({top:pad,bottom:pad,left:pad,right:pad,background:'#052de5'})
 await icon.png({palette:true,quality:96}).toFile('dist/icons/'+file+'.png')
}

// Pre-render the public landing page. Its links work before React starts.
const {createServer} = await import('vite')
const server = await createServer({
  server:{middlewareMode:true,hmr:false,watch:null},
  optimizeDeps:{noDiscovery:true,include:[]}, appType:'custom'
})
try {
  const {render}=await server.ssrLoadModule('/src/prerender.jsx')
  const content=render()
  if(!content.includes('href="/login"'))throw Error('Missing landing page links')
  const html=await readFile('dist/index.html','utf8')
  const files=await readdir('dist/assets')
  const preload=files.filter(f=>/^(Account|Admin|Campus|Control|Display|Showcase|Ornament)-[\w-]+\.(js|css)$/.test(f)).map(f=>{
    const rel=f.endsWith('.js')?'modulepreload':'preload'
    const as=f.endsWith('.css')?' as="style"':''
    return `if(${f.startsWith('Admin-')?"route==='/admin'":"true"})document.head.insertAdjacentHTML('beforeend','<link rel="${rel}"${as} crossorigin href="/assets/${f}">')`
  }).join('\n')
  await writeFile('dist/app.html',html.replace('<title>',()=>`<script>
  (function(){
    const route=location.pathname.replace(/\\/$/,'')
    if(!['/student','/login','/admin'].includes(route))return
    const path='me?entry=1&dashboard=1'
    window.saikoSession=fetch('/api/'+path,{headers:{'X-Requested-With':'saiko'},cache:'no-store',priority:'high'})
      .then(r=>{
        if(!r.ok)return null
        window.dispatchEvent(new CustomEvent('entry-response',{detail:r.headers.get('X-Saiko-Duration')}))
        return r.json()
      }).catch(()=>null)
    ${preload}
  })()
  </script><title>`))
  const from=html.indexOf('<div id="root">')
  const to=html.indexOf('</body>',from)
  if(from<0||to<0||!html.slice(0,from).includes('type="module"'))throw Error('Unexpected Vite entry')
  let home=html.slice(0,from)+'<div id="root" data-public="1">'+content+'</div>'+html.slice(to)
  // Inline just the first screen. Fetch the rest without blocking paint.
  const [base, ...landing]=await Promise.all(['styles','discovery','final','v10','festival']
    .map(name=>readFile('src/'+name+'.css','utf8')))
  const critical=[base.split('/* Fondagi')[0],...landing].join('\n')
  home=home.replace('<title>',()=>'<style>'+critical+'</style><title>')
  home=home.replace(/<link\b[^>]*href="\/assets\/[\w-]+\.css"[^>]*>/g,tag=>
    tag.includes('rel="stylesheet"')?tag.replace('<link ','<link media="print" onload="this.media=\'all\'" '):tag)
  await writeFile('dist/index.html',home)
} finally {
  await server.close()
}

// Temporary viewport check. Only durations are displayed locally.
await writeFile('dist/phone-check.html',`<!doctype html><meta charset=utf-8><meta name=robots content=noindex>
<title>SAIKO EDU · Telefon sinovi</title>
<style>body{background:#101931;color:white;display:flex;justify-content:center;gap:20px;font:16px system-ui}iframe{border:1px solid #597596;border-radius:12px}output{white-space:pre-line}aside{width:290px}</style>
<iframe title="Telefon" width="390" height="844"></iframe><aside><h2>SAIKO EDU</h2>
<output></output></aside>
<script>
const frame=document.querySelector('iframe'), out=document.querySelector('output')
let generation=0
frame.onload=()=>{
 if(!frame.src)return
 const w=frame.contentWindow,d=frame.contentDocument
 const run=++generation
 let start=0,first=0,network=0,last=0,n=0,number=0
 function render(){
  if(generation!==run)return
  out.textContent=[w.innerWidth+' × '+w.innerHeight,'Ortiqcha kenglik '+(d.documentElement.scrollWidth-w.innerWidth),
    'Bosish '+number,'Kadr '+first+' ms','API '+network+' ms ('+n+')','Yangilanish '+last+' ms'].join('\\n')
 }
 function paint(){
  const seq=number
  w.requestAnimationFrame(()=>w.requestAnimationFrame(()=>{
   if(seq!==number)return
   last=Math.round(w.performance.now()-start)
   if(!first)first=last
   render()
  }))
 }
 d.addEventListener('click',()=>{
   start=w.performance.now();first=network=last=n=0;number++;paint()
 },true)
 new w.PerformanceObserver(items=>{
  for(const r of items.getEntries()){
   if(r.startTime<start-120||!r.name.startsWith(location.origin+'/api/')||r.initiatorType!=='fetch')continue
   network=Math.max(network,Math.round(r.responseEnd-start));n++;paint()
  }
 }).observe({type:'resource',buffered:true})
 new w.MutationObserver(()=>{if(w.performance.now()-start<6000)paint()}).observe(d.getElementById('root'),{subtree:true,childList:true})
 render()
}
if(self===top)frame.src='/admin?speed=1'
</script>`)

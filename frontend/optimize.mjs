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
  await writeFile('dist/app.html',html.replace('<title>',()=>`<meta name="robots" content="noindex, nofollow"><script>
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
  home=home.replace('<head>',`<head><script>
    try {
      const seen=['localStorage','sessionStorage'].some(key=>{
        try{return window[key].getItem('saiko-pixel-seen-v4')==='1'}catch{return false}
      })
      if(!location.hash&&!seen){
        document.documentElement.classList.add('sx-boot')
        setTimeout(()=>document.documentElement.classList.remove('sx-boot'),5000)
      }
    }catch{}
    // Queue a replay click even if hydration is still in progress.
    function queueReplay(e){
      if(e.target.closest?.('.sx-replay'))window.saikoReplayRequested=true
    }
    document.addEventListener('click',queueReplay,true)
    const bootTimer=setTimeout(()=>{
      document.documentElement.classList.remove('sx-boot')
      const retry=document.createElement('button')
      retry.id='saiko-boot-retry'
      retry.textContent='Qayta yuklash'
      retry.style.cssText='position:fixed;bottom:20px;left:50%;transform:translateX(-50%);background:#2559db;color:white;padding:14px 24px;z-index:2147483646;border-radius:16px'
      retry.onclick=()=>location.reload()
      document.body.appendChild(retry)
    },15000)
    addEventListener('saiko-ready',()=>{
      clearTimeout(bootTimer)
      document.getElementById('saiko-boot-retry')?.remove()
      document.removeEventListener('click',queueReplay,true)
    },{once:true})
  </script>`)
  // Inline just the first screen. Fetch the rest without blocking paint.
  const [base, ...landing]=await Promise.all(['styles','discovery','final','v10','festival']
    .map(name=>readFile('src/'+name+'.css','utf8')))
  const critical=[base.split('/* Fondagi')[0],...landing].join('\n')
  home=home.replace('<title>',()=>'<style>'+critical+'</style><title>')
  home=home.replace(/<link\b[^>]*href="\/assets\/[\w-]+\.css"[^>]*>/g,tag=>
    tag.includes('rel="stylesheet"')?tag.replace('<link ','<link media="print" onload="this.media=\'all\'" '):tag)
  // Only the public landing page is a search result. Never reuse these tags in app.html.
  const url='https://saikoedu.vercel.app/'
  const title='SAIKO EDU — O‘zbek tilida onlayn IT va dasturlash kurslari'
  const description='Web dasturlash, Python, sun’iy intellekt va grafik dizaynni o‘zbek tilida o‘rganing. Kurs dasturlari va narxlarini ko‘ring, amaliy mashqlarni sinab ko‘ring.'
  const logo=url+'icons/app-512.png'
  const schema={
    '@context':'https://schema.org',
    '@graph':[
      {'@type':'EducationalOrganization','@id':url+'#organization',name:'SAIKO EDU',url,logo},
      {'@type':'WebSite',name:'SAIKO EDU',url,inLanguage:'uz',publisher:{'@id':url+'#organization'}}
    ]
  }
  home=home.replace('<title>SAIKO EDU</title>',()=>`<title>${title}</title>
    <meta name="google-site-verification" content="lSICGiC4id8t0MdRSXTQroHPsuMe0gUdvmbvURtLM_w" />
    <meta name="google-site-verification" content="D8wS21RW2aMEvpxnb2C6dm55XfeFMMOlBWLPAvTg0_A" />
    <meta name="description" content="${description}">
    <link rel="canonical" href="${url}">
    <meta property="og:type" content="website">
    <meta property="og:site_name" content="SAIKO EDU">
    <meta property="og:title" content="${title}">
    <meta property="og:description" content="${description}">
    <meta property="og:url" content="${url}">
    <meta property="og:image" content="${logo}">
    <script type="application/ld+json">${JSON.stringify(schema)}</script>`)
  await writeFile('dist/index.html',home)
} finally {
  await server.close()
}

// Viewport fixtures for checking touch controls without changing the app.
const portrait=[[390,844],[320,568],[430,900]]
const landscape=[[568,320],[844,390],[667,375]]
const frames=sizes=>sizes.map(([w,h])=>`<iframe title="SAIKO ${w}" width="${w}" height="${h}" src="/#courses"></iframe>`).join('')
await writeFile('dist/portrait-preview.html',`<!doctype html><meta name="robots" content="noindex"><title>SAIKO EDU</title>
<style>body{background:#090e25}iframe{border:0;margin:0 8px 8px 0;vertical-align:top}
#horizontal{display:none}#horizontal:target{display:block}#horizontal:target~#vertical{display:none}</style>
<div id="horizontal"><template>${frames(landscape)}</template></div>
<div id="vertical"><template>${frames(portrait)}</template></div>
<script>
function mount(){
 for(const group of document.querySelectorAll('body>div')){
  const active=group.id===(location.hash==='#horizontal'?'horizontal':'vertical')
  if(!active)group.querySelectorAll('iframe').forEach(frame=>frame.remove())
  else if(!group.querySelector('iframe'))group.append(group.querySelector('template').content.cloneNode(true))
 }
}
mount()
addEventListener('hashchange',mount)
</script>`)

await import('./trials.mjs')

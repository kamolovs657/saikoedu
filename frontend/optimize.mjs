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

// Reuse the actual React components so the preview cannot drift from the catalog.
import {build} from 'vite'
import {rm} from 'node:fs/promises'
const outDir='node_modules/.saiko-preview'
await build({build:{ssr:'src/preview.jsx',outDir,emptyOutDir:true,
  rollupOptions:{output:{entryFileNames:'preview.mjs'}}}})
const {preview}=await import('./'+outDir+'/preview.mjs')
await rm(outDir,{recursive:true,force:true})
const entry=await readFile('dist/index.html','utf8')
if(!entry.includes('var initialSplash'))throw Error('Missing startup script')
const shell=preview.replace('class="mini-studio"','class="mini-studio" inert=""')
const html=entry.replace('var initialSplash',()=>`
 if (['/','/index.html','/landing.html'].includes(location.pathname)){
   document.getElementById('root').innerHTML=${JSON.stringify(shell).replaceAll('<','\\u003c')}
 }
 var initialSplash`).replace('if (!initialSplash.isConnected)', 'if (!initialSplash || !initialSplash.isConnected)')
await writeFile('dist/index.html',html)

// Start route dependencies in parallel without pulling student code into login.
const manifest=JSON.parse(await readFile('dist/.vite/manifest.json','utf8'))
function routeFiles(key, files=new Set()){
 const chunk=manifest[key]
 if(chunk.isEntry||files.has(chunk.file))return files
 files.add(chunk.file)
 for(const file of chunk.css||[])files.add(file)
 for(const dep of chunk.imports||[])routeFiles(dep,files)
 return files
}
const routes={
 login:[...routeFiles('src/Account.jsx')],
 student:[...routeFiles('src/Student.jsx',routeFiles('src/Account.jsx'))]
}
const preload=`<script>
(function(){
 var route=location.pathname.split('/')[1]
 if(route!=='student' && route!=='login')return
 var files=${JSON.stringify(routes)}
 files[route].forEach(function(file){
  var link=document.createElement('link')
  link.href='/'+file
  link.crossOrigin='anonymous'
  if(file.endsWith('.css'))link.rel='stylesheet'
  else link.rel='modulepreload'
  document.head.appendChild(link)
 })
})()
</script>`
await writeFile('dist/index.html',html.replace('</head>',()=>preload+'</head>'))

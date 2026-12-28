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

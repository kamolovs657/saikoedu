import sharp from 'sharp'
import {writeFile,readdir,readFile} from 'node:fs/promises'
import {gzipSync} from 'node:zlib'
await sharp('public/saiko.png').resize(240,240,{fit:'inside'}).png({palette:true,quality:96}).toFile('dist/saiko.png')
for(const f of await readdir("dist/assets")){
 if(/\.(js|css)$/.test(f)){
 const path="dist/assets/"+f
 await writeFile(path+".gz",gzipSync(await readFile(path),{level:9}))
 }
}

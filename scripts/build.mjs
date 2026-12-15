import {cp,rm,access,readdir,readFile} from 'node:fs/promises'
import {execFileSync} from 'node:child_process'
for(const dir of ['public','server','api','tests/browser']){
 for(const f of await readdir(dir)){
  if(f.endsWith('.js'))execFileSync(process.execPath,['--check',dir+'/'+f])
 }
}
const required=new Set(['index.html','main.js','style.css','mark.svg','grain.svg','admin.html','admin.js'])
for(const file of await readdir('public')){
 if(!/\.(html|js|css)$/.test(file))continue
 const contents=await readFile('public/'+file,'utf8')
 for(const match of contents.matchAll(/(?:\bfrom\s*['"]|\b(?:src|href)=['"]|url\(['"]?)\.?\/([\w./-]+\.(?:svg|woff|css|js|webp|png|json|vert|frag))/g)){
  required.add(match[1])
 }
}
for(const asset of required)await access('public/'+asset)
if((await readdir('public')).some(f=>/^(check\.html|qa-|test-run\.html)/.test(f)))throw new Error('Move QA fixtures outside the public build.')
await rm('dist',{force:true,recursive:true})
await cp('public','dist',{recursive:true})
console.log('Built browser files in dist/. Verified '+required.size+' static dependencies.')

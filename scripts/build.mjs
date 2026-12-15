import {coverArt} from '../public/cinema.js'
import {scenes,optics} from '../public/scenes.js'
import {createHash} from 'node:crypto'
import {cp,rm,access,readdir,readFile,writeFile} from 'node:fs/promises'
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
for(const key of [...Object.values(scenes).flat(),...optics])required.add('assets/hd/'+key+'.webp')
for(const asset of required)await access('public/'+asset)
if((await readdir('public')).some(f=>/^(check\.html|slow\.|qa-|test-run\.html)/.test(f)))throw new Error('Move QA fixtures outside the public build.')
await rm('dist',{force:true,recursive:true})
await cp('public','dist',{recursive:true})
// Serve the CSS in its existing cascade order with one render-blocking request.
// Use a content key so repeat visits can cache it without pinning old styles.
const index=await readFile('public/index.html','utf8')
const links=[...index.matchAll(/<link rel="stylesheet" href="\.\/([\w.-]+\.css)">/g)]
const css=(await Promise.all(links.map(m=>readFile('public/'+m[1],'utf8')))).join('\n')
const path='game-'+createHash('sha256').update(css).digest('hex').slice(0,14)+'.css'
await writeFile('dist/'+path,css)
let boot=index.replace('<main id="game" tabindex="-1">',`<main id="game" tabindex="-1"><div class="cl-cover" aria-hidden="true">${coverArt()}</div>`)
links.forEach(([link],i)=>{boot=boot.replace(link,i?'':`<link rel="stylesheet" href="./${path}">`)})
await writeFile('dist/index.html',boot)
console.log('Built browser files in dist/. Verified '+required.size+' static dependencies.')

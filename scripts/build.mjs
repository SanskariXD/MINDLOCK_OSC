import {cp,rm,access,readdir} from 'node:fs/promises'
import {execFileSync} from 'node:child_process'
for(const dir of ['public','server','api']){
 for(const f of await readdir(dir)) if(f.endsWith('.js'))execFileSync(process.execPath,['--check',dir+'/'+f])
}
for (const f of ['index.html','main.js','style.css','art/cover.webp','art/tape.webp','art/archive.webp','art/lab.webp','art/julian.webp','art/maya.webp','art/vance.webp']) await access('public/'+f)
await rm('dist',{force:true,recursive:true})
await cp('public','dist',{recursive:true})
console.log('Built browser files in dist/')

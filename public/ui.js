export const $=q=>document.querySelector(q)
export const html=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
export const pad=n=>String(n).padStart(2,'0')
const icons={
 sound:'M3 9h4l5-4v14l-5-4H3z M16 8q4 4 0 8 M19 5q7 7 0 14',
 mute:'M3 9h4l5-4v14l-5-4H3z M16 9l6 6m0-6-6 6',
 full:'M3 9V4h6m6 0h6v5m0 6v5h-6m-6 0H3v-5',
 exit:'M9 3v6H3m12-6v6h6M3 15h6v6m6 0v-6h6',
 menu:'M3 6h18M3 12h18M3 18h18',
 book:'M12 6Q8 3 2 5v14q6-2 10 1 4-3 10-1V5q-6-2-10 1v14',
 file:'M2 19V5q0-1 1-1h6l3 3h9q1 0 1 1v11q0 1-1 1H3q-1 0-1-1z M3 10h18',
 trophy:'M7 3h10v5c0 9-10 9-10 0z M7 5H3q0 6 5 6 M17 5h4q0 6-5 6 M12 15v5 M8 21h8',
 next:'M4 12h16m-6-6 6 6-6 6',
 back:'M20 12H4m6-6-6 6 6 6',
 play:'M6 4v16l14-8z',
 pause:'M7 5v14m10-14v14',
 close:'M5 5l14 14M19 5 5 19',
 list:'M9 6h12M9 12h12M9 18h12M3 6h1m-1 6h1m-1 6h1',
 check:'M4 12l5 5L20 6',
 note:'M6 3h14v18H6z M3 7h5M3 12h5M3 17h5M11 7h6M11 11h4',
 hint:'M8 16c0-3-3-3-3-7a7 7 0 0 1 14 0c0 4-3 4-3 7zM9 19h6m-5 3h4',
 lens:'M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0M15 15l6 6',
 camera:'M3 7h4l2-3h6l2 3h4v13H3z M16 13a4 4 0 1 1-8 0 4 4 0 0 1 8 0',
 reset:'M4 10a8.5 8.5 0 1 1 1 7 M4 4v6h6',
 pin:'M6 3h12l-2 3v4l3 4H5l3-4V6zM12 14v8',
 swap:'M4 8h16l-4-4m4 12H4l4 4',
 save:'M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5',
 clock:'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0 M12 6v6l4 2',
 gear:'M12 3v3M12 18v3M3 12h3m12 0h3M5 5l3 3M16 16l3 3M5 19l3-3m8-8 3-3M17 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0',
 info:'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0 M12 11v5M12 7v.5',
 lock:'M5 10h14v11H5z M8 10V7a4 4 0 0 1 8 0v3M12 14v3',
 focus:'M3 12Q12-3 21 12 12 27 3 12M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0'
}
export function ic(name){return `<svg class="ic" width="22" height="22" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${icons[name]||icons.next}"/></svg>`}
export function btn(action,label,style='plain',icon='',extra=''){
 return `<button class="${style}" data-do="${action}" ${extra}>${icon?ic(icon):''}${label}</button>`
}
export const tool=(action,label,icon)=>btn(action,'','tool',icon,`aria-label="${label}" title="${label}"`)
export const start=(action,label,icon='')=>btn(action,label,'primary',icon)
export const brand=`<div class="brand"><img alt="" width="42" height="42" src="./mark.svg"><div>St. Jude’s<small>Research Institute</small></div></div>`
export const art=name=>'./art/'+name+'.webp'
export const frame=(i,alt='')=>`<div role="img" aria-label="${alt||'Camera 4, frame '+(i+1)}" class="film f${i}"></div>`
export function face(person,mood=0){return `<div class="portrait p${mood}" role="img" aria-label="${person==='vance'?'Eleanor Vance':person==='maya'?'Maya Lin':'Julian Mercer'}, ${['listening','guarded','speaking openly'][mood]}" style="background-image:url(${art(person)})"></div>`}
export function saveText(file,str,type='text/plain'){
 let link=document.createElement('a')
 link.href=URL.createObjectURL(new Blob([str],{type}));link.download=file;link.click()
 setTimeout(()=>URL.revokeObjectURL(link.href),3000)
}

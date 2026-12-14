import {$,html,saveText} from './ui.js'
import {chapters} from './case.js'
let key='',rows=[],pending
const format=d=>new Date(d).toLocaleString('en-IN',{timeZone:'Asia/Kolkata',hour12:false})
const labels=['Rank','Team alias','Score',...chapters.map(r=>r[0]),'Submitted (IST)']
const table=()=>rows.map((r,i)=>[i+1,r.alias,r.score,...r.chapters,format(r.posted)])
function lock(){
 pending?.abort();key='';rows=[];$('#code').value='';$('#records').hidden=true;$('#login').hidden=false
 $('#results').textContent='';$('#msg').textContent='';$('#code').focus()
}
async function refresh(){
 pending?.abort();pending=new AbortController()
 $('#msg').textContent='Reading scores…'
 try{
  const res=await fetch('/api/standings',{headers:{authorization:'Bearer '+key},cache:'no-store',signal:pending.signal})
  const data=await res.json()
  if(!res.ok)throw Error(data.message||'Unable to retrieve scores.')
  rows=data.rows
  $('#msg').textContent=rows.length+' submissions · All chapter scores in points · Times in IST'
  $('#login').hidden=true;$('#records').hidden=false
  $('#results').innerHTML='<table><thead><tr>'+labels.map(t=>'<th>'+html(t)+'</th>').join('')+'</tr></thead><tbody>'+table().map(r=>'<tr>'+r.map(t=>'<td>'+html(t)+'</td>').join('')+'</tr>').join('')+'</tbody></table>'
 }catch(e){
  if(e.name==='AbortError')return
  lock();$('#msg').textContent=e.message
 }
}
$('#login').onsubmit=e=>{e.preventDefault();key=$('#code').value.trim();$('#code').value='';refresh()}
$('#refresh').onclick=refresh
$('#lock').onclick=lock
window.addEventListener('pagehide',lock)
$('#csv').onclick=()=>saveText('MINDLOCK-workshop.csv','\ufeff'+[labels,...table()].map(r=>r.map(t=>'"'+String(t).replaceAll('"','""')+'"').join(',')).join('\r\n'),'text/csv;charset=utf-8')

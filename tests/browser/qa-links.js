// Same-origin development harness. No game state is read from storage or written directly.
export async function links(d,retry=false) {
  const w = d.defaultView
  const pause = ms => new Promise(resolve => w.setTimeout(resolve, ms))
  const readScore = () => Number(d.querySelector('.topbar .count strong')?.textContent)
  const fail = msg => {
    const stage = d.querySelector('#stage h1, #stage h2')?.textContent.trim() || 'unavailable'
    const note = d.querySelector('#stage .mbd-message')?.textContent.trim() || ''
    throw new Error('Act VI: ' + msg + ' [' + stage + '] ' + note)
  }
  async function wait(sel, index=0) {
    const end = Date.now() + 6000
    do {
      const el = d.querySelectorAll(sel)[index]
      if (el && !el.disabled && !el.closest('[hidden],[inert]')) return el
      await pause(35)
    } while (Date.now() < end)
    fail('missing or disabled ' + sel + ' at index ' + index)
  }
  const click = async (sel,index) => (await wait(sel,index)).click()
  await wait('.pin-table')
  const initial=readScore()
  const concepts=[]
  async function file() {
    await click('.mbd-confirm')
    const next=await wait('.action[data-act="after"]')
    const concept=(await wait('.dbCopy h1')).textContent.trim()
    concepts.push(concept)
    const expected=initial+40*concepts.length-(retry?20*[1,4,5,6].filter(x=>x<=concepts.length).length:0)
    if (readScore()!==expected) fail(concept+' expected '+expected+' points, got '+readScore())
    next.click()
  }
  await click('.mbd-lamp')
  await wait('.mbd-night')
  await click('.mbd-lamp')
  async function miss(sel){
    const prev=readScore()
    await click(sel)
    await click('.mbd-confirm')
    if(!(await wait('.mbd-alert')).textContent.includes('20 points')||readScore()!==prev)fail('Missing correction or early points')
  }
  if(retry)await miss('[data-card="1"]')
  for(const i of [2,1,2]){
    await click('[data-card="'+i+'"]')
    if(d.querySelectorAll('.mbd-threads path[d]').length!==1)fail('missing thread')
    await file()
  }
  if(retry)await miss('[data-clip="0"]')
  await click('[data-clip="1"]')
  await file()
  if(retry)await miss('[data-fact="0"]')
  await click('[data-fact="1"]')
  await file()
  for(let i=0;i<3;i++){
    await click('.mbd-ticket')
    await wait('.mbd-ticket[aria-expanded=true]')
    if (i===0 && retry){
      await click('.mbd-confirm')
      await wait('.mbd-alert')
    }
    if (i<2) await click('[data-turn="1"]')
  }
  await file()
  await click('.mbd-door')
  await click('.mbd-racks')
  await click('.mbd-extract')
  await click('.mbd-drive')
  const serial=await wait('#mbd-numbers')
  serial.value='71'
  serial.dispatchEvent(new w.Event('input',{bubbles:true}))
  await click('.mbd-confirm')
  if (!d.querySelector('.mbd-alert')) fail('invalid serial accepted')
  serial.value='17'
  serial.dispatchEvent(new w.Event('input',{bubbles:true}))
  await click('.mbd-confirm')
  await wait('.mbd-sealed')
  await click('.mbd-confirm')
  const act=(await wait('.topbar .label')).textContent.trim()
  if (!act.endsWith('07') || d.querySelector('#stage .mbd')) fail('verdict did not open')
  if (readScore()!==initial+(retry?160:240)) fail('unexpected score on panel arrival')
  return concepts
}

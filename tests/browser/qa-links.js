// Temporary same-origin development harness. No game state is read from storage or written directly.
export async function links(d) {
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
  await wait('.mbd-board')
  const initial=readScore()
  const concepts=[]
  async function file() {
    await click('.mbd-confirm')
    const next=await wait('.action[data-act="after"]')
    const concept=(await wait('.dbCopy h1')).textContent.trim()
    concepts.push(concept)
    const expected=initial+40*concepts.length
    if (readScore()!==expected) fail(concept+' expected '+expected+' points, got '+readScore())
    next.click()
  }
  for (const [n, [a,b]] of [[0,1],[2,3],[4,5]].entries()) {
    await click('[data-clue="'+a+'"]')
    await click('[data-clue="'+b+'"]')
    if (d.querySelectorAll('.mbd-threads path[d]').length!==n+1) fail('thread was not drawn')
    await file()
  }
  for (const [from,to] of [10,7,11,6,9,8].entries()) {
    await click('[data-cell="'+from+'"]')
    await click('[data-cell="'+to+'"]')
  }
  if (d.querySelectorAll('.mbd-register .mbd-strip').length!==6) fail('incomplete ledger')
  await file()
  await click('.mbd-report button',1)
  await click('.mbd-report button',3)
  await file()
  await click('.mbd-photo',0)
  await click('.mbd-photo',1)
  await file()
  await click('.mbd-door button')
  await click('.mbd-shelves button[aria-label="Black case"]')
  await click('.mbd-drive')
  const serial=await wait('#mbd-numbers')
  for (const key of ['1','7']) {
    serial.dispatchEvent(new w.KeyboardEvent('keydown',{key,bubbles:true}))
    serial.value+=key
    serial.dispatchEvent(new w.Event('input',{bubbles:true}))
    serial.dispatchEvent(new w.KeyboardEvent('keyup',{key,bubbles:true}))
  }
  await click('.mbd-confirm')
  await wait('.mbd-sealed')
  await click('.mbd-confirm')
  const act=(await wait('.topbar .label')).textContent.trim()
  if (!act.endsWith('07') || d.querySelector('#stage .mbd')) fail('verdict did not open')
  if (readScore()!==initial+240) fail('unexpected score on panel arrival')
  return concepts
}

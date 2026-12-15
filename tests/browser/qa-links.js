// Same-origin development harness. No game state is read from storage or written directly.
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
  await click('.mbd-lamp')
  await wait('.mbd-night')
  await click('.mbd-lamp')
  const paper=await wait('[data-clue="4"]')
  const left=paper.style.left
  paper.dispatchEvent(new w.KeyboardEvent('keydown',{key:'ArrowLeft',bubbles:true}))
  if (paper.style.left===left) fail('arrow did not move the print')
  await click('.mbd-reset')
  if (paper.style.left!==left) fail('paper did not reset')
  for (const [n, [a,b]] of [[0,1],[2,3],[4,5]].entries()) {
    await click('[data-clue="'+a+'"]')
    await click('[data-clue="'+b+'"]')
    if (d.querySelectorAll('.mbd-threads path[d]').length!==n+1) fail('thread was not drawn')
    await file()
  }
  await click('.mbd-toggle')
  for (const [from,to] of [[0,3],[1,5]]) {
    await click('[data-cell="'+from+'"]')
    await click('[data-cell="'+to+'"]')
  }
  const reel=Array.from(d.querySelectorAll('.mbd-frame time'),n=>n.textContent)
  if (reel.join(',')!=='22:48,23:05,23:14,23:23,23:26,23:42') fail('frames did not swap')
  await file()
  await click('[data-fact="1"]')
  await click('[data-fact="3"]')
  await file()
  for(let i=0;i<3;i++){
    await click('.mbd-ticket')
    await wait('.mbd-ticket[aria-expanded=true]')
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
  if (readScore()!==initial+240) fail('unexpected score on panel arrival')
  return concepts
}

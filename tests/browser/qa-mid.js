// Dev-only black-box check. The parent test page passes the game's same-origin frame document.
export async function mid(d) {
  const w = d.defaultView
  const pause = ms => new Promise(resolve => w.setTimeout(resolve, ms))
  const $ = sel => d.querySelector(sel)
  const fail = reason => {
    const context = $('#stage')?.innerText.replace(/\s+/g,' ').slice(0,300)
    throw new Error('mid: ' + reason + ' [' + context + ']')
  }
  async function wait(sel, timeout = 6000) {
    const until = Date.now() + timeout
    do {
      const item = $(sel)
      if (item && (!item.disabled || item.matches('.ar-read,[aria-current=true]')) && !item.closest('[hidden]') && item.getClientRects().length) return item
      await pause(32)
    } while (Date.now() < until)
    fail('Missing or unavailable ' + sel)
  }
  async function click(sel) {
    const target = await wait(sel)
    target.click()
    await pause(16)
  }
  const notes = []
  async function note(concept) {
    const h1 = await wait('.debrief h1')
    if (!h1.textContent.includes(concept)) fail('Expected lesson on ' + concept)
    const points = $('.dbRow')?.textContent
    if (!/\+40\s*\/\s*40/.test(points)) fail('Expected 40 points for ' + concept)
    notes.push(h1.textContent.trim())
    await click('.action[data-act=after]')
  }

  await click('[data-archive="cue"]')
  const association = await wait('#ar-word')
  association.value = 'Ice'
  association.dispatchEvent(new w.Event('input', {bubbles:true}))
  await click('.ar-first [type=submit]')
  await click('.ar-transport')
  const seek = await wait('#ar-seek', 12000)
  seek.value = '1'
  seek.dispatchEvent(new w.Event('input', {bubbles:true}))
  if (!$('.ar-splice').textContent.includes('Glass')) fail('Reel did not select Glass')
  await click('.ar-splice')
  await note('Word association')

  await click('[data-archive="key"]')
  await click('[data-range="3"]')
  await wait('.ar-loupe')
  // Use the keyboard-accessible lens path, which positions the lens on a true word rect.
  for (let i=0;i<3;i++) {
    await click('.ar-loupe')
    await wait('[data-find="'+i+'"].ar-read')
  }
  const dial = await wait('.ar-dial')
  dial.dispatchEvent(new w.KeyboardEvent('keydown', {key:'ArrowLeft',bubbles:true,cancelable:true}))
  if ($('.ar-dial output').textContent.trim() !== 'Key') fail('Dial did not select Key')
  await click('.ar-test')
  await note('Problem solving')

  await click('[data-archive="tag"]')
  await click('.ar-hang')
  await wait('.ar-hang.ar-flipped')
  await click('.ar-plan')
  await click('.ar-sketch [data-part="2"]')
  await note('Mental set')

  await click('[data-open="maya"]')
  for (const [bin,part] of [2,0,1].entries()) {
    await click('.iv-scrap[data-part="'+part+'"]')
    await click('[data-bin="'+bin+'"]')
  }
  await click('.iv-file')
  await note('Source monitoring')
  await click('[data-open="vance"]')
  await click('.iv-request[data-part="0"]')
  await click('.iv-file')
  await note('Reconstructive memory')
  await click('[data-open="julian"]')
  await click('.iv-detail[data-part="1"]')
  await click('.iv-file')
  await note('Episodic and semantic memory')

  for (const [who,opening,concept] of [
    ['maya',1,'Leading questions'],
    ['vance',2,'Intellectualization'],
    ['julian',0,'Rationalization']
  ]) {
    await wait('.iv-seat[data-seat="'+who+'"][aria-current=true]')
    await click('[data-say="'+opening+'"]')
    await wait('.iv-choices [data-say="1"]')
    await click('[data-say="0"]')
    await click('[data-say="0"]')
    await click('[data-present="'+who+'"]')
    await wait('.iv-record')
    await click('.iv-submit')
    await note(concept)
  }
  await wait('.mbd-board')
  return notes
}

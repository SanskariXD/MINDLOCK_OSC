// Local integration test. The game supplies every state change.
export async function first(d) {
  const w = d.defaultView
  const sleep = ms => new Promise(resolve => w.setTimeout(resolve, ms))
  const fail = message => {
    const view = d.querySelector('#stage h1, #stage h2, .actTitle, .titleNav')
    throw new Error('First two acts: ' + message + ' [screen: ' + (view?.textContent.trim() || 'unavailable') + ']')
  }
  async function wait(selector, timeout = 6500) {
    const until = Date.now() + timeout
    do {
      const el = d.querySelector(selector)
      if (el && !el.disabled && !el.closest('[hidden], [inert]')) return el
      await sleep(40)
    } while (Date.now() < until)
    fail('missing or disabled ' + selector)
  }
  async function click(selector) {
    const el = await wait(selector)
    el.click()
  }
  async function change(selector, value) {
    const el = await wait(selector)
    el.value = String(value)
    el.dispatchEvent(new w.Event('input', {bubbles:true}))
  }
  async function focus(selector,x,y) {
    const pane = await wait(selector)
    const field = await wait('.wt-focus')
    const rect = pane.getBoundingClientRect()
    if (rect.width <= 0 || rect.height <= 0) fail('the iframe needs a visible viewport')
    // Aim by mouse, then activate the lens with the keyboard-equivalent click.
    field.dispatchEvent(new w.PointerEvent('pointermove', {
      bubbles:true, pointerType:'mouse', pointerId:2,
      clientX:rect.left + rect.width*x, clientY:rect.top + rect.height*y
    }))
    field.click()
  }
  const concepts = []
  async function lesson() {
    const next = await wait('.action[data-act="after"]')
    const name = (await wait('.dbCopy h1')).textContent.trim()
    const expected = (concepts.length + 1) * 40
    const points = Number((await wait('.topbar .count strong')).textContent)
    if (points !== expected) fail(name + ' expected ' + expected + ' points, got ' + points)
    concepts.push(name)
    next.click()
  }

  await click('[data-act="start"]')
  await change('#pair [name=first]','Test Investigator A')
  await change('#pair [name=second]','Test Investigator B')
  await change('#pair [name=team]','Case '+Date.now())
  await click('#pair [type=submit]')
  for (const part of ['proof','keycard']) await click('[data-board="' + part + '"]')
  await click('[data-decoy="0"]')
  if (d.querySelector('#reelStart') || !d.querySelector('#alert').textContent.includes('204')) fail('wrong-door recording entered the projector')
  await click('[data-decoy="1"]')
  if (d.querySelector('#reelStart') || !d.querySelector('#alert').textContent.includes('23:14')) fail('wrong-time recording entered the projector')
  await click('[data-board="film"]')
  await click('#reelStart')
  for (const target of [2,3,4]) {
    await click('.wt-survey .wt-wheel')
    const counter = (await wait('.wt-number')).textContent
    if (Number(counter.slice(0,2)) !== target) fail('handwheel moved to ' + counter)
  }
  await click('.wt-survey .wt-latch')
  for (const frame of [0,1,2]) await click('.wt-tally [data-index="' + frame + '"]')
  await click('.wt-tally .wt-latch')
  await lesson()

  await click('.wt-recall [data-pick="0"]')
  await click('.wt-recall .wt-latch')
  await click('.wt-pair .wt-wheel')
  await focus('.wt-pane-1',.57,.886)
  await wait('.wt-pair .wt-locked')
  await click('.wt-pair .wt-latch')
  await lesson()

  await click('.wt-trust [data-pick="1"]')
  await click('.wt-trust .wt-latch')
  await click('.wt-proofs [data-index="0"]')
  await click('.wt-sheet .wt-latch')
  await focus('.wt-pane-0',.769,.539)
  if (d.querySelector('.wt-locked')) fail('bench detail accepted in empty shot')
  await click('.wt-scan .wt-pedal')
  await click('.wt-proofs [data-index="3"]')
  await click('.wt-sheet .wt-latch')
  await focus('.wt-pane-3',.769,.539)
  await wait('.wt-scan .wt-locked')
  await click('.wt-scan .wt-latch')
  await click('.wt-print [data-pick="2"]')
  await click('.wt-print .wt-latch')
  await lesson()

  await click('[data-lab="print"]')
  await click('.ml-front')
  await click('.ml-page:not([inert]) [data-row="1"]')
  await click('[data-row="2"]')
  await click('[data-request="0"]')
  await click('.ml-submit')
  await lesson()

  await click('[data-lab="terminal"]')
  for (const minute of [23,30]) {
    await change('.ml-range',minute)
    await click('.ml-store')
  }
  await click('[data-log="1"]')
  await click('.ml-submit')
  await lesson()

  await click('[data-lab="drawer"]')
  await click('.ml-handle')
  await click('.ml-align')
  await click('[data-method="2"]')
  await click('.ml-submit')
  await lesson()

  await click('[data-lab="safe"]')
  for (const clip of ['X','0','2','1']) {
    await click('.ml-clip[data-clip="' + clip + '"]')
    await wait('.ml-clip.ml-tried[data-clip="' + clip + '"]')
  }
  await click('.ml-submit')
  await lesson()
  await wait('.ar-portrait')
  return {page:'archive',score:280,concepts}
}

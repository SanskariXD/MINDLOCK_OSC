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
  async function mark(x,y) {
    const field = await wait('.wt-field')
    const rect = field.getBoundingClientRect()
    if (rect.width <= 0 || rect.height <= 0) fail('the iframe needs a visible viewport')
    field.dispatchEvent(new w.MouseEvent('click', {
      bubbles:true, cancelable:true, view:w, detail:1,
      clientX:rect.left + rect.width*x, clientY:rect.top + rect.height*y
    }))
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

  await click('.titleNav [data-act="start"]')
  await click('#reelStart')
  await click('.wt-mode-play .wt-key')
  await sleep(10050)
  await wait('.wt-mode-count', 20000)
  await click('.wt-stop[data-value="1"]')
  await click('.wt-key')
  await lesson()
  await click('.wt-piece[data-value="0"]')
  await mark(.20,.70)
  await click('.wt-key')
  await change('.wt-wipe', 0)
  await wait('.wt-screen.wt-found')
  await click('.wt-key')
  await lesson()
  await click('.wt-mode-trust .wt-stop[data-value="1"]')
  await click('.wt-key')
  await change('.wt-seek',4)
  await wait('.wt-shot.wt-f3')
  await mark(.754,.554)
  await click('.wt-stencils [data-value="2"]')
  await click('.wt-key')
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
  await wait('.ar-room [data-archive="cue"]')
  return {page:'archive',score:280,concepts}
}

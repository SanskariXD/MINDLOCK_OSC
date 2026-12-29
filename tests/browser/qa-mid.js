// Dev-only black-box check. The parent test page passes the game's same-origin frame document.
export async function mid(d,retry=false) {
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
      if (item && (!item.disabled || item.matches('.ar-read,[aria-current=true]')) &&
          !item.closest('[hidden],[inert]') && item.getClientRects().length &&
          w.getComputedStyle(item).visibility !== 'hidden') return item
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
  let lost=0
  async function note(concept) {
    const h1 = await wait('.debrief .dbCopy h1')
    if (!h1.textContent.includes(concept)) fail('Expected lesson on ' + concept)
    const points = $('.dbRow')?.textContent
    const half=retry&&['Source monitoring','Leading questions'].includes(concept)
    if(half)lost+=20
    if(!points.includes(half?'Corrected · +20 / 40':'+40 / 40'))fail('Unexpected points for '+concept+' '+points)
    notes.push(h1.textContent.trim())
    const expected = 280 + notes.length * 40 - lost
    if (Number($('.topbar .count strong')?.textContent) !== expected) fail('Expected ' + expected + ' after ' + concept)
    await click('.action[data-act=after]')
  }

  // The test origin starts with guides enabled. This pointer must track the
  // actual print, then release it as soon as the player turns it over.
  const print = await wait('.ar-portrait[aria-describedby~="coachLine"]')
  await wait('#coach .pointArrow')
  if (!$('#ar-source[href$="hd/portrait.webp"]')) fail('The light table is missing its source image')
  await click('.ar-portrait')
  if (print.getAttribute('aria-describedby')?.includes('coachLine')) fail('Stale tutorial on turned print')
  const association = await wait('#ar-word')
  association.value = 'Ice'
  association.dispatchEvent(new w.Event('input', {bubbles:true}))
  await click('.ar-first [type=submit]')
  await click('.ar-transport')
  const developed = await wait('button[data-tape="1"]',12000)
  if (!developed.textContent.includes('Glass')) fail('Missing recorded reply')
  if (!$('.ar-splice')?.disabled) fail('An empty archive request could be filed')
  await click('button[data-tape="1"]')
  if (!$('.ar-splice')?.textContent.includes('Glass')) fail('The chosen print was not attached')
  await click('.ar-splice')
  await note('Word association')

  await click('[data-range="3"]')
  // Use the keyboard-accessible lens path, which positions the lens on a true word rect.
  for (let i=0;i<3;i++) {
    await click('.ar-loupe')
    await wait('[data-find="'+i+'"].ar-read')
  }
  const dial = await wait('.ar-dial')
  dial.focus()
  dial.dispatchEvent(new w.KeyboardEvent('keydown', {key:'ArrowLeft',bubbles:true,cancelable:true}))
  if ($('.ar-dial output')?.textContent.trim() !== 'Key') fail('Dial did not select Key')
  await click('.ar-test')
  await note('Problem solving')

  await click('.ar-hang')
  await click('.ar-plan')
  await click('.ar-ssd')
  await click('.ar-sketch [data-part="2"]')
  await note('Mental set')

  if (d.querySelectorAll('.iv-pass').length !== 8) fail('Incomplete contact sheet')
  await click('[data-index="gate"]')
  await wait('.iv-memo h2')
  if (!$('.iv-plate')?.inert) fail('Register still interactive behind the evidence')
  await click('.iv-memo .iv-back')
  await click('[data-open="maya"]')
  if (!$('.iv-file')?.disabled) fail('Statement can be filed before source sorting')
  await click('.iv-scrap[data-part="'+(retry?0:2)+'"]')
  await click('.iv-file')
  if(retry){
    if(!(await wait('.correction')).textContent.includes('porter'))fail('Missing source feedback')
    await click('[data-try="2"]')
  }
  await note('Source monitoring')
  await click('[data-index="maya"]')
  await click('.iv-memo .iv-back')
  await click('[data-open="vance"]')
  await click('.iv-request[data-part="0"]')
  await click('.iv-file')
  await note('Reconstructive memory')
  await click('[data-open="julian"]')
  await click('.iv-compare')
  await wait('.iv-camera.iv-first')
  await click('.iv-compare[aria-pressed=true]')
  await click('.iv-detail[data-part="1"]')
  await click('.iv-file')
  await note('Episodic and semantic memory')

  async function seated(who, name) {
    await wait('.iv-seat[data-seat="'+who+'"][aria-current=true]')
    const actor = await wait('.iv-actor')
    if (!actor.getAttribute('aria-label')?.includes(name)) fail('Expected '+name+' at the table')
    const path = 'hd/'+who+'.webp'
    const source = actor.querySelector('image[href$="'+path+'"]')
    if(!source || actor.querySelectorAll('image').length!==1 || actor.querySelector('use')) fail('Witness must use a single unbroken portrait for '+name)
    const texture = new w.Image()
    texture.src = source.getAttribute('href')
    await texture.decode()
  }
  for (const [who,name,opening,concept] of [
    ['maya','Maya',1,'Leading questions'],
    ['vance','Vance',2,'Intellectualization'],
    ['julian','Julian',0,'Rationalization']
  ]) {
    await seated(who,name)
    if (who === 'maya') {
      await click('.iv-folder-prop')
      await wait('.iv-folder-prop[aria-expanded=true]')
      await click('.iv-transcript .iv-tuck')
      await click('.iv-replay')
      await click('.iv-recorder')
      await click('.iv-recorder[aria-pressed=true]')
      await wait('.iv-recorder[aria-pressed=false]')
    }
    if(retry && who==='maya'){
      await click('[data-say="0"]')
      if(!(await wait('.iv-coaching')).textContent.includes('20 points'))fail('No explanation for leading question')
      await click('[data-say="2"]')
      if($('.iv-choices [data-say="0"]'))fail('Repeated prompt')
    }
    await click('[data-say="'+opening+'"]')
    await wait('.iv-room[data-mood="2"] .iv-exhibits')
    // Leaving the chair must not grant another opening question.
    if (who === 'maya') {
      await click('[data-seat="julian"]')
      await seated('julian','Julian')
      await click('[data-seat="maya"]')
      await wait('.iv-room[data-mood="2"] .iv-exhibits')
      if ($('.iv-choices [data-say="2"]')) fail('Interview reset on seat change')
    }
    if (who === 'maya') {
      await click('[data-present="julian"]')
      await wait('.iv-room[data-mood="1"] [data-present="maya"]')
      if ($('.iv-submit')) fail('Mismatched exhibit accepted')
    }
    await click('[data-present="'+who+'"]')
    await wait('.iv-record')
    await click('.iv-submit')
    await note(concept)
  }
  await wait('.pin-table')
  return notes
}

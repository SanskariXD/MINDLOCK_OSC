// MINDLOCK • local Web Audio score, foley and evidence playback.
// scene() is safe before the first gesture. Only enable(true) and a requested
// evidence sample can start the audio device.
let ctx, noise, master, score, foley, effects, room, transport, sample, reel, sleep
let active = false, location = 'title'
const now = () => ctx.currentTime
const hidden = () => globalThis.document?.hidden
const pitch = midi => 440 * 2 ** ((midi - 69) / 12)
const rand = (a, b) => a + Math.random() * (b - a)

function gain(value, dest) {
  const node = ctx.createGain()
  node.gain.value = value
  node.connect(dest)
  return node
}

function init() {
  const Audio = globalThis.AudioContext || globalThis.webkitAudioContext
  if (!Audio) return false
  try {
    ctx = new Audio()
    master = gain(0, ctx.destination)
    foley = gain(1, master)
    score = gain(1, master)
    // A single warm, diffuse room for the instruments. Short early reflections
    // place the piano beyond the desk while clicks and paper stay close and dry.
    room = gain(1, score)
    const wall = ctx.createBiquadFilter()
    wall.type = 'lowpass'
    wall.frequency.value = 1900
    room.connect(wall)
    for (const [time, amount, side] of [[.032,.13,-.62],[.067,.11,.48],[.15,.072,-.34],[.32,.048,.26]]) {
      const delay = ctx.createDelay()
      delay.delayTime.value = time
      wall.connect(delay)
      delay.connect(gain(amount, pan(score, side)))
    }
    noise = ctx.createBuffer(1, ctx.sampleRate * 5, ctx.sampleRate)
    const data = noise.getChannelData(0)
    for (let i = 0; i < data.length; ++i) data[i] = rand(-1, 1)
    return true
  } catch {
    ctx?.close?.().catch(() => {})
    ctx = null
    return false
  }
}

function pan(dest, side) {
  if (!side || !ctx.createStereoPanner) return dest
  const p = ctx.createStereoPanner()
  p.pan.value = side
  p.connect(dest)
  return p
}

function layer(dest) {
  return { out: gain(1, dest), voices: new Set() }
}

// Every source has a finite lifetime, including rain, motor hum and held strings.
// On a scene cut also cancel notes that have been scheduled but haven't started.
function release(bus, fade = .04) {
  if (!bus) return
  const t = now()
  bus.out.gain.cancelScheduledValues(t)
  bus.out.gain.setTargetAtTime(0, t, fade / 5)
  for (const s of bus.voices) s.stop(t + fade)
  bus.voices.clear()
}

function strike(bus, source, tail, t, length, level, attack, hold, side) {
  const vol = gain(0, pan(bus.out, side))
  tail.connect(vol)
  const g = vol.gain
  g.setValueAtTime(0, t)
  g.linearRampToValueAtTime(level, t + attack)
  if (hold) g.setValueAtTime(level, t + hold)
  g.exponentialRampToValueAtTime(.00001, t + length)
  bus.voices.add(source)
  source.onended = () => bus.voices.delete(source)
  if (source.buffer) source.start(t, rand(0, 4))
  else source.start(t)
  source.stop(t + length + .01)
}

function tone(bus, t, hz, length, level, end = hz, type = 'sine', attack = .004, hold = 0, side = 0) {
  const osc = ctx.createOscillator()
  osc.type = type
  osc.frequency.setValueAtTime(hz, t)
  if (end !== hz) osc.frequency.exponentialRampToValueAtTime(end, t + length)
  strike(bus, osc, osc, t, length, level, attack, hold, side)
}

function air(bus, t, hz, length, level, end = hz, attack = .003, hold = 0, side = 0) {
  const src = ctx.createBufferSource()
  src.buffer = noise
  src.loop = true
  const filter = ctx.createBiquadFilter()
  filter.type = 'bandpass'
  filter.Q.value = .72
  filter.frequency.setValueAtTime(hz, t)
  filter.frequency.exponentialRampToValueAtTime(end, t + length)
  src.connect(filter)
  strike(bus, src, filter, t, length, level, attack, hold, side)
}

// A felt hammer, two nearly unison strings and a shorter, slightly sharp partial.
function key(bus, t, midi, level, duration = 3.6, side = 0) {
  const h = pitch(midi)
  tone(bus, t, h, duration, level * .68, h * .999, 'sine', .012, 0, side)
  tone(bus, t + .003, h * 1.003, duration * .87, level * .36, h * 1.002, 'sine', .014, 0, side)
  tone(bus, t, h * 2.006, duration * .43, level * .23, h * 2, 'sine', .006, 0, side)
  air(bus, t, 740, .13, level * .52, 280, .006, 0, side)
}

// Eight bars of D minor. The last scene reharmonises the same shape in D major.
// Each voicing holds bass, inner string, two piano voices and a high extension.
const night = [
  [38,57,65,69,76], [34,53,62,69,72], [43,50,58,65,69], [33,52,57,64,70],
  [38,53,64,69,74], [36,55,64,67,74], [34,53,57,62,65], [33,52,61,67,70]
]
const dawn = [
  [38,57,66,69,76], [35,54,62,69,73], [43,50,59,66,69], [33,52,62,64,71],
  [38,54,64,69,74], [35,54,62,66,69], [43,50,59,62,66], [33,52,61,64,71]
]
// Instruments share the harmony but the space, tempo, phrasing and pulse change.
const cues = {
  title:   { from: 0, bpm: 54, air: 660, hiss: .067, keys: .102, bow: .07,  pulse: 0 },
  watch:   { from: 6, bpm: 60, air: 950, hiss: .040, keys: .034, bow: .045, pulse: .028 },
  lab:     { from: 2, bpm: 52, air: 440, hiss: .053, keys: .064, bow: .05,  pulse: 0 },
  archive: { from: 4, bpm: 55, air: 730, hiss: .056, keys: .05,  bow: .054, pulse: .032 },
  talk:    { from: 3, bpm: 48, air: 285, hiss: .051, keys: .045, bow: .044, pulse: 0 },
  links:   { from: 0, bpm: 68, air: 550, hiss: .040, keys: .065, bow: .054, pulse: .052 },
  verdict: { from: 7, bpm: 72, air: 360, hiss: .045, keys: .052, bow: .06,  pulse: .067 },
  end:     { from: 0, bpm: 53, air: 770, hiss: .062, keys: .084, bow: .069, pulse: 0 }
}
const pages = {
  recall: 'watch', voices: 'talk', order: 'links', counter: 'links',
  recover: 'verdict', drive: 'verdict', red: 'verdict', ethics: 'verdict',
  report: 'end', epilogue: 'end', finale: 'end', credits: 'end'
}

function bar(bus) {
  const { bpm, air: colour, hiss, keys, bow, pulse } = cues[location]
  const beat = 60 / bpm, span = 4 * beat, t = bus.next, i = bus.bar++
  bus.next += span
  const c = (location === 'end' ? dawn : night)[i % 8]
  // Wash the previous bar away under a second, slightly displaced strand.
  air(bus, t, colour, span + 2.2, hiss, colour * .69, .46, span - .36, -.28)
  air(bus, t, colour * 3.4, span + 2, hiss * .29, colour * 4.1, .92, span - .42, .47)
  if (location === 'watch' || location === 'talk') {
    tone(bus, t, 99.9, span + 1.6, .014, 100.4, 'sine', .35, span, .21)
  } else if ((location === 'title' || location === 'lab') && i % 3 === 0) {
    // Rain against the far window. A wash, never a sharp attack which could
    // be confused with an onset in the comparison puzzle.
    air(bus, t + .12, 4600, span + 2, .027, 1160, 1.7, 2, .56)
  } else if (location === 'archive' && i % 4 === 1) {
    // A drop falling into the darkroom tray, with a quiet second splash.
    const at = t + rand(.85, 2.7)
    tone(bus, at, 590, .18, .025, 2040, 'sine', .012, 0, -.56)
    tone(bus, at + .073, 703, .15, .009, 1650, 'sine', .008, 0, -.53)
  }
  const low = pitch(c[0]), mid = pitch(c[1])
  tone(bus, t, low, span + 2.6, bow, low * .998, 'triangle', .68, span)
  tone(bus, t, mid, span + 2.6, bow * .52, mid * 1.003, 'sine', 1.32, span - .12, -.28)
  tone(bus, t, mid * 1.004, span + 2.2, bow * .38, mid * .999, 'sine', 1.62, span, .34)
  if (pulse) {
    for (const offset of (location === 'verdict' ? [0,1.5,2,3.5] : [0,2])) {
      const h = low * (offset === 2 ? 3 : 2)
      tone(bus, t + offset * beat, h, .84, pulse, h * .982, 'triangle', .018)
    }
  }
  // Leave real rests for concentration, particularly in the interview room.
  const dense = ['title', 'end', 'links'].includes(location)
  if (dense || i % 2 === 0) {
    const motif = [[3,2,4], [2], [4,3], [], [2,3,4], [3,2], [4,3,2], [2]][i % 8]
    const pattern = Math.floor(i / 8) % 3
    motif.forEach((voice, j) => {
      if (j > 0 && (!dense || pattern === 2)) return
      const delay = [0, 1.5, 2.5][j] + (pattern === 1 ? .5 : 0)
      const m = c[voice] - (pattern === 1 || !dense ? 12 : 0)
      key(bus, t + .1 + delay * beat, m, keys * [1,.76,.52][j] * rand(.93,1.06), 4.8, (voice - 3) * .22)
    })
  }
}

function conduct() {
  if (!active || hidden()) return
  if (transport.next < now()) transport.next = now() + .02
  if (transport.next <= now() + .25) bar(transport)
}

function enter() {
  release(transport, 1.1)
  transport = { ...layer(room), bar: cues[location].from, next: now() + .025 }
  conduct()
}

export function scene(page) {
  const next = pages[page] || (Object.hasOwn(cues, page) ? page : 'title')
  if (location === next) return
  location = next
  if (active) enter()
}

let clock
function wake() {
  if (!hidden() && active && ctx.state !== 'running') ctx.resume().catch(() => {})
}
export function enable(on) {
  if (on) {
    if (!ctx && !init()) return false
    if (!active) {
      active = true
      clearTimeout(sleep)
      for (const bus of [score, foley]) {
        bus.gain.cancelScheduledValues(now())
        bus.gain.setValueAtTime(1, now())
      }
      master.gain.setTargetAtTime(.53, now(), .016)
      effects = layer(foley)
      enter()
      clock = setInterval(conduct, 150)
    }
    wake()
  } else if (active) {
    active = false
    clearInterval(clock)
    master.gain.setTargetAtTime(0, now(), .009)
    for (const bus of [effects, transport, sample, reel]) release(bus)
    sample = reel = null
    sleep = setTimeout(() => { if (!active) ctx.suspend().catch(() => {}) }, 75)
  }
  return active
}

globalThis.document?.addEventListener('visibilitychange', () => {
  if (!ctx || !active) return
  if (hidden()) ctx.suspend().catch(() => {})
  else wake()
})

// A pitched body and a short noise transient. Small pitch offsets keep repeated
// actions like turning a dial from sounding like a single retriggered sample.
function tap(bus, t, hz, level, span = .13) {
  const h = hz * rand(.94, 1.06)
  tone(bus, t, h, span, level, h * .39, 'triangle', .0016)
  air(bus, t, 3100, span * .55, level * .68, 1400, .001)
}

function spool() {
  release(reel)
  reel = layer(foley)
  const t = now() + .008
  tap(reel, t, 220, .18)
  tap(reel, t + .05, 560, .084)
  air(reel, t + .048, 2700, 4.14, .058, 3440, .16, 3.91)
  air(reel, t + .035, 550, 4.1, .113, 410, .29, 3.84)
  tone(reel, t + .045, 53, .29, .053, 123, 'triangle', .065, .179)
  tone(reel, t + .247, 122, 3.81, .037, 120, 'triangle', .041, 3.57)
  for (let i = 0; i < 8; ++i) {
    const start = t + .28 + i * .47
    air(reel, start, 920, .24, .047, 600, .032, 0, -.22)
    air(reel, start + .19, 1600, .14, .022, 980, .015, 0, .24)
  }
  tone(reel, t + 3.91, 120, .27, .049, 43, 'triangle', .023)
  tap(reel, t + 4.018, 290, .13, .168)
}

const last = new Map()
export function sfx(what) {
  if (what === 'reel-stop') { release(reel); reel = null; return }
  if (!active || hidden()) return
  const t = now() + .008, b = effects
  // Drag events may fire many times during the travel of one mechanical tooth.
  if (t - last.get(what) < (what === 'tick' ? .045 : .085)) return
  last.set(what, t)
  switch (what) {
    case 'paper':
      air(b, t, 1060, .31, .171, 3600, .069, 0, -.27)
      air(b, t + .077, 3150, .25, .11, 480, .08, 0, .24)
      air(b, t + .163, 1720, .162, .117, 480, .013)
      tone(b, t + .18, 170, .23, .101, 63, 'sine')
      break
    case 'lock':
      tap(b, t, 455, .16)
      air(b, t + .035, 570, .216, .242, 1420, .054)
      tone(b, t + .04, 845, .247, .056, 786)
      tap(b, t + .171, 164, .265, .35)
      tone(b, t + .176, 2649, .27, .031, 2641)
      break
    case 'pin':
      air(b, t, 2550, .105, .143, 830, .018)
      tap(b, t + .024, 246, .23, .159)
      tone(b, t + .031, 415, .28, .063, 324)
      break
    case 'found':
      key(b, t, 62, .129, 1.8, -.18)
      key(b, t + .085, 69, .093, 2.1, .11)
      key(b, t + .192, 76, .054, 2.4, .19)
      break
    case 'reel':
      spool()
      break
    case 'tape':
      tap(b, t, 184, .216)
      tap(b, t + .069, 311, .147)
      air(b, t + .045, 632, .54, .188, 1670, .095)
      tone(b, t + .085, 69, .39, .069, 278, 'triangle', .043)
      break
    case 'wrong':
      tap(b, t, 134, .19, .3)
      tone(b, t + .111, 103, .55, .129, 78, 'triangle', .019)
      break
    case 'tick':
      tap(b, t, 753, .074, .061)
      break
    case 'slide':
      air(b, t, 335, .392, .312, 1270, .087)
      air(b, t + .046, 1740, .247, .085, 472, .062)
      tap(b, t + .196, 137, .13, .21)
      break
    case 'shutter':
      tap(b, t, 482, .17, .068)
      tap(b, t + .026, 202, .18, .092)
      air(b, t + .016, 2380, .16, .194, 753)
      tap(b, t + .115, 323, .191, .17)
      air(b, t + .127, 3270, .109, .121, 1100)
      break
    case 'switch':
      tap(b, t, 573, .143, .072)
      tap(b, t + .044, 260, .146, .171)
      break
    case 'stamp':
      air(b, t, 1030, .251, .294, 360, .003)
      tone(b, t, 143, .374, .291, 49, 'triangle')
      tap(b, t + .052, 212, .132, .17)
      break
    case 'start':
      air(b, t, 570, 1.26, .157, 1490, .27)
      key(b, t, 38, .286, 3.4, -.17)
      key(b, t + .17, 57, .144, 2.8)
      key(b, t + .423, 64, .112, 3.2, .22)
      break
    case 'reveal':
      tone(b, t, 147, 2.1, .171, 73, 'triangle', .087)
      air(b, t, 390, .84, .19, 1890, .23)
      key(b, t + .24, 65, .116, 2.9, .23)
      break
    case 'resolve':
      [38,57,62,66,76].forEach((m, i) => key(b, t + .143 * i, m, .19 - i * .029, 4.7, (i - 2) * .16))
      break
    case 'click':
    default:
      tap(b, t, 342, .103, .097)
  }
}

// These attack times must match the lab's scope and visual transcripts.
// The hallway take has the same mechanical sequence as reference B.
export const clips = [
  [[0,240],[.18,240],[.8,920]],
  [[0,870],[.17,870],[.91,125]],
  [[0,180],[.54,680],[.73,680]]
]

function duck(node, t) {
  const g = node.gain
  const previous = g.value
  g.cancelScheduledValues(t)
  g.setValueAtTime(previous, t)
  g.linearRampToValueAtTime(.045, t + .023)
  g.setValueAtTime(.045, t + 1.47)
  g.linearRampToValueAtTime(1, t + 2.06)
}

export function playSample(id) {
  const hall = id === 'X', index = hall ? 1 : Number(id)
  if (!clips[index] || !enable(true)) return false
  release(sample, .022)
  const t = now()
  for (const channel of [score, foley]) duck(channel, t)
  const monitor = pan(master, hall ? -.18 : .16)
  const shelf = ctx.createBiquadFilter()
  shelf.type = 'lowpass'
  shelf.frequency.value = hall ? 2350 : 6800
  shelf.connect(monitor)
  sample = layer(shelf)
  sample.out.gain.value = hall ? .79 : 1
  for (const [offset, hz] of clips[index]) {
    const at = t + .035 + offset, low = hz < 400
    tone(sample, at, hz, low ? .45 : .19, low ? .49 : .25, hz * (low ? .48 : .85), 'triangle', .003)
    air(sample, at, low ? 480 : 2300, low ? .3 : .07, .26)
    if (low) tone(sample, at + .005, hz * 2.03, .27, .084, hz * 1.91)
    else tone(sample, at, hz * 1.8, .11, .063, hz * 1.79)
  }
  return true
}

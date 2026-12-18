// Loud Coach callout renderer. Receives { color, kicker, title, steps[], duration } and plays it once.
const $ = (id) => document.getElementById(id)
const body = document.body
let timers = []

function clearTimers() { timers.forEach(clearTimeout); timers = [] }

function play(c) {
  clearTimers()
  body.classList.remove('on', 'out', 'settled')
  void body.offsetWidth                       // restart the CSS animations

  const dur = Number(c.duration) || 5000
  body.style.setProperty('--c', c.color || '#ffa53a')
  body.style.setProperty('--dur', `${dur}ms`)
  $('kicker').textContent = c.kicker || ''
  // "5v4 — FIGHT": the verdict word takes the card color so it reads at a glance
  const title = $('title'), [lead, word] = String(c.title || '').split(' — ')
  title.textContent = word ? `${lead} — ` : lead
  if (word) { const w = document.createElement('span'); w.className = 'verdict'; w.textContent = word; title.appendChild(w) }

  const steps = $('steps')
  steps.textContent = ''
  const list = Array.isArray(c.steps) ? c.steps.slice(0, 3) : []
  // facts: chips are notes ("Zed dead 20s"), not steps in order, so no numbers or arrows
  list.forEach((s, i) => {
    if (i > 0 && !c.facts) {
      const a = document.createElement('span')
      a.className = 'arrow'
      a.textContent = '›'
      steps.appendChild(a)
    }
    const el = document.createElement('span')
    el.className = 'step'
    if (list.length > 1 && !c.facts) {
      const n = document.createElement('span')
      n.className = 'n'
      n.textContent = String(i + 1)
      el.appendChild(n)
    }
    el.appendChild(document.createTextNode(s))
    steps.appendChild(el)
  })
  steps.style.display = list.length ? '' : 'none'

  body.classList.add('on')
  // Light the steps one after another, in the order you do them
  steps.querySelectorAll('.step').forEach((el, i) => {
    timers.push(setTimeout(() => el.classList.add('lit'), 450 + i * 420))
  })
  timers.push(setTimeout(() => body.classList.add('settled'), 2800))
  timers.push(setTimeout(() => body.classList.add('out'), dur))
}

window.callout?.onCallout(play)

// Preview without Electron: open callout.html?demo=dragon|baron|fight|careful|wait|farm|champ
const demo = new URLSearchParams(location.search).get('demo')
if (demo) {
  const D = {
    dragon: { color: '#ffa53a', kicker: 'Dragon spawns in 60s', title: 'DRAGON IN 60', steps: ['Push wave', 'Back · 1.4kg', 'Group'], duration: 60000 },
    baron:  { color: '#b388ff', kicker: 'Baron spawns in 60s', title: 'BARON IN 60', steps: ['Push wave', 'Back & buy', 'Group'], duration: 60000 },
    fight:  { color: '#00dec9', kicker: "You're back · live scoreboard", title: '5v4 — FIGHT', steps: ['Zed dead 20s'], facts: true, duration: 60000 },
    careful:{ color: '#ffa53a', kicker: "You're back · live scoreboard", title: '5v5 — CAREFUL', steps: ['Yasuo 8/1 alive'], facts: true, duration: 60000 },
    wait:   { color: '#ff5c70', kicker: "You're back · live scoreboard", title: '3v5 — WAIT', steps: ['2 allies dead · 15s', 'Yasuo 8/1 alive'], facts: true, duration: 60000 },
    farm:   { color: '#00dec9', kicker: '3 CS in the last 2 minutes', title: 'CATCH A SIDE WAVE', steps: ['Farm side lane', 'Then group'], duration: 60000 },
    champ:  { color: '#ffa53a', kicker: 'Your recent games on Locke', title: '0W 6L ON LOCKE', steps: ['Try Aurelion Sol', 'Try Ahri'], duration: 60000 },
  }
  document.documentElement.style.background = '#2b3a2f'   // stand-in for the game behind it
  play(D[demo] || D.dragon)
}

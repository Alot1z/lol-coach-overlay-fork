// Run: node --test tests/
const test = require('node:test')
const assert = require('node:assert/strict')
const L = require('../src/services/loudCoach')

const obj = (o) => L.dueObjectiveCall({ nextDragonSpawn: 300, nextDragonIsElder: false, nextBaronSpawn: 1200, gold: 0, fired: new Set(), ...o })

test('objective call fires once, about 60s before Dragon', () => {
  assert.equal(obj({ gameTime: 230 }), null, '70s out: too early')
  const c = obj({ gameTime: 240 })
  assert.equal(c.title, 'DRAGON IN 60')
  assert.deepEqual(c.steps, ['Push wave', 'Back & buy', 'Group'])
  assert.equal(obj({ gameTime: 241, fired: new Set([c.key]) }), null, 'already called')
  assert.equal(obj({ gameTime: 258 }), null, '42s out: too late to matter')
})

test('objective call names Baron and Elder, and shows gold you are holding', () => {
  assert.equal(obj({ gameTime: 1140, nextDragonSpawn: 2000 }).title, 'BARON IN 60')
  assert.equal(obj({ gameTime: 1940, nextDragonSpawn: 2000, nextDragonIsElder: true, nextBaronSpawn: 9999 }).title, 'ELDER IN 60')
  const rich = obj({ gameTime: 240, gold: 1450 })
  assert.equal(rich.steps[1], 'Back · 1.4kg')
  assert.equal(rich.holdingGold, true)
})

test('fight check fires on respawn after 5:00, with a cooldown', () => {
  assert.equal(L.dueFightCheck({ gameTime: 200, wasDead: true, isDead: false }), null, 'laning death')
  assert.equal(L.dueFightCheck({ gameTime: 700, wasDead: false, isDead: false }), null, 'no respawn')
  assert.equal(L.dueFightCheck({ gameTime: 700, wasDead: true, isDead: true }), null, 'still dead')
  assert.ok(L.dueFightCheck({ gameTime: 700, wasDead: true, isDead: false, players: TEAM(), me: TEAM()[0] }))
  assert.equal(L.dueFightCheck({ gameTime: 720, wasDead: true, isDead: false, lastAt: 700 }), null, 'cooldown')
})

const samples = (from, to, csStart, perMin) => {
  const out = []
  for (let t = from; t <= to; t += 5) out.push({ t, cs: Math.floor(csStart + ((t - from) / 60) * perMin) })
  return out
}

test('side wave fires only for laners whose farming stalled for 2 minutes after 15:00', () => {
  const base = { gameTime: 1200, position: 'MIDDLE', aliveSince: 1000, samples: samples(1060, 1200, 150, 2) }
  assert.ok(L.dueSideWave(base))
  assert.equal(L.dueSideWave({ ...base, samples: samples(1060, 1200, 150, 6) }), null, 'farming fine')
  assert.ok(L.dueSideWave({ ...base, samples: samples(1060, 1200, 150, 4.5) }), 'under 5 CS/min still nudges')
  const early = { ...base, gameTime: 700, aliveSince: 500, samples: samples(560, 700, 100, 2) }
  assert.equal(L.dueSideWave(early), null, "11:40 on Summoner's Rift is still laning")
  assert.ok(L.dueSideWave({ ...early, swiftplay: true }), 'Swiftplay laning ends sooner')
  assert.equal(L.dueSideWave({ ...base, position: 'JUNGLE' }), null, 'not a laner')
  assert.equal(L.dueSideWave({ ...base, gameTime: 800, samples: samples(660, 800, 100, 2) }), null, 'still laning phase')
  assert.equal(L.dueSideWave({ ...base, aliveSince: 1150 }), null, 'just respawned')
  assert.equal(L.dueSideWave({ ...base, lastAt: 1150 }), null, 'cooldown')
  assert.equal(L.dueSideWave({ ...base, nextObjectiveIn: 50 }), null, 'objective soon: group instead')
})

test('champion warning needs 3+ decided games at 35% or less, and suggests better picks', () => {
  const stats = [
    { champion: 'Locke', games: 6, wins: 0, losses: 6, wr: 0 },
    { champion: 'Aurelion Sol', games: 9, wins: 7, losses: 2, wr: 78 },
    { champion: 'Ahri', games: 15, wins: 9, losses: 6, wr: 60 },
    { champion: 'Mel', games: 20, wins: 11, losses: 9, wr: 55 },
    { champion: 'Vex', games: 2, wins: 0, losses: 2, wr: 0 },
    { champion: 'Galio', games: 3, wins: 2, losses: 1, wr: 67 },   // higher raw win rate, too few games to outrank Ahri
  ]
  const w = L.champPickWarning(stats, 'Locke')
  assert.equal(w.title, '0W 6L ON LOCKE')
  assert.deepEqual(w.steps, ['Try Aurelion Sol', 'Try Ahri'])
  assert.equal(L.champPickWarning(stats, 'Ahri'), null, 'winning champion')
  assert.equal(L.champPickWarning(stats, 'Vex'), null, 'too few games')
  assert.equal(L.champPickWarning(stats, 'Zed'), null, 'never played')
})

// 5v5 scoreboard: index 0 is you (ORDER). opts: { deadAllies, deadEnemies: [[i, secs]], fed: i }
const mk = (name, team, extra = {}) => ({ championName: name, team, level: 11, isDead: false, respawnTimer: 0, scores: { kills: 2, deaths: 2 }, ...extra })
function TEAM({ deadAllies = [], deadEnemies = [], fed = -1 } = {}) {
  const ally = ['Ahri', 'Vi', 'Ornn', 'Jinx', 'Lulu'].map((n, i) => mk(n, 'ORDER', deadAllies.find(d => d[0] === i) ? { isDead: true, respawnTimer: deadAllies.find(d => d[0] === i)[1] } : {}))
  const enemy = ['Zed', 'Lee Sin', 'Darius', 'Kai\'Sa', 'Thresh'].map((n, i) => mk(n, 'CHAOS', {
    ...(deadEnemies.find(d => d[0] === i) ? { isDead: true, respawnTimer: deadEnemies.find(d => d[0] === i)[1] } : {}),
    ...(i === fed ? { scores: { kills: 8, deaths: 1 } } : {}),
  }))
  return [...ally, ...enemy]
}

test('fight verdict reads numbers and threats from the scoreboard', () => {
  let t = TEAM({ deadEnemies: [[0, 19.2]] })
  let v = L.fightVerdict(t, t[0])
  assert.equal(v.title, '5v4 — FIGHT'); assert.deepEqual(v.steps, ['Zed dead 20s']); assert.equal(v.color, '#00dec9')

  t = TEAM({ deadEnemies: [[0, 20]], fed: 1 })
  v = L.fightVerdict(t, t[0])
  assert.equal(v.verdict, 'careful', 'one up, but their fed Lee Sin is alive')
  assert.deepEqual(v.steps, ['Zed dead 20s', 'Lee Sin 8/1 alive'])

  t = TEAM({ fed: 0 })
  v = L.fightVerdict(t, t[0])
  assert.equal(v.title, '5v5 — CAREFUL'); assert.equal(v.say, '5 versus 5. Careful, Zed is fed.')

  t = TEAM({ deadAllies: [[1, 15], [2, 30]] })
  v = L.fightVerdict(t, t[0])
  assert.equal(v.title, '3v5 — WAIT'); assert.deepEqual(v.steps, ['2 allies dead · 15s']); assert.equal(v.color, '#ff5c70')

  t = TEAM({ deadEnemies: [[2, 10], [3, 25]], fed: 0 })
  assert.equal(L.fightVerdict(t, t[0]).verdict, 'fight', 'two up beats one fed enemy')

  t = TEAM(); t[0].isDead = true   // the tick you respawn on can still say dead: you count as alive
  assert.equal(L.fightVerdict(t, t[0]).allies, 5)
  assert.equal(L.fightVerdict([], null), null)
})

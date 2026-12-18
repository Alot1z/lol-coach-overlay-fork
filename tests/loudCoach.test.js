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
  assert.ok(L.dueFightCheck({ gameTime: 700, wasDead: true, isDead: false }))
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
  ]
  const w = L.champPickWarning(stats, 'Locke')
  assert.equal(w.title, '0W 6L ON LOCKE')
  assert.deepEqual(w.steps, ['Try Aurelion Sol', 'Try Ahri'])
  assert.equal(L.champPickWarning(stats, 'Ahri'), null, 'winning champion')
  assert.equal(L.champPickWarning(stats, 'Vex'), null, 'too few games')
  assert.equal(L.champPickWarning(stats, 'Zed'), null, 'never played')
})

// Run: node --test tests/
const test = require('node:test')
const assert = require('node:assert/strict')
const V = require('../src/services/voiceLines')
const L = require('../src/services/loudCoach')

const SAMPLE = { champ: 'Zed', obj: 'baron', n: 3, s: 10, w: 0, l: 6, alts: ['Ahri', 'Syndra'], a: 5, e: 4, v: 'wait' }

test('every spoken line has a translation in every coach language', () => {
  assert.equal(V.LANGS.length, 13)
  for (const [id, byLang] of Object.entries(V.LINES)) {
    for (const lang of V.LANGS) {
      assert.equal(typeof byLang[lang], 'function', `${id} missing ${lang}`)
      const t = V.line(lang, id, SAMPLE)
      assert.ok(t && t.length > 1, `${id}/${lang} is empty`)
      assert.ok(!/undefined|NaN|\[object/.test(t), `${id}/${lang}: ${t}`)
    }
  }
})

test('English and unknown lines return null so callers keep their own text or stay silent', () => {
  assert.equal(V.line('en', 'you_died'), null)
  assert.equal(V.line('ko', 'no_such_line'), null)
  assert.equal(V.line('xx', 'you_died'), null)
})

test('objective names are translated and labels map to keys', () => {
  assert.equal(V.line('ko', 'obj_up', { obj: 'baron' }), '내셔 남작 등장.')
  assert.equal(V.objKey('Elder Dragon'), 'elder')
  assert.equal(V.objKey('Void Grubs'), 'grubs')
  assert.equal(V.objKey('Rift Herald'), 'herald')
  assert.equal(V.objKey('Dragon'), 'dragon')
})

test('Loud Coach callouts carry a translatable line', () => {
  const obj = L.dueObjectiveCall({ gameTime: 1140, nextDragonSpawn: 2000, nextBaronSpawn: 1200, fired: new Set() })
  assert.equal(V.line('ko', obj.sayId, obj.sayParams), '내셔 남작 60초 전. 라인 밀고, 귀환하고, 합류.')
  const champ = L.champPickWarning([
    { champion: 'Locke', games: 6, wins: 0, losses: 6, wr: 0 },
    { champion: 'Ahri', games: 10, wins: 7, losses: 3, wr: 70 },
  ], 'Locke')
  assert.equal(V.line('ko', champ.sayId, champ.sayParams), '최근 Locke 0승 6패. Ahri 추천.')
  const team = [{ championName: 'Ahri', team: 'ORDER' }, { championName: 'Zed', team: 'CHAOS', isDead: true, respawnTimer: 9 }]
  const fight = L.dueFightCheck({ gameTime: 700, wasDead: true, isDead: false, players: team, me: team[0] })
  assert.equal(V.line('ko', fight.sayId, fight.sayParams), '1 대 0. 싸워도 됨.')
})

test('English voice says Vi, not six, and apostrophe names read cleanly', () => {
  assert.equal(V.sayAs("Vi is missing. Kai'Sa and Jarvan IV are bot."), 'Vee is missing. Kye Sah and Jarvan the Fourth are bot.')
  assert.equal(V.sayAs("Vi's ult"), "Vee's ult")
  assert.equal(V.sayAs('Vision is low, visit the river.'), 'Vision is low, visit the river.')
})

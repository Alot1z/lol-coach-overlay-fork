// Run: node --test tests/
const test = require('node:test')
const assert = require('node:assert/strict')
const H = require('../src/services/habitAnalytics')

function mkGame(overrides = {}) {
  return {
    champion: 'Syndra',
    position: 'MIDDLE',
    result: 'Win',
    kills: 7,
    deaths: 6,
    assists: 8,
    cs: 180,
    gameTime: 1800,
    earlyCspm: '6.8',
    lateCspm: '4.9',
    date: '2026-12-10T20:00:00.000Z',
    deathLog: [
      { time: 180, killer: 'Lee Sin', pocketGold: 1300, nearObj: true, tag: 'Bad Fight' },
      { time: 900, killer: 'Zed', pocketGold: 1450, nearObj: true, tag: 'Bad Fight' },
    ],
    ...overrides,
  }
}

const SAMPLE_LOG = [
  mkGame({ champion: 'Syndra', result: 'Win', date: '2026-12-11T19:00:00.000Z' }),
  mkGame({ champion: 'Syndra', result: 'Win', date: '2026-12-11T18:00:00.000Z' }),
  mkGame({ champion: 'Syndra', result: 'Lose', date: '2026-12-11T17:00:00.000Z' }),
  mkGame({ champion: 'Corki', result: 'Lose', kills: 3, deaths: 9, assists: 2, date: '2026-12-11T16:00:00.000Z' }),
  mkGame({ champion: 'Ahri', result: 'Win', kills: 8, deaths: 4, assists: 10, date: '2026-12-11T15:00:00.000Z' }),
]

test('buildChampionFitRequest returns null with fewer than 3 matches', () => {
  assert.equal(H.buildChampionFitRequest(SAMPLE_LOG.slice(0, 2), [], 20), null)
})

test('buildChampionFitRequest summarizes roles, pool, leaks, and excludes main rotation', () => {
  const req = H.buildChampionFitRequest(SAMPLE_LOG, [], 20, ['Orianna', 'Lux'])
  assert.ok(req)
  assert.equal(req.meta.sampleSize, 5)
  assert.equal(req.meta.primaryRole, 'Mid')
  assert.deepEqual(req.meta.excludedChamps, ['Syndra'])
  assert.match(req.userText, /Roles played: Mid 5/)
  assert.match(req.userText, /Syndra \(Mid\): 3g \(2W-1L, 67% WR\)/)
  assert.match(req.userText, /Already in rotation or skipped \(do NOT recommend these\): Syndra/)
  assert.match(req.userText, /Death causes/)
  assert.match(req.userText, /Historical mastery.*Orianna/)
})

test('trendsFingerprint changes when matches or range change', () => {
  const fp1 = H.trendsFingerprint(SAMPLE_LOG, [], 20)
  const fp2 = H.trendsFingerprint(SAMPLE_LOG, [], 20)
  const fpRange = H.trendsFingerprint(SAMPLE_LOG, [], 50)
  const fpNew = H.trendsFingerprint([mkGame({ date: '2026-12-11T21:00:00.000Z' }), ...SAMPLE_LOG], [], 20)
  assert.equal(fp1, fp2)
  assert.notEqual(fp1, fpRange)
  assert.notEqual(fp1, fpNew)
})

test('parseChampionFitReply parses fenced JSON, normalizes names, and drops excluded/fake champs', () => {
  const raw = 'Sure, here is the JSON:\n```json\n' + JSON.stringify({
    strength: '**Strong** lane burst on control mages like Syndra.',
    weakness: 'High deaths in forced fights before objectives.',
    picks: [
      { champion: 'Syndra', role: 'Mid', tag: 'Duplicate', reason: 'Should be filtered because excluded.' },
      { champion: 'Lissandra', role: 'MIDDLE', tag: 'Safer fights', reason: 'Self-R buys time when fights go wrong near objectives.' },
      { champion: 'kaisa', role: 'Bot', tag: 'Fits style', reason: 'Keeps burst feel with reposition safety.' },
      { champion: 'NotARealChamp', role: 'Mid', tag: 'Fake', reason: 'Should be dropped by catalog.' },
      { champion: 'Orianna', role: 'Mid', tag: 'Easy farm', reason: 'Safe side-wave clear helps fix 15m+ CS drop.' },
      { champion: 'Lux', role: 'Mid', tag: 'Extra', reason: 'Should be capped at 3.' },
    ],
  }, null, 2).replace(/\n}$/, ',\n}') + '\n```'

  const valid = { syndra: 'Syndra', lissandra: 'Lissandra', kaisa: "Kai'Sa", orianna: 'Orianna', lux: 'Lux' }
  const out = H.parseChampionFitReply(raw, valid, ['Syndra'])
  assert.ok(out)
  assert.equal(out.strength, 'Strong lane burst on control mages like Syndra.')
  assert.equal(out.weakness, 'High deaths in forced fights before objectives.')
  assert.deepEqual(out.picks.map(p => p.champion), ['Lissandra', "Kai'Sa", 'Orianna'])
  assert.equal(out.picks[0].role, 'Mid')
})

test('parseChampionFitReply returns null on garbage', () => {
  assert.equal(H.parseChampionFitReply('no json here'), null)
  assert.equal(H.parseChampionFitReply('{"strength":"ok","picks":[]}'), null)
})

test('mergeMatchLogs does not let nearby timestamp entries steal a different matchId or champion', () => {
  const bl = [
    { matchId: 'id-real', champion: 'Locke', result: 'Lose', date: '2026-12-11T01:23:05.000Z', enemyTeam: ['Teemo(TOP)'] },
  ]
  const sh = [
    { matchId: 'id-other', champion: 'Ahri', result: null, date: '2026-12-11T01:24:43.000Z' },
    { matchId: 'id-real', champion: 'Locke', result: 'Lose', date: '2026-12-11T01:23:05.000Z' },
  ]
  const merged = H.mergeMatchLogs(bl, sh)
  assert.equal(merged.length, 2)
  const lockes = merged.filter(g => g.champion === 'Locke')
  assert.equal(lockes.length, 1)
  assert.deepEqual(lockes[0].enemyTeam, ['Teemo(TOP)'])
})

test('computeHabitTrends includes deathPhases and hardMatchups', () => {
  const games = [
    mkGame({ result: 'Lose', enemyTeam: ['Yasuo(MIDDLE)', 'Jhin(BOTTOM)'], deathLog: [{ time: 200, killer: 'Yasuo', tag: 'Gank' }, { time: 1300, killer: 'Yasuo', tag: 'Bad Fight' }] }),
    mkGame({ result: 'Lose', enemyTeam: ['Yasuo(MIDDLE)', 'Jhin(BOTTOM)'], deathLog: [{ time: 800, killer: 'Yasuo', tag: 'Caught' }] }),
    mkGame({ result: 'Win',  enemyTeam: ['Lux(MIDDLE)'], deathLog: [{ time: 1500, killer: 'Lux', tag: 'Bad Fight' }] }),
  ]
  const t = H.computeHabitTrends(games, [], 20)
  assert.deepEqual(t.deathPhases, { early: 1, mid: 1, late: 2, total: 4 })
  assert.equal(t.hardMatchups[0].champion, 'Yasuo')
  assert.equal(t.hardMatchups[0].losses, 2)
  assert.equal(t.hardMatchups[0].deathsTo, 3)
})

test('buildChampionFitRequest supports single-pick swap with extraExclude', () => {
  const req = H.buildChampionFitRequest(SAMPLE_LOG, [], 20, [], { count: 1, extraExclude: ['Lux', 'Orianna'] })
  assert.ok(req)
  assert.equal(req.maxTokens, 180)
  assert.deepEqual(req.meta.excludedChamps, ['Syndra', 'Lux', 'Orianna'])
  assert.match(req.userText, /Recommend 1 fresh/)
  assert.match(req.userText, /Syndra, Lux, Orianna/)

  const parsed = H.parseChampionFitReply(
    '{"picks":[{"champion":"Lux","role":"Mid","tag":"Skip","reason":"excluded"},{"champion":"Vex","role":"Mid","tag":"Anti-dive","reason":"Punishes dashes."}]}',
    { lux: 'Lux', vex: 'Vex', syndra: 'Syndra' },
    req.meta.excludedChamps,
    1
  )
  assert.ok(parsed)
  assert.deepEqual(parsed.picks.map(p => p.champion), ['Vex'])
})

test('computeHabitTrends marks each game with the top leaks it repeated or kept clean', () => {
  const at = (h) => new Date(Date.UTC(2026, 11, 10, h)).toISOString()
  const games = [
    mkGame({ date: at(20), deathLog: [{ time: 100, killer: 'Lee Sin' }, { time: 900, killer: 'Ahri' }] }),
    mkGame({ date: at(19), deathLog: [{ time: 150, killer: 'Lee Sin' }] }),
    mkGame({ date: at(18), deathLog: [{ time: 700, killer: 'Ahri' }] }),
  ]
  const t = H.computeHabitTrends(games, [], 20)
  const early = t.topLeaks.find(l => l.key === 'early_deaths')
  assert.ok(early, 'early deaths should be a top leak')
  const mark = (date) => (t.gameLeaks[date] || []).find(m => m.key === 'early_deaths')
  assert.equal(mark(at(20)).again, true)
  assert.equal(mark(at(18)).again, false)
  assert.equal(mark(at(20)).title, early.title)
  assert.doesNotThrow(() => structuredClone(t))   // must survive IPC: no functions in the payload
})

test('drill follows the leak ranking: top drillable leak that happened again', () => {
  const t = {
    srGamesWithTelemetry: 10, earlyDeathGames: 5, totalEarlyDeaths: 5, preObjDeaths: 20,
    avgGoldOnDeath: 700, deathGoldCount: 10, avgEarlyCspm: 6, avgLateCspm: 5.5,
    topLeaks: [
      { key: 'death_cause', repeated: true },
      { key: 'pre_obj_deaths', repeated: true },
      { key: 'early_deaths', repeated: false },
    ],
  }
  const d = H.selectActiveHabitDrillFromTrends(t)
  assert.equal(d.id, 'pre_obj_deaths')
  assert.equal(d.leakKey, 'pre_obj_deaths')
  // Nothing repeated: highest-ranked drillable leak
  t.topLeaks[1].repeated = false
  assert.equal(H.selectActiveHabitDrillFromTrends(t).id, 'pre_obj_deaths')
  // deaths_per_game drills clean deaths but points at its own card
  t.topLeaks = [{ key: 'deaths_per_game', repeated: true }]
  const d2 = H.selectActiveHabitDrillFromTrends(t)
  assert.equal(d2.id, 'clean_deaths')
  assert.equal(d2.leakKey, 'deaths_per_game')
})

test('leaks record whether the deciding game is the newest match', () => {
  const games = [
    mkGame({ date: '2026-12-10T22:00:00.000Z', position: 'JUNGLE' }),
    mkGame({ date: '2026-12-10T20:00:00.000Z' }),
    mkGame({ date: '2026-12-09T20:00:00.000Z' }),
  ]
  const t = H.computeHabitTrends(games, [], 20)
  const cs = t.topLeaks.find(l => l.key === 'cs_dropoff')
  assert.ok(cs, 'cs_dropoff leak present')
  assert.equal(cs.lastIsNewest, false) // jungle game skipped, so "last game" is not the newest
  const early = t.topLeaks.find(l => l.key === 'early_deaths')
  assert.equal(early.lastIsNewest, true)
})

test('ARAM games stay out of Trends: record, champions and the window count only Summoner\'s Rift', () => {
  const games = [
    mkGame({ result: 'Win', champion: 'Ahri', date: '2026-12-15T05:00:00.000Z', deathLog: [] }),
    mkGame({ result: 'Lose', champion: 'Vi', isARAM: true, date: '2026-12-15T04:00:00.000Z', deathLog: [{ time: 100, tag: 'Bad Fight' }] }),
    mkGame({ result: 'Lose', champion: 'Ahri', date: '2026-12-15T03:00:00.000Z', deathLog: [] }),
    mkGame({ result: 'Win', champion: 'Jinx', isARAM: true, date: '2026-12-15T02:00:00.000Z', deathLog: [] }),
    mkGame({ result: 'Win', champion: 'Syndra', date: '2026-12-15T01:00:00.000Z', deathLog: [] }),
  ]
  const t = H.computeHabitTrends(games, [], 2)
  assert.equal(t.sampleSize, 2)
  assert.equal(t.wins + t.losses, 2)
  assert.equal(t.windowSize, 3, 'last 2 SR games reach 3 games back in the list')
  assert.equal(t.aramSkipped, 1)
  assert.ok(!t.champStats.some(c => c.champion === 'Vi'))
  assert.equal(t.deathPhases.total, 0)
})

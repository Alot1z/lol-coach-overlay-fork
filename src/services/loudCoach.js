/**
 * Loud Coach: the loudest coaching setting. Four purposeful callouts, each spoken and shown as a big
 * on-screen graphic, aimed at the habits that lose games most (deaths in bad fights, deaths before
 * objectives, farming that stops after laning, and champions that keep losing).
 *
 *  - Objective call: 60s before Dragon or Baron, "push, back, group".
 *  - Fight verdict: every time you respawn, FIGHT / CAREFUL / WAIT from the live scoreboard.
 *  - Side wave: after 15:00, when a laner's farming stalls for two minutes.
 *  - Champion warning: in champ select, when you hover or lock a champion you keep losing on.
 *
 * Pure logic only (no Electron, no DOM): used by main.js (require) and the overlay bar (window.LoudCoach).
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory()
  else root.LoudCoach = factory()
})(typeof self !== 'undefined' ? self : this, function () {
  // Colors match DESIGN.md: amber = warning, red = danger, teal = do this.
  const COLORS = { dragon: '#ffa53a', baron: '#b388ff', fight: '#ff5c70', farm: '#00dec9', champ: '#ffa53a',
    go: '#00dec9', careful: '#ffa53a', wait: '#ff5c70' }

  const OBJ_WINDOW_HI = 62     // first tick at or under 62s left fires the call...
  const OBJ_WINDOW_LO = 45     // ...as long as it is still 45s+ away (late enough to still matter)
  const FIGHT_MIN_TIME = 300   // respawns before 5:00 are laning deaths, not fights to rethink
  const FIGHT_COOLDOWN = 45
  const FARM_START = 900       // side waves matter once laning ends (Summoner's Rift)
  const FARM_START_SWIFT = 600 // Swiftplay: laning ends sooner and Elder is up at 15:00
  const FARM_WINDOW = 120      // look at the last 2 minutes of farming
  const FARM_MIN_CS = 10       // under 5 CS/min over that window: below what a laner farms in lane
  const FARM_COOLDOWN = 120
  const FARM_QUIET_NEAR_OBJ = 75   // don't send someone to a side lane right before an objective

  const fmtGold = (g) => (g >= 1000 ? `${(Math.floor(g / 100) / 10).toFixed(1)}k` : String(Math.floor(g / 100) * 100))

  // Dragon / Baron call. `fired` is a Set of keys already called this game.
  function dueObjectiveCall({ gameTime, nextDragonSpawn, nextDragonIsElder, nextBaronSpawn, gold = 0, fired }) {
    const objs = [
      { key: `d-${nextDragonSpawn}`, spawn: nextDragonSpawn, name: nextDragonIsElder ? 'Elder' : 'Dragon', kind: 'dragon' },
      { key: `b-${nextBaronSpawn}`, spawn: nextBaronSpawn, name: 'Baron', kind: 'baron' },
    ]
    for (const o of objs) {
      if (!Number.isFinite(o.spawn) || fired?.has(o.key)) continue
      const left = o.spawn - gameTime
      if (left > OBJ_WINDOW_HI || left < OBJ_WINDOW_LO) continue
      const secs = Math.round(left / 5) * 5
      const holding = gold >= 1100
      return {
        key: o.key,
        kind: o.kind,
        color: COLORS[o.kind],
        kicker: `${o.name} spawns in ${secs}s`,
        title: `${o.name.toUpperCase()} IN ${secs}`,
        steps: ['Push wave', holding ? `Back · ${fmtGold(gold)}g` : 'Back & buy', 'Group'],
        say: `${o.name} in ${secs}. Push, back, group.`,
        sayId: 'loud_obj', sayParams: { obj: o.name === 'Elder' ? 'elder' : o.kind, s: secs },
        duration: 5200,
        holdingGold: holding,
      }
    }
    return null
  }

  // An enemy who can win a fight alone: 4+ more kills than deaths, or 2+ levels above you
  const isFed = (p, myLevel) => {
    const k = p.scores?.kills ?? 0, d = p.scores?.deaths ?? 0
    return k - d >= 4 || (p.level ?? 0) >= myLevel + 2
  }
  const kd = (p) => `${p.scores?.kills ?? 0}/${p.scores?.deaths ?? 0}`
  const secs = (p) => Math.max(1, Math.ceil(p.respawnTimer ?? 0))

  // Fight verdict on respawn, read from the live scoreboard (who is dead, for how long, who is fed).
  // Riot shares no positions or cooldowns, so this judges numbers and threats; Flash and ult stay your call.
  // players: Live Client allPlayers; me: your entry in it.
  function fightVerdict(players = [], me) {
    if (!me?.team || !Array.isArray(players) || players.length < 2) return null
    const allies = players.filter(p => p.team === me.team)
    const enemies = players.filter(p => p.team && p.team !== me.team)
    if (!enemies.length) return null
    const a = allies.filter(p => !p.isDead || p === me).length
    const e = enemies.filter(p => !p.isDead).length
    const myLevel = me.level ?? 1
    const fedAlive = enemies.filter(p => !p.isDead && isFed(p, myLevel))
      .sort((x, y) => ((y.scores?.kills ?? 0) - (y.scores?.deaths ?? 0)) - ((x.scores?.kills ?? 0) - (x.scores?.deaths ?? 0)))
    const deadEnemies = enemies.filter(p => p.isDead).sort((x, y) => secs(x) - secs(y))
    const deadAllies = allies.filter(p => p.isDead && p !== me).sort((x, y) => secs(x) - secs(y))

    let v
    if (a < e) v = 'wait'
    else if (a - e >= 2 || (a > e && !fedAlive.length)) v = 'fight'
    else v = 'careful'

    const notes = []
    if (v === 'wait') {
      if (deadAllies.length) notes.push(`${deadAllies.length} ${deadAllies.length === 1 ? 'ally' : 'allies'} dead · ${secs(deadAllies[0])}s`)
      if (fedAlive[0]) notes.push(`${fedAlive[0].championName} ${kd(fedAlive[0])} alive`)
    } else {
      for (const p of deadEnemies.slice(0, 2)) notes.push(`${p.championName} dead ${secs(p)}s`)
      if (fedAlive[0] && notes.length < 3) notes.push(`${fedAlive[0].championName} ${kd(fedAlive[0])} alive`)
      if (!notes.length) notes.push('Even fight')
    }

    const word = { fight: 'FIGHT', careful: 'CAREFUL', wait: 'WAIT' }[v]
    const say = { fight: 'Fight.', wait: 'Wait for your team.', careful: fedAlive[0] ? `Careful, ${fedAlive[0].championName} is fed.` : 'Careful, even fight.' }[v]
    return {
      verdict: v, allies: a, enemies: e,
      color: COLORS[v === 'fight' ? 'go' : v],
      kicker: "You're back · live scoreboard",
      title: `${a}v${e} — ${word}`,
      steps: notes.slice(0, 3),
      facts: true,   // shown as plain notes, not numbered steps
      say: `${a} versus ${e}. ${say}`,
      sayId: 'loud_verdict', sayParams: { a, e, v },
    }
  }

  // Fight verdict on respawn. Call on every tick with whether you are dead now and were dead last tick.
  function dueFightCheck({ gameTime, wasDead, isDead, lastAt = -Infinity, players, me }) {
    if (!wasDead || isDead) return null
    if (gameTime < FIGHT_MIN_TIME || gameTime - lastAt < FIGHT_COOLDOWN) return null
    const verdict = fightVerdict(players, me)
    if (!verdict) return null
    return { key: `fight-${Math.round(gameTime)}`, kind: 'fight', duration: 5200, ...verdict }
  }

  // Side-wave nudge. `samples` is [{ t, cs }] oldest first, recorded while alive.
  function dueSideWave({ gameTime, position, samples = [], aliveSince = Infinity, lastAt = -Infinity, nextObjectiveIn = Infinity, swiftplay = false }) {
    if (!['TOP', 'MIDDLE', 'BOTTOM'].includes(position)) return null
    if (gameTime < (swiftplay ? FARM_START_SWIFT : FARM_START) || gameTime - lastAt < FARM_COOLDOWN) return null
    if (gameTime - aliveSince < FARM_WINDOW) return null
    if (nextObjectiveIn >= 0 && nextObjectiveIn <= FARM_QUIET_NEAR_OBJ) return null
    const from = samples.find(s => s.t >= gameTime - FARM_WINDOW)
    const now = samples[samples.length - 1]
    if (!from || !now || now.t - from.t < FARM_WINDOW - 10) return null
    const gained = now.cs - from.cs
    if (gained >= FARM_MIN_CS) return null
    return {
      key: `farm-${Math.round(gameTime)}`,
      kind: 'farm',
      color: COLORS.farm,
      kicker: `${gained} CS in the last 2 minutes`,
      title: 'CATCH A SIDE WAVE',
      steps: ['Farm side lane', 'Then group'],
      say: 'Catch a side wave, then group.',
      sayId: 'loud_farm',
      duration: 4600,
    }
  }

  // Champ-select warning. `champStats` is [{ champion, games, wins, losses, wr }] from your recent games.
  function champPickWarning(champStats = [], champion) {
    if (!champion) return null
    const norm = (s) => String(s || '').toLowerCase().replace(/[^a-z]/g, '')
    const me = champStats.find(c => norm(c.champion) === norm(champion))
    if (!me || (me.wins + me.losses) < 3 || me.wr === null || me.wr > 35) return null
    // Rank by a win rate pulled toward 50% for small samples, so 9-6 over 15 games beats a lucky 2-1
    const sureWr = (c) => (c.wins + 2) / (c.wins + c.losses + 4)
    const better = champStats
      .filter(c => norm(c.champion) !== norm(champion) && (c.wins + c.losses) >= 3 && c.wr >= 55)
      .sort((a, b) => sureWr(b) - sureWr(a) || b.games - a.games)
      .slice(0, 2)
      .map(c => c.champion)
    return {
      key: `champ-${norm(champion)}`,
      kind: 'champ',
      color: COLORS.champ,
      kicker: `Your recent games on ${me.champion}`,
      title: `${me.wins}W ${me.losses}L ON ${me.champion.toUpperCase()}`,
      steps: better.length ? better.map(c => `Try ${c}`) : ['Practice in normals'],
      say: `${me.champion}: ${me.wins} wins, ${me.losses} losses lately.` + (better.length ? ` Consider ${better.join(' or ')}.` : ''),
      sayId: 'loud_champ', sayParams: { champ: me.champion, w: me.wins, l: me.losses, alts: better },
      duration: 6500,
    }
  }

  return { COLORS, dueObjectiveCall, dueFightCheck, fightVerdict, dueSideWave, champPickWarning }
})

/**
 * Loud Coach: the loudest coaching setting. Four purposeful callouts, each spoken and shown as a big
 * on-screen graphic, aimed at the habits that lose games most (deaths in bad fights, deaths before
 * objectives, farming that stops after laning, and champions that keep losing).
 *
 *  - Objective call: 60s before Dragon or Baron, "push, back, group".
 *  - Fight check: every time you respawn, "numbers, spells, threats".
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
  const COLORS = { dragon: '#ffa53a', baron: '#b388ff', fight: '#ff5c70', farm: '#00dec9', champ: '#ffa53a' }

  const OBJ_WINDOW_HI = 62     // first tick at or under 62s left fires the call...
  const OBJ_WINDOW_LO = 45     // ...as long as it is still 45s+ away (late enough to still matter)
  const FIGHT_MIN_TIME = 300   // respawns before 5:00 are laning deaths, not fights to rethink
  const FIGHT_COOLDOWN = 45
  const FARM_START = 900       // side waves matter once laning ends
  const FARM_WINDOW = 120      // look at the last 2 minutes of farming
  const FARM_MIN_CS = 8        // under 4 CS/min over that window = farming has stalled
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
        duration: 5200,
        holdingGold: holding,
      }
    }
    return null
  }

  // Fight check on respawn. Call on every tick with whether you are dead now and were dead last tick.
  function dueFightCheck({ gameTime, wasDead, isDead, lastAt = -Infinity }) {
    if (!wasDead || isDead) return null
    if (gameTime < FIGHT_MIN_TIME || gameTime - lastAt < FIGHT_COOLDOWN) return null
    return {
      key: `fight-${Math.round(gameTime)}`,
      kind: 'fight',
      color: COLORS.fight,
      kicker: 'Before the next fight',
      title: 'CHECK BEFORE YOU FIGHT',
      steps: ['Numbers?', 'Spells up?', 'Threats seen?'],
      say: 'Before you fight: numbers, spells, threats.',
      duration: 5200,
    }
  }

  // Side-wave nudge. `samples` is [{ t, cs }] oldest first, recorded while alive.
  function dueSideWave({ gameTime, position, samples = [], aliveSince = Infinity, lastAt = -Infinity, nextObjectiveIn = Infinity }) {
    if (!['TOP', 'MIDDLE', 'BOTTOM'].includes(position)) return null
    if (gameTime < FARM_START || gameTime - lastAt < FARM_COOLDOWN) return null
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
      duration: 4600,
    }
  }

  // Champ-select warning. `champStats` is [{ champion, games, wins, losses, wr }] from your recent games.
  function champPickWarning(champStats = [], champion) {
    if (!champion) return null
    const norm = (s) => String(s || '').toLowerCase().replace(/[^a-z]/g, '')
    const me = champStats.find(c => norm(c.champion) === norm(champion))
    if (!me || (me.wins + me.losses) < 3 || me.wr === null || me.wr > 35) return null
    const better = champStats
      .filter(c => norm(c.champion) !== norm(champion) && (c.wins + c.losses) >= 3 && c.wr >= 55)
      .sort((a, b) => b.wr - a.wr || b.games - a.games)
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
      duration: 6500,
    }
  }

  return { COLORS, dueObjectiveCall, dueFightCheck, dueSideWave, champPickWarning }
})

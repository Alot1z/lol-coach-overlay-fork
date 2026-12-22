'use strict';
const MOCK_LIVE_STATE = { gameTime: 600, me: { champion: 'Yasuo', position: 'MIDDLE', kills: 4, deaths: 1, assists: 6, cs: 120, gold: 2400 },
  enemyTeam: [{ champion: 'Zed', position: 'MIDDLE', isDead: false, respawnTimer: 0 }],
  drakes: { ally: 1, enemy: 0 }, baron: { ally: false, enemy: false } };
const MOCK_TIMERS = { drake: { next: 900, remaining: 300 }, baron: { next: 1200, remaining: 600, active: false },
  elder: { next: 1500, remaining: 900 }, respawns: [{ champion: 'Zed', remaining: 0 }] };
const MOCK_JUNGLER = { name: 'Rex', champion: 'Lee Sin', lastSeenSide: 'top', lastSeenTime: 540, kda: '6/1/8' };
const MOCK_POST_GAME = { matchId: 'm1', result: 'Win', kills: 8, deaths: 2, assists: 11, cs: 200, duration: 1440 };
const MOCK_BIF = { me: { champion: 'Yasuo', runes: 'Press the Attack', items: ['Tiamat', 'Boots'], abilities: ['Q', 'W', 'E', 'R'] },
  enemy: { champion: 'Zed', runes: 'Electrocute', items: ['Relic Shield'], abilities: ['Q', 'E', 'R'] } };
module.exports = { MOCK_LIVE_STATE, MOCK_TIMERS, MOCK_JUNGLER, MOCK_POST_GAME, MOCK_BIF };
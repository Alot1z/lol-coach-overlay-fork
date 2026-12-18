// Run: node --test tests/
const test = require('node:test')
const assert = require('node:assert/strict')
const N = require('../src/services/localNames')

const en = { data: { Yasuo: { name: 'Yasuo' }, AurelionSol: { name: 'Aurelion Sol' }, Vi: { name: 'Vi' } } }
const ko = { data: { Yasuo: { name: '야스오' }, AurelionSol: { name: '아우렐리온 솔' }, Vi: { name: '바이' } } }
const item = (name, ok = true) => ({ name, gold: { purchasable: ok }, maps: { 11: ok } })
const enI = { data: { 3157: item("Zhonya's Hourglass"), 3089: item("Rabadon's Deathcap"), 9999: item('Old Thing', false) } }
const koI = { data: { 3157: item('존야의 모래시계'), 3089: item('라바돈의 죽음모자'), 9999: item('옛 물건', false) } }

test('maps English names to local names by Data Dragon key, skipping items you cannot buy on the Rift', () => {
  const m = N.buildNameMaps(en, ko, enI, koI)
  assert.equal(m.champs.Yasuo, '야스오')
  assert.equal(m.champs['Aurelion Sol'], '아우렐리온 솔')
  assert.equal(m.items["Zhonya's Hourglass"], '존야의 모래시계')
  assert.equal(m.items['Old Thing'], undefined)
})

test('glossary lists only names the prompt mentions, as whole words', () => {
  const m = N.buildNameMaps(en, ko, enI, koI)
  const g = N.glossaryFor("Enemy: Yasuo(MIDDLE). My items: Zhonya's Hourglass. Vision is low.", m)
  assert.deepEqual(g.sort(), ["Yasuo = 야스오", "Zhonya's Hourglass = 존야의 모래시계"].sort())
  assert.ok(!g.some(x => x.startsWith('Vi ')), '"Vi" inside "Vision" is not the champion Vi')
  assert.deepEqual(N.glossaryFor('', m), [])
})

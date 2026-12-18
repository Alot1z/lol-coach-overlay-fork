/**
 * Official champion and item names in each coach language, from Riot's Data Dragon.
 *
 * The app thinks in English names (match history, Live Client data, prompts). When the coach speaks
 * another language, these maps turn an English name into the name that language's League client
 * shows (Yasuo -> 야스오, Zhonya's Hourglass -> 존야의 모래시계), for the AI's glossary and for
 * spoken lines.
 *
 * Pure logic only: main.js fetches the JSON files and passes them in.
 */
const DDRAGON_LOCALE = {
  ko: 'ko_KR', ja: 'ja_JP', zh: 'zh_CN', es: 'es_ES', pt: 'pt_BR', fr: 'fr_FR', de: 'de_DE',
  it: 'it_IT', pl: 'pl_PL', tr: 'tr_TR', ru: 'ru_RU', vi: 'vi_VN', th: 'th_TH',
}

// Pair entries by Data Dragon key (champion id string, item id) -> { EnglishName: LocalName }
function pairByKey(enData = {}, locData = {}, keep = () => true) {
  const out = {}
  for (const [key, en] of Object.entries(enData)) {
    const loc = locData[key]
    if (!en?.name || !loc?.name || !keep(en)) continue
    if (!(en.name in out)) out[en.name] = loc.name
  }
  return out
}

// champJson / itemJson are the parsed champion.json / item.json files ({ data: {...} }).
function buildNameMaps(enChampJson, locChampJson, enItemJson, locItemJson) {
  const champs = pairByKey(enChampJson?.data, locChampJson?.data)
  // Summoner's Rift items you can buy; skips removed/internal entries that share names
  const items = pairByKey(enItemJson?.data, locItemJson?.data, (it) => it.gold?.purchasable && it.maps?.['11'])
  return { champs, items }
}

const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

// "English = Local" pairs for every champion and item named in `text`, longest names first so
// "Zhonya's Hourglass" is matched before a shorter name inside it. Capped to keep prompts small.
function glossaryFor(text = '', maps = {}, max = 40) {
  if (!text) return []
  const pairs = []
  const seen = new Set()
  const all = [...Object.entries(maps.champs || {}), ...Object.entries(maps.items || {})]
    .sort((a, b) => b[0].length - a[0].length)
  for (const [en, loc] of all) {
    if (pairs.length >= max) break
    if (en === loc || seen.has(en)) continue
    if (new RegExp(`(^|[^A-Za-z])${escapeRe(en)}($|[^A-Za-z])`).test(text)) {
      seen.add(en)
      pairs.push(`${en} = ${loc}`)
    }
  }
  return pairs
}

module.exports = { DDRAGON_LOCALE, buildNameMaps, glossaryFor }

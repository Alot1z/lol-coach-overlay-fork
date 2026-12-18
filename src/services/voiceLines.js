/**
 * Spoken lines in every coach language, so the voice never switches between languages mid-game.
 *
 * English keeps the wording written at each call site (the `en` text passed to speak), so nothing
 * changes for English players. For any other language, a line is spoken only when it has a
 * translation here; a line without one stays on screen and is not read aloud in English.
 *
 * Champion names arrive in English; the overlay swaps in the official local name (services/localNames.js)
 * before building the line. Lines are short and telegraphic, like a caster's call, which also keeps
 * them grammatical across languages.
 *
 * Pure data + lookup (no DOM): used by the overlay bar (window.VoiceLines) and tests (require).
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory()
  else root.VoiceLines = factory()
})(typeof self !== 'undefined' ? self : this, function () {
  // Objective names. Keys: dragon, elder, baron, grubs, herald.
  const OBJ = {
    ko: { dragon: '드래곤', elder: '장로 드래곤', baron: '내셔 남작', grubs: '공허 유충', herald: '협곡의 전령' },
    ja: { dragon: 'ドラゴン', elder: 'エルダードラゴン', baron: 'バロンナッシャー', grubs: 'ヴォイドグラブ', herald: 'リフトヘラルド' },
    zh: { dragon: '小龙', elder: '远古龙', baron: '纳什男爵', grubs: '虚空巢虫', herald: '峡谷先锋' },
    es: { dragon: 'Dragón', elder: 'Dragón Ancestral', baron: 'Barón Nashor', grubs: 'Larvas del Vacío', herald: 'Heraldo de la Grieta' },
    pt: { dragon: 'Dragão', elder: 'Dragão Ancião', baron: 'Barão Na\'Shor', grubs: 'Vastilarvas', herald: 'Arauto do Vale' },
    fr: { dragon: 'Dragon', elder: 'Dragon ancestral', baron: 'Baron Nashor', grubs: 'Larves du Néant', herald: 'Héraut de la Faille' },
    de: { dragon: 'Drache', elder: 'Älterer Drache', baron: 'Baron Nashor', grubs: 'Leerenlarven', herald: 'Herold der Kluft' },
    it: { dragon: 'Drago', elder: 'Drago Anziano', baron: 'Barone Nashor', grubs: 'Larve del Vuoto', herald: 'Araldo della Landa' },
    pl: { dragon: 'Smok', elder: 'Smok Starszy', baron: 'Baron Nashor', grubs: 'Larwy Pustki', herald: 'Herold Szczeliny' },
    tr: { dragon: 'Ejderha', elder: 'Kadim Ejderha', baron: 'Baron Nashor', grubs: 'Hiçlik Kurtçukları', herald: 'Vadi Haberci' },
    ru: { dragon: 'Дракон', elder: 'Древний дракон', baron: 'Барон Нашор', grubs: 'Личинки Бездны', herald: 'Герольд Ущелья' },
    vi: { dragon: 'Rồng', elder: 'Rồng Ngàn Tuổi', baron: 'Baron Nashor', grubs: 'Ấu Trùng Hư Không', herald: 'Sứ Giả Khe Nứt' },
    th: { dragon: 'มังกร', elder: 'มังกรเอลเดอร์', baron: 'บารอน แนชอร์', grubs: 'วอยด์กรับ', herald: 'ริฟต์ เฮรัลด์' },
  }
  const OR = { ko: ' 또는 ', ja: 'か', zh: '或', es: ' o ', pt: ' ou ', fr: ' ou ', de: ' oder ', it: ' o ', pl: ' lub ', tr: ' veya ', ru: ' или ', vi: ' hoặc ', th: ' หรือ ' }

  // Each line: language -> (params, objName) => text. p.obj is an objective key; o(p.obj) is its name.
  const LINES = {
    obj_up: {
      ko: (p, o) => `${o(p.obj)} 등장.`, ja: (p, o) => `${o(p.obj)}出現。`, zh: (p, o) => `${o(p.obj)}已刷新。`,
      es: (p, o) => `${o(p.obj)} disponible.`, pt: (p, o) => `${o(p.obj)} disponível.`, fr: (p, o) => `${o(p.obj)} disponible.`,
      de: (p, o) => `${o(p.obj)} ist da.`, it: (p, o) => `${o(p.obj)} disponibile.`, pl: (p, o) => `Już jest: ${o(p.obj)}.`,
      tr: (p, o) => `${o(p.obj)} çıktı.`, ru: (p, o) => `Появился: ${o(p.obj)}.`, vi: (p, o) => `${o(p.obj)} đã xuất hiện.`,
      th: (p, o) => `${o(p.obj)} เกิดแล้ว`,
    },
    enemy_soul_point: {
      ko: () => '적 영혼 직전. 다음 드래곤이 영혼입니다.', ja: () => '敵がソウル目前。次のドラゴンでソウル。', zh: () => '敌方龙魂听牌，下一条龙是龙魂。',
      es: () => 'Enemigo a un dragón del alma.', pt: () => 'Inimigo a um dragão da alma.', fr: () => "L'ennemi est à un dragon de l'âme.",
      de: () => 'Gegner einen Drachen vor der Seele.', it: () => "Nemici a un drago dall'anima.", pl: () => 'Wróg o jednego smoka od duszy.',
      tr: () => 'Rakip ruha bir ejderha uzakta.', ru: () => 'Врагу остался один дракон до души.', vi: () => 'Địch còn một rồng nữa là có linh hồn rồng.',
      th: () => 'ศัตรูขาดอีกมังกรเดียวจะได้โซล',
    },
    enemy_soul: {
      ko: () => '적이 드래곤 영혼을 얻었습니다.', ja: () => '敵がドラゴンソウルを獲得。', zh: () => '敌方拿到了龙魂。',
      es: () => 'El enemigo tiene el alma del dragón.', pt: () => 'O inimigo tem a alma do dragão.', fr: () => "L'ennemi a l'âme du dragon.",
      de: () => 'Der Gegner hat die Drachenseele.', it: () => "I nemici hanno l'anima del drago.", pl: () => 'Wróg ma duszę smoka.',
      tr: () => 'Rakip ejderha ruhunu aldı.', ru: () => 'У врага душа дракона.', vi: () => 'Địch đã có linh hồn rồng.',
      th: () => 'ศัตรูได้โซลมังกรแล้ว',
    },
    you_died: {
      ko: () => '사망.', ja: () => 'デス。', zh: () => '你阵亡了。', es: () => 'Has muerto.', pt: () => 'Você morreu.', fr: () => 'Tu es mort.',
      de: () => 'Du bist gestorben.', it: () => 'Sei morto.', pl: () => 'Zginąłeś.', tr: () => 'Öldün.', ru: () => 'Ты погиб.',
      vi: () => 'Bạn đã bị hạ.', th: () => 'คุณตาย',
    },
    jg_missing: {
      ko: p => `${p.champ} 안 보임.`, ja: p => `${p.champ}が見えない。`, zh: p => `${p.champ}消失了。`,
      es: p => `${p.champ} desaparecido.`, pt: p => `${p.champ} sumiu.`, fr: p => `${p.champ} a disparu.`,
      de: p => `${p.champ} ist weg.`, it: p => `${p.champ} sparito.`, pl: p => `${p.champ} zniknął.`,
      tr: p => `${p.champ} kayıp.`, ru: p => `${p.champ} пропал.`, vi: p => `${p.champ} biến mất.`, th: p => `${p.champ} หายไป`,
    },
    jg_near: {
      ko: (p, o) => `${p.champ} 위치 불명, ${o(p.obj)} 근처일 가능성.`, ja: (p, o) => `${p.champ}不明、${o(p.obj)}付近の可能性。`,
      zh: (p, o) => `${p.champ}位置不明，可能在${o(p.obj)}附近。`, es: (p, o) => `${p.champ} sin ver, quizá cerca de ${o(p.obj)}.`,
      pt: (p, o) => `${p.champ} sumido, talvez perto de ${o(p.obj)}.`, fr: (p, o) => `${p.champ} invisible, sans doute près de ${o(p.obj)}.`,
      de: (p, o) => `${p.champ} unsichtbar, vermutlich bei ${o(p.obj)}.`, it: (p, o) => `${p.champ} non visto, forse vicino a ${o(p.obj)}.`,
      pl: (p, o) => `${p.champ} niewidoczny, pewnie przy: ${o(p.obj)}.`, tr: (p, o) => `${p.champ} görünmüyor, muhtemelen ${o(p.obj)} yakınında.`,
      ru: (p, o) => `${p.champ} не виден, вероятно у объекта: ${o(p.obj)}.`, vi: (p, o) => `Không thấy ${p.champ}, có thể gần ${o(p.obj)}.`,
      th: (p, o) => `ไม่เห็น ${p.champ} อาจอยู่ใกล้${o(p.obj)}`,
    },
    mid_missing: {
      ko: p => `상대 미드 ${p.champ} 안 보임.`, ja: p => `敵ミッドの${p.champ}が見えない。`, zh: p => `敌方中单${p.champ}消失了。`,
      es: p => `${p.champ} de mid desaparecido.`, pt: p => `${p.champ} do meio sumiu.`, fr: p => `${p.champ} en mid a disparu.`,
      de: p => `Gegnerischer Mid ${p.champ} ist weg.`, it: p => `${p.champ} in mid sparito.`, pl: p => `Środkowy ${p.champ} zniknął.`,
      tr: p => `Orta koridor ${p.champ} kayıp.`, ru: p => `Мидер ${p.champ} пропал.`, vi: p => `${p.champ} đường giữa biến mất.`,
      th: p => `${p.champ} เลนกลางหายไป`,
    },
    enemies_down: {
      ko: p => `적 ${p.n}명 사망. 오브젝트 기회.`, ja: p => `敵${p.n}人ダウン。オブジェクトのチャンス。`, zh: p => `敌方阵亡${p.n}人，可以打资源。`,
      es: p => `${p.n} enemigos muertos. Objetivos abiertos.`, pt: p => `${p.n} inimigos mortos. Objetivos livres.`,
      fr: p => `${p.n} ennemis morts. Objectifs ouverts.`, de: p => `${p.n} Gegner tot. Objectives sind offen.`,
      it: p => `${p.n} nemici morti. Obiettivi aperti.`, pl: p => `Wrogów martwych: ${p.n}. Cele są otwarte.`,
      tr: p => `${p.n} rakip öldü. Hedefler açık.`, ru: p => `Убито врагов: ${p.n}. Объекты открыты.`,
      vi: p => `${p.n} địch đã chết. Có thể lấy mục tiêu.`, th: p => `ศัตรูตาย ${p.n} คน ไปเก็บออบเจกทีฟได้`,
    },
    enemies_down_aram: {
      ko: p => `적 ${p.n}명 사망. 수적 우위.`, ja: p => `敵${p.n}人ダウン。人数有利。`, zh: p => `敌方阵亡${p.n}人，人数优势。`,
      es: p => `${p.n} enemigos muertos. Ventaja numérica.`, pt: p => `${p.n} inimigos mortos. Vantagem numérica.`,
      fr: p => `${p.n} ennemis morts. Avantage numérique.`, de: p => `${p.n} Gegner tot. Überzahl.`,
      it: p => `${p.n} nemici morti. Vantaggio numerico.`, pl: p => `Wrogów martwych: ${p.n}. Przewaga liczebna.`,
      tr: p => `${p.n} rakip öldü. Sayı üstünlüğü.`, ru: p => `Убито врагов: ${p.n}. Численное преимущество.`,
      vi: p => `${p.n} địch đã chết. Lợi thế quân số.`, th: p => `ศัตรูตาย ${p.n} คน เราได้เปรียบจำนวน`,
    },
    two_down_aram: {
      ko: () => '적 2명 사망.', ja: () => '敵2人ダウン。', zh: () => '敌方阵亡2人。', es: () => '2 enemigos muertos.', pt: () => '2 inimigos mortos.',
      fr: () => '2 ennemis morts.', de: () => '2 Gegner tot.', it: () => '2 nemici morti.', pl: () => 'Dwóch wrogów martwych.',
      tr: () => '2 rakip öldü.', ru: () => 'Убито двое врагов.', vi: () => '2 địch đã chết.', th: () => 'ศัตรูตาย 2 คน',
    },
    laner_down_backup: {
      ko: () => '상대 라이너와 지원 사망. 오브젝트 기회.', ja: () => 'レーナーと味方カバーが倒れた。オブジェクトのチャンス。',
      zh: () => '对线敌人和支援都倒了，可以打资源。', es: () => 'Rival y apoyo caídos. Ventana de objetivo.',
      pt: () => 'Rival e apoio caídos. Janela de objetivo.', fr: () => "Adversaire et renfort tombés. Fenêtre d'objectif.",
      de: () => 'Lane-Gegner und Hilfe tot. Objective-Fenster offen.', it: () => 'Avversario e supporto caduti. Finestra obiettivo.',
      pl: () => 'Przeciwnik i wsparcie padli. Okno na cel.', tr: () => 'Rakip ve desteği öldü. Hedef fırsatı.',
      ru: () => 'Соперник и помощь мертвы. Окно для объекта.', vi: () => 'Đối thủ và người hỗ trợ đã chết. Cơ hội lấy mục tiêu.',
      th: () => 'คู่เลนและตัวช่วยตายแล้ว มีโอกาสเก็บออบเจกทีฟ',
    },
    laner_dead: {
      ko: () => '상대 라이너 사망.', ja: () => '対面がダウン。', zh: () => '对线敌人阵亡。', es: () => 'Tu rival de línea ha muerto.',
      pt: () => 'Seu oponente de rota morreu.', fr: () => "L'adversaire de voie est mort.", de: () => 'Dein Lane-Gegner ist tot.',
      it: () => "L'avversario di corsia è morto.", pl: () => 'Przeciwnik z linii nie żyje.', tr: () => 'Koridor rakibin öldü.',
      ru: () => 'Соперник по линии мёртв.', vi: () => 'Đối thủ cùng đường đã chết.', th: () => 'คู่เลนตายแล้ว',
    },
    opp_respawning: {
      ko: p => `상대 ${p.champ}, ${p.s}초 후 부활.`, ja: p => `敵の${p.champ}、${p.s}秒後に復活。`, zh: p => `敌方${p.champ}将在${p.s}秒后复活。`,
      es: p => `${p.champ} revive en ${p.s} segundos.`, pt: p => `${p.champ} renasce em ${p.s} segundos.`,
      fr: p => `${p.champ} réapparaît dans ${p.s} secondes.`, de: p => `${p.champ} ist in ${p.s} Sekunden zurück.`,
      it: p => `${p.champ} rinasce tra ${p.s} secondi.`, pl: p => `${p.champ} odradza się za ${p.s} sekund.`,
      tr: p => `${p.champ} ${p.s} saniye içinde dirilecek.`, ru: p => `${p.champ} возродится через ${p.s} секунд.`,
      vi: p => `${p.champ} hồi sinh sau ${p.s} giây.`, th: p => `${p.champ} จะเกิดใหม่ในอีก ${p.s} วินาที`,
    },
    opp_respawned: {
      ko: p => `상대 ${p.champ} 부활, 라인 복귀 중.`, ja: p => `敵の${p.champ}が復活、レーンへ戻り中。`, zh: p => `敌方${p.champ}已复活，正在回线。`,
      es: p => `${p.champ} revivió y vuelve a la línea.`, pt: p => `${p.champ} renasceu e volta para a rota.`,
      fr: p => `${p.champ} est revenu et retourne en voie.`, de: p => `${p.champ} ist zurück und auf dem Weg zur Lane.`,
      it: p => `${p.champ} è rinato e torna in corsia.`, pl: p => `${p.champ} odrodził się i wraca na linię.`,
      tr: p => `${p.champ} dirildi, koridora dönüyor.`, ru: p => `${p.champ} возродился и идёт на линию.`,
      vi: p => `${p.champ} đã hồi sinh, đang về đường.`, th: p => `${p.champ} เกิดแล้ว กำลังกลับเลน`,
    },
    opp_recalled: {
      ko: p => `상대 ${p.champ} 귀환 후 아이템 구매.`, ja: p => `敵の${p.champ}がリコールしてアイテム購入。`, zh: p => `敌方${p.champ}回城买了装备。`,
      es: p => `${p.champ} volvió a base y compró.`, pt: p => `${p.champ} voltou à base e comprou itens.`,
      fr: p => `${p.champ} est rentré et a acheté.`, de: p => `${p.champ} war in der Basis und hat eingekauft.`,
      it: p => `${p.champ} è tornato in base e ha comprato.`, pl: p => `${p.champ} wrócił do bazy i kupił przedmioty.`,
      tr: p => `${p.champ} üsse dönüp eşya aldı.`, ru: p => `${p.champ} сходил на базу и закупился.`,
      vi: p => `${p.champ} đã về nhà và mua đồ.`, th: p => `${p.champ} กลับบ้านและซื้อของแล้ว`,
    },
    // Loud Coach
    loud_obj: {
      ko: (p, o) => `${o(p.obj)} ${p.s}초 전. 라인 밀고, 귀환하고, 합류.`, ja: (p, o) => `${o(p.obj)}まで${p.s}秒。プッシュ、リコール、集合。`,
      zh: (p, o) => `${o(p.obj)}还有${p.s}秒。推线、回城、集合。`, es: (p, o) => `${o(p.obj)} en ${p.s}. Empuja, vuelve, agrúpate.`,
      pt: (p, o) => `${o(p.obj)} em ${p.s}. Empurre, volte, agrupe.`, fr: (p, o) => `${o(p.obj)} dans ${p.s}. Pousse, rentre, regroupe.`,
      de: (p, o) => `${o(p.obj)} in ${p.s}. Pushen, zurück, sammeln.`, it: (p, o) => `${o(p.obj)} tra ${p.s}. Spingi, torna, raggruppa.`,
      pl: (p, o) => `${o(p.obj)} za ${p.s}. Pchaj, wracaj, grupuj.`, tr: (p, o) => `${o(p.obj)} ${p.s} saniye sonra. İt, dön, toplan.`,
      ru: (p, o) => `${o(p.obj)} через ${p.s}. Пуш, база, сбор.`, vi: (p, o) => `${o(p.obj)} sau ${p.s} giây. Đẩy đường, về nhà, tập trung.`,
      th: (p, o) => `${o(p.obj)} อีก ${p.s} วินาที ดันเลน กลับบ้าน รวมทีม`,
    },
    // Fight verdict on respawn: p.a allies alive, p.e enemies alive, p.v fight | careful | wait
    loud_verdict: {
      ko: p => { const w0 = { fight: '싸워도 됨', wait: '기다려', careful: '조심' }[p.v]; const w = w0 && w0[0].toUpperCase() + w0.slice(1); return w ? `${p.a} 대 ${p.e}. ${w}.` : null },
      ja: p => { const w0 = { fight: '戦える', wait: '待て', careful: '慎重に' }[p.v]; const w = w0 && w0[0].toUpperCase() + w0.slice(1); return w ? `${p.a}対${p.e}。${w}。` : null },
      zh: p => { const w0 = { fight: '可以打', wait: '等一等', careful: '小心' }[p.v]; const w = w0 && w0[0].toUpperCase() + w0.slice(1); return w ? `${p.a}打${p.e}，${w}。` : null },
      es: p => { const w0 = { fight: 'pelea', wait: 'espera a tu equipo', careful: 'cuidado' }[p.v]; const w = w0 && w0[0].toUpperCase() + w0.slice(1); return w ? `${p.a} contra ${p.e}. ${w}.` : null },
      pt: p => { const w0 = { fight: 'lute', wait: 'espere seu time', careful: 'cuidado' }[p.v]; const w = w0 && w0[0].toUpperCase() + w0.slice(1); return w ? `${p.a} contra ${p.e}. ${w}.` : null },
      fr: p => { const w0 = { fight: 'combats', wait: 'attends ton équipe', careful: 'prudence' }[p.v]; const w = w0 && w0[0].toUpperCase() + w0.slice(1); return w ? `${p.a} contre ${p.e}. ${w}.` : null },
      de: p => { const w0 = { fight: 'kämpfen', wait: 'warte auf dein Team', careful: 'vorsichtig' }[p.v]; const w = w0 && w0[0].toUpperCase() + w0.slice(1); return w ? `${p.a} gegen ${p.e}. ${w}.` : null },
      it: p => { const w0 = { fight: 'combatti', wait: 'aspetta la squadra', careful: 'attenzione' }[p.v]; const w = w0 && w0[0].toUpperCase() + w0.slice(1); return w ? `${p.a} contro ${p.e}. ${w}.` : null },
      pl: p => { const w0 = { fight: 'walcz', wait: 'czekaj na drużynę', careful: 'ostrożnie' }[p.v]; const w = w0 && w0[0].toUpperCase() + w0.slice(1); return w ? `${p.a} na ${p.e}. ${w}.` : null },
      tr: p => { const w0 = { fight: 'savaş', wait: 'takımını bekle', careful: 'dikkat' }[p.v]; const w = w0 && w0[0].toUpperCase() + w0.slice(1); return w ? `${p.a} - ${p.e}. ${w}.` : null },
      ru: p => { const w0 = { fight: 'дерись', wait: 'жди команду', careful: 'осторожно' }[p.v]; const w = w0 && w0[0].toUpperCase() + w0.slice(1); return w ? `${p.a} против ${p.e}. ${w}.` : null },
      vi: p => { const w0 = { fight: 'đánh được', wait: 'chờ đồng đội', careful: 'cẩn thận' }[p.v]; const w = w0 && w0[0].toUpperCase() + w0.slice(1); return w ? `${p.a} đấu ${p.e}. ${w}.` : null },
      th: p => { const w0 = { fight: 'สู้ได้', wait: 'รอทีมก่อน', careful: 'ระวัง' }[p.v]; const w = w0 && w0[0].toUpperCase() + w0.slice(1); return w ? `${p.a} ต่อ ${p.e} ${w}` : null },
    },
    loud_farm: {
      ko: () => '사이드 라인 먹고, 그다음 합류.', ja: () => 'サイドのウェーブを取ってから集合。', zh: () => '先吃边线兵，再集合。',
      es: () => 'Toma una oleada lateral y luego agrúpate.', pt: () => 'Pegue uma wave lateral e depois agrupe.',
      fr: () => 'Prends une vague sur le côté, puis regroupe.', de: () => 'Hol dir eine Seitenwelle, dann sammeln.',
      it: () => 'Prendi un\'ondata laterale, poi raggruppa.', pl: () => 'Zbierz boczną falę, potem grupuj.',
      tr: () => 'Yan koridordaki dalgayı al, sonra toplan.', ru: () => 'Забери боковую волну, потом сбор.',
      vi: () => 'Ăn một đợt lính đường biên rồi tập trung.', th: () => 'เก็บมินเนี่ยนเลนข้าง แล้วค่อยรวมทีม',
    },
    loud_champ: {
      ko: (p, _o, or) => `최근 ${p.champ} ${p.w}승 ${p.l}패.` + (p.alts.length ? ` ${p.alts.join(or)} 추천.` : ''),
      ja: (p, _o, or) => `最近の${p.champ}は${p.w}勝${p.l}敗。` + (p.alts.length ? `${p.alts.join(or)}も検討を。` : ''),
      zh: (p, _o, or) => `最近${p.champ}${p.w}胜${p.l}负。` + (p.alts.length ? `可以考虑${p.alts.join(or)}。` : ''),
      es: (p, _o, or) => `${p.champ}: ${p.w} victorias, ${p.l} derrotas.` + (p.alts.length ? ` Prueba ${p.alts.join(or)}.` : ''),
      pt: (p, _o, or) => `${p.champ}: ${p.w} vitórias, ${p.l} derrotas.` + (p.alts.length ? ` Tente ${p.alts.join(or)}.` : ''),
      fr: (p, _o, or) => `${p.champ} : ${p.w} victoires, ${p.l} défaites.` + (p.alts.length ? ` Essaie ${p.alts.join(or)}.` : ''),
      de: (p, _o, or) => `${p.champ}: ${p.w} Siege, ${p.l} Niederlagen.` + (p.alts.length ? ` Versuch ${p.alts.join(or)}.` : ''),
      it: (p, _o, or) => `${p.champ}: ${p.w} vittorie, ${p.l} sconfitte.` + (p.alts.length ? ` Prova ${p.alts.join(or)}.` : ''),
      pl: (p, _o, or) => `${p.champ}: wygrane ${p.w}, przegrane ${p.l}.` + (p.alts.length ? ` Spróbuj: ${p.alts.join(or)}.` : ''),
      tr: (p, _o, or) => `${p.champ}: ${p.w} galibiyet, ${p.l} mağlubiyet.` + (p.alts.length ? ` ${p.alts.join(or)} dene.` : ''),
      ru: (p, _o, or) => `${p.champ}: побед ${p.w}, поражений ${p.l}.` + (p.alts.length ? ` Попробуй: ${p.alts.join(or)}.` : ''),
      vi: (p, _o, or) => `${p.champ}: ${p.w} thắng, ${p.l} thua.` + (p.alts.length ? ` Thử ${p.alts.join(or)}.` : ''),
      th: (p, _o, or) => `${p.champ} ชนะ ${p.w} แพ้ ${p.l}` + (p.alts.length ? ` ลอง ${p.alts.join(or)}` : ''),
    },
  }

  const LANGS = Object.keys(OBJ)

  // How an English Windows voice should say names it misreads (written text is untouched).
  // Vi is read as the Roman numeral six; apostrophes turn Kai'Sa into "Kai's a".
  const SAY_AS = [
    [/\bVi\b/g, 'Vee'], [/\bJarvan IV\b/g, 'Jarvan the Fourth'], [/\bDr\. ?Mundo\b/g, 'Doctor Mundo'],
    [/\bNunu (?:&|and) Willump\b/g, 'Nunu'], [/\bK'Sante\b/g, 'Kay Sahntay'], [/\bKai'Sa\b/g, 'Kye Sah'],
    [/\bKog'Maw\b/g, 'Kog Maw'], [/\bCho'Gath\b/g, 'Cho Gath'], [/\bKha'Zix\b/g, 'Kah Zix'],
    [/\bRek'Sai\b/g, 'Reck Sigh'], [/\bVel'Koz\b/g, 'Vel Coz'], [/\bBel'Veth\b/g, 'Bell Veth'],
    [/\bXin Zhao\b/g, 'Shin Jow'], [/\bJhin\b/g, 'Jin'], [/\bHwei\b/g, 'Hway'], [/\bXayah\b/g, 'Zaya'],
    [/\bQiyana\b/g, 'Kee yana'], [/\bIllaoi\b/g, 'Ill ow ee'], [/\bYone\b/g, 'Yo nay'], [/\bLeBlanc\b/g, 'Le Blonk'],
    [/\bNaafiri\b/g, 'Nah fee ree'], [/\bAatrox\b/g, 'Ay trox'], [/\bSejuani\b/g, 'Seh joo ah nee'],
  ]
  const sayAs = (text = '') => SAY_AS.reduce((t, [re, to]) => t.replace(re, to), String(text))

  // The line in `lang`, or null when English (callers keep their own English text) or untranslated.
  function line(lang, id, params = {}) {
    if (!lang || lang === 'en') return null
    const fn = LINES[id]?.[lang]
    if (!fn) return null
    const o = (key) => OBJ[lang]?.[key] || key
    try { return fn(params, o, OR[lang] || ', ') } catch { return null }
  }

  // Objective key from an English label used around the overlay ('Elder Dragon', 'Baron', 'Void Grubs', ...)
  function objKey(label = '') {
    const s = String(label).toLowerCase()
    if (s.includes('elder')) return 'elder'
    if (s.includes('baron')) return 'baron'
    if (s.includes('grub')) return 'grubs'
    if (s.includes('herald')) return 'herald'
    return 'dragon'
  }

  return { LANGS, LINES, OBJ, line, objKey, sayAs }
})

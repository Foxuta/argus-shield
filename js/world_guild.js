function getRankObj(rep) {
  let res = GUILD_RANKS[0];
  for (let i = 0; i < GUILD_RANKS.length; i++) {
    if ((rep || 0) >= GUILD_RANKS[i].minRep) res = GUILD_RANKS[i];
  }
  return res;
}
function getRankIndex(rep) {
  let idx = 0;
  for (let i = 0; i < GUILD_RANKS.length; i++) {
    if ((rep || 0) >= GUILD_RANKS[i].minRep) idx = i;
  }
  return idx;
}
function openMenuSub(id) {
  document.querySelectorAll('.app > .screen').forEach(s => { s.classList.remove('active'); s.style.display = 'none'; });
  const target = document.getElementById(id);
  if (target) { target.classList.add('active'); target.style.display = 'flex'; }
  window.scrollTo(0, 0);
  if (id === 'guildHub' || id === 'screenWorld') {
    worldState.currentScreen = id;
    if (typeof saveAll === 'function') saveAll();
  }
  if (id === 'screenMenu') {
    document.getElementById('topBadge').innerText = 'Щит Аргуса';
    const btnC = document.getElementById('btnContinueGame');
    if (btnC) btnC.style.display = localStorage.getItem('argus_hero_save') ? 'block' : 'none';
  }
}

function continueSavedGame() {
  const saved = localStorage.getItem('argus_hero_save');
  if (!saved) return;
  hero = JSON.parse(saved);
  if (!hero.passives) hero.passives = [];
  if (worldState && worldState.currentScreen === 'screenWorld') {
    enterOpenWorld();
    return;
  }
  openMenuSub('guildHub');
  openGuildHub();
  const savedTab = (worldState && worldState.currentTab) ? worldState.currentTab : 'tabHero';
  const navBtns = Array.from(document.querySelectorAll('.nav-tab'));
  const targetBtn = navBtns.find(b => (b.getAttribute('onclick') || '').includes(savedTab)) || navBtns[0];
  switchTab(savedTab, targetBtn);
}
function init() {
  try {
    document.getElementById('contactEmailText').innerText = CONTACTS.email;
    document.getElementById('contactVkText').innerText = CONTACTS.vk;
    document.getElementById('voiceEnabled').checked = voiceCfg.enabled;
    document.getElementById('gmRate').value = voiceCfg.gmRate;
    document.getElementById('npcPitch').value = voiceCfg.npcPitch;
    document.getElementById('gmRateVal').innerText = voiceCfg.gmRate;
    document.getElementById('npcPitchVal').innerText = voiceCfg.npcPitch;
  } catch (e) {}
  const rGrid = document.getElementById('raceGrid'); rGrid.innerHTML = '';
  RACES.forEach((r, idx) => {
    const d = document.createElement('div');
    d.className = 'class-card' + (idx === selectedRaceIdx ? ' selected' : '');
    d.innerHTML = '<b>' + r.icon + ' ' + r.id + '</b><span>' + r.desc + '</span>';
    d.onclick = () => { selectedRaceIdx = idx; init(); };
    rGrid.appendChild(d);
  });
  document.getElementById('racePreview').innerText = RACES[selectedRaceIdx].trait.text;
  const grid = document.getElementById('classGrid'); grid.innerHTML = '';
  CLASSES.forEach((c, idx) => {
    const d = document.createElement('div');
    d.className = 'class-card' + (idx === selectedClassIdx ? ' selected' : '');
    d.innerHTML = '<b>' + c.icon + ' ' + c.name + '</b><span>' + c.desc + '</span>';
    d.onclick = () => { selectedClassIdx = idx; selectedSchoolIdx = 0; init(); };
    grid.appendChild(d);
  });
  const curCls = CLASSES[selectedClassIdx] || CLASSES[0];
  const sTitleEl = document.getElementById('schoolSectionTitle');
  if (sTitleEl) {
    sTitleEl.innerText = curCls.id === 'warrior' ? '3. Воинская школа (1 из 4)' : (curCls.id === 'mage' ? '3. Школа магии (1 из 2)' : '3. Навыки пути');
  }
  const sGrid = document.getElementById('schoolGrid');
  if (sGrid) {
    sGrid.innerHTML = '';
    const list = (typeof CLASS_SCHOOLS !== 'undefined' && CLASS_SCHOOLS[curCls.id]) ? CLASS_SCHOOLS[curCls.id] : [];
    if (selectedSchoolIdx >= list.length) selectedSchoolIdx = 0;
    list.forEach((sc, idx) => {
      const d = document.createElement('div');
      d.className = 'class-card' + (idx === selectedSchoolIdx ? ' selected' : '');
      d.innerHTML = '<b>' + sc.name + '</b><span>' + sc.desc + '</span>';
      d.onclick = () => { selectedSchoolIdx = idx; init(); };
      sGrid.appendChild(d);
    });
  }
  renderCreationSkillPool();
  const btnC = document.getElementById('btnContinueGame');
  if (btnC) btnC.style.display = localStorage.getItem('argus_hero_save') ? 'block' : 'none';
}

function getCurrentCreationPool() {
  const clsObj = CLASSES[selectedClassIdx] || CLASSES[0];
  if (clsObj.hasSchools && typeof CLASS_SCHOOLS !== 'undefined' && CLASS_SCHOOLS[clsObj.id]) {
    const schList = CLASS_SCHOOLS[clsObj.id];
    const schObj = schList[selectedSchoolIdx] || schList[0];
    return { clsObj, school: schObj, skills: schObj.skills || [] };
  }
  return { clsObj, school: null, skills: clsObj.poolSkills || [] };
}

function renderCreationSkillPool() {
  const { school, skills } = getCurrentCreationPool();
  const preview = document.getElementById('schoolPreview');
  if (preview) preview.innerText = school ? school.desc : 'Выберите 3 стартовых навыка из 5 ниже (остальные 2 можно выучить     у Учителя в городе).';
  const list = document.getElementById('creationSkillPoolList');
  if (!list) return;
  list.innerHTML = '';
  skills.forEach((sk, idx) => {
    const row = document.createElement('label');
    row.style.cssText = 'display:flex; align-items:flex-start; gap:7px; padding:6px; background:#191e2e; border:1px solid #2e354d; border-radius:6px; cursor:pointer; font-size:12px;';
    const cb = document.createElement('input');
    cb.type = 'checkbox';
    cb.value = sk.id;
    cb.checked = idx < 3;
    cb.style.marginTop = '3px';
    cb.onchange = () => {
      const checked = Array.from(list.querySelectorAll('input[type="checkbox"]:checked'));
      if (checked.length > 3) {
        cb.checked = false;
        alert('На старте можно выбрать только 3 навыка! Остальные 2 можно выучить у Учителя в городе.');
      }
      const cntEl = document.getElementById('skillPickCounter');
      if (cntEl) {
        const n = list.querySelectorAll('input[type="checkbox"]:checked').length;
        cntEl.innerText = 'Выбрано: ' + n + ' / 3';
        cntEl.style.color = n === 3 ? '#6ee7a8' : '#ff8585';
      }
    };
    const txt = document.createElement('div');
    txt.innerHTML = '<b style="color:#f5d77f;">' + sk.name + '</b><div style="font-size:11px; color:#c4beae; margin-top:2px;">' + sk.desc + '</div>';     
    row.appendChild(cb);
    row.appendChild(txt);
    list.appendChild(row);
  });
  const cntEl = document.getElementById('skillPickCounter');
  if (cntEl) { cntEl.innerText = 'Выбрано: ' + Math.min(3, skills.length) + ' / 3'; cntEl.style.color = '#6ee7a8'; }
}

function finishCreation(withTest) {
  const race = RACES[selectedRaceIdx] || RACES[0];
  const { clsObj: cls, school: sc, skills: fullPool } = getCurrentCreationPool();
  const pickedIds = Array.from(document.querySelectorAll('#creationSkillPoolList input[type="checkbox"]:checked')).map(c => c.value);
  if (pickedIds.length !== 3) return alert('Выберите ровно 3 стартовых навыка из 5!');

  const name = document.getElementById('heroName').value.trim() || 'Роланд';
  const back = document.getElementById('heroBackstory').value.trim();
  const baseStatsByClass = {
    warrior: { 'Сила': 3, 'Ловкость': 1, 'Выносливость': 2, 'Интеллект': 0, 'Восприятие': 1 },
    scout:   { 'Сила': 1, 'Ловкость': 3, 'Выносливость': 1, 'Интеллект': 1, 'Восприятие': 2 },
    mage:    { 'Сила': 0, 'Ловкость': 1, 'Выносливость': 1, 'Интеллект': 3, 'Восприятие': 2 },
    artisan: { 'Сила': 1, 'Ловкость': 2, 'Выносливость': 1, 'Интеллект': 2, 'Восприятие': 1 }
  };
  const stats = Object.assign({}, baseStatsByClass[cls.id] || baseStatsByClass.warrior);
  Object.entries(race.statsMod || {}).forEach(([k, v]) => { stats[k] = (stats[k] || 0) + v; });
  const maxHp = Math.max(8, 10 + (cls.hpBonus || 0) + (stats['Выносливость'] || 0) + (race.hpMod || 0));

  const startPassiveIds = cls.id === 'warrior' ? ['oneHand', 'shield']
    : cls.id === 'scout' ? ['bow', 'scouting', 'skinning']
    : cls.id === 'mage' ? ['herbalism', 'nightVision']
    : ['smithing', 'firstAid', 'skinning'];
  if (race.darkVision && !startPassiveIds.includes('nightVision')) startPassiveIds.push('nightVision');

  const chosenSkills = fullPool.filter(s => pickedIds.includes(s.id)).map(s => Object.assign({ cd: 0, lvl: 1, xp: 0 }, s));
  const unlearnedSkills = fullPool.filter(s => !pickedIds.includes(s.id));

  const passives = startPassiveIds.map(pid => {
    const tpl = PASSIVE_SKILLS_DB.find(x => x.id === pid);
    return tpl ? { id: tpl.id, name: tpl.name, desc: tpl.desc, lvl: 1, xp: 0 } : null;
  }).filter(Boolean);

  chosenSkills.filter(s => s.isPassive).forEach(ps => {
    passives.push({ id: ps.passiveId, name: ps.name, desc: ps.desc, lvl: 1, xp: 0 });
  });

  hero = {
    name, race: race.id, raceIcon: race.icon, darkVision: race.darkVision,
    cls: cls.name, clsId: cls.id, clsIcon: cls.icon,
    schoolId: sc ? sc.id : '', school: sc ? sc.name : '', backstory: back,
    rep: 0, day: 1, hp: maxHp, maxHp: maxHp,
    gold: (cls.startGold || 12) + (race.goldMod || 0),
    food: 100, water: 100, infection: null,
    spellSlotsMax: cls.startSlots || 0,
    spellSlots: cls.startSlots || 0,
    skills: chosenSkills.filter(s => !s.isPassive),
    unlearnedSkills: unlearnedSkills,
    passives,
    stats,
    equipped: Object.assign({
      head: null, necklace: null, cloak: null, chest: null, pants: null,
      gloves: null, belt: null, strap: null, boots: null, ring1: null, ring2: null,
      mainHand: null, offHand: null
    }, JSON.parse(JSON.stringify(cls.startEquip || {}))),
    bag: JSON.parse(JSON.stringify(cls.startBag || [])),
    party: [],
    tavernHistory: [],
    states: [race.trait],
    traits: []
  };

  questBoard = []; activeQuest = null; contractOffer = null;
  worldState = { px: 71, py: 76, timeSlot: 0, fogCleared: [{ x: 71, y: 76, r: 18 }], history: [], masterTravelMode: true, currentScreen: 'guildHub', currentTab: 'tabHero' };
  if (battleState) battleState.history = [];
  ['tavernChat', 'worldLog', 'expLog'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.innerHTML = '';
  });
  ensureQuestBoard();
  saveAll();
  if (withTest) { testIdx = 0; openMenuSub('screenTest'); renderQuestion(); }
  else {
    hero.states.push({ text: 'Нейтральный настрой', mod: 0 });
    openMenuSub('guildHub'); openGuildHub();
  }
}

function renderQuestion() {
  const q = QUESTIONS[testIdx];
  document.getElementById('testProgress').innerText = (testIdx + 1) + ' / ' + QUESTIONS.length;
  document.getElementById('testQuestion').innerText = q.q;
  const box = document.getElementById('testAnswers'); box.innerHTML = '';
  q.a.forEach(ans => {
    const b = document.createElement('div'); b.className = 'btn'; b.style.textAlign = 'left'; b.innerText = ans.t;
    b.onclick = () => {
      hero.traits.push(ans.trait);
      hero.states.push({ text: ans.trait + ': ' + ans.desc, type: ans.type });
      if (ans.trait === 'Основательность') { hero.maxHp++; hero.hp++; }
      if (ans.trait === 'Бережливость') { hero.gold += 5; }
      testIdx++;
      if (testIdx < QUESTIONS.length) renderQuestion();
      else {
        hero.portrait = 'Характер: ' + hero.traits.slice(0, 5).join(', ') + '. Предыстория: ' + hero.backstory;
        openMenuSub('guildHub'); openGuildHub();
      }
    };
    box.appendChild(b);
  });
}
function deleteHero() {
  if (!confirm('Удалить текущего персонажа и весь его прогресс?')) return;
  deleteHeroNoConfirm();
}
function openSkillCreator() {
  const box = document.getElementById('skillCreatorBox');
  box.style.display = box.style.display === 'none' ? 'block' : 'none';
}
function createCustomSkill() {
  const name = document.getElementById('newSkillName').value.trim();
  const desc = document.getElementById('newSkillDesc').value.trim();
  if (!name || !desc) return alert('Введите название и описание приёма!');
  if (hero.gold < 10) return alert('Нужно 10 з. и 1 день тренировок.');
  hero.gold -= 10;
  const isRanged = desc.toLowerCase().includes('выстрел') || desc.toLowerCase().includes('луч') || hero.cls === 'Маг';
  hero.skills.push({
    name, desc, range: isRanged ? 3 : 1,
    dmg: 4 + Math.floor((hero.stats['Сила'] || hero.stats['Интеллект'] || 1) / 2),
    heal: desc.toLowerCase().includes('леч') ? 3 : 0,
    cdMax: 2, cd: 0, lvl: 1, xp: 0, custom: true
  });
  document.getElementById('newSkillName').value = '';
  document.getElementById('newSkillDesc').value = '';
  document.getElementById('skillCreatorBox').style.display = 'none';
  advanceGameDay(1);
  renderAllTabs();
  alert('Авторский приём «' + name + '» освоен!');
}

/* === ЖЕЛЕЗНАЯ ЛОГИКА ИИ-МАСТЕРА ДЛЯ ДОСКИ ПОРУЧЕНИЙ === */
function createQuestForNode(node) {
  const rIdx = getRankIndex(hero ? hero.rep : 0);
  const baseRankGold = [6, 14, 30, 65, 110, 180, 260, 380, 520, 700][rIdx] || 6;
  const validMobs = MONSTERS_DB.filter(m => m.biomes.includes(node.biome) && m.rank <= rIdx + 1);
  const mob = validMobs[Math.floor(Math.random() * validMobs.length)] || MONSTERS_DB[0];
  const targetKills = 2 + Math.floor(Math.random() * 2);
  const rewardGold = baseRankGold + (node.dist || 1) * 3 + targetKills * (2 + mob.rank * 2);
  const rewardRep = 10 + targetKills * 3 + mob.rank * 8;
  return {
    id: 'q_' + node.id + '_' + Date.now() + '_' + Math.floor(Math.random() * 999),
    title: 'Зачистка: ' + node.name + ' (' + mob.name + ')',
    zoneId: node.id, zoneName: node.name, biome: node.biome,
    mobId: mob.id, mobName: mob.name, targetKills, currentKills: 0, rewardGold, rewardRep,
    desc: 'В районе «' + node.name + '» замечены твари (' + mob.name + '). Уничтожьте ' + targetKills + ' особей и сдайте контракт.'
  };
}
function ensureQuestBoard() {
  if (!hero) return;
  const rIdx = getRankIndex(hero.rep);
  const validNodes = MAP_NODES.filter(n => n.id !== 'argus' && n.minRank <= rIdx);
  while (questBoard.length < 3) {
    const busyZones = questBoard.map(q => q.zoneId).concat(activeQuest ? [activeQuest.zoneId] : []);
    const freeNodes = validNodes.filter(n => !busyZones.includes(n.id));
    const pool = freeNodes.length ? freeNodes : validNodes;
    questBoard.push(createQuestForNode(pool[Math.floor(Math.random() * pool.length)]));
  }
  saveAll();
}
async function generateNewBoardQuest() {
  if (!hero) return;
  const rIdx = getRankIndex(hero.rep || 0);
  const rObj = getRankObj(hero.rep || 0);
  const validNodes = MAP_NODES.filter(n => n.id !== 'argus' && n.minRank <= rIdx);
  const validMobs = MONSTERS_DB.filter(m => m.rank <= rIdx + 1);
  advanceGameDay(1);
  questBoard = [];
  const ql = document.getElementById('questsList');
  if (ql) ql.innerHTML = '⏳ Писарь гильдии записывает свежие заказы от жителей и стражи...';
  let aiCreated = false;
  try {
    const aiMode = localStorage.getItem('argus_ai_mode') || 'proxyapi';
    if (typeof callLiveMaster === 'function' && aiMode !== 'demo') {
      const nodesList = validNodes.map(n => n.id + ' (' + n.name + ', биом: ' + n.biome + ')').join('; ');
      const mobsList = validMobs.map(m => m.id + ' (' + m.name + ')').join('; ');
      const partyInfo = (hero.party && hero.party.length) ? ('В отряде: ' + hero.party.map(p => p.name).join(', ')) : 'Герой действует один';
      const prompt = [
        'Ты — писарь гильдии наёмников «Щит Аргуса» в суровом мире тёмного фэнтези (дух Goblin Slayer и Darkest Dungeon).',
        'Создай ровно 3 РАЗНЫХ по сюжету контракта для доски объявлений (например: 1 — зачистка логова/тракта, 2 — спасение/поиск следов пропавшего обоза или реликвии, 3 — опасная охота на вожака или нежить).',
        'Герой: ' + hero.name + ' (' + hero.race + ', ' + hero.cls + '), Ранг: ' + rObj.name + ', День: ' + hero.day + '. ' + partyInfo + '.',
        'Доступные локации (zoneId бери ТОЛЬКО из этого списка): ' + nodesList + '.',
        'Доступные враги (mobId бери ТОЛЬКО из этого списка): ' + mobsList + '.',
        'ОТВЕТЬ СТРОГО ЧИСТЫМ JSON-МАССИВОМ ИЗ 3 ОБЪЕКТОВ БЕЗ MARKDOWN И ЛИШНЕГО ТЕКСТА:',
        '[{"title":"Яркий заголовок заказа","client":"Имя и род занятий заказчика","zoneId":"точный id локации","mobId":"точный id врага","targetKills":3,"desc":"2-3 атмосферных предложения от лица заказчика: что случилось, кто виноват и зачем туда идти."}]'
      ].join('\n');
      const raw = await callLiveMaster('board_gen', prompt);
      const jsonMatch = raw && raw.match(/\[[\s\S]*\]/);
      if (jsonMatch) {
        const parsed = JSON.parse(jsonMatch[0]);
        if (Array.isArray(parsed) && parsed.length > 0) {
          parsed.slice(0, 3).forEach((item, idx) => {
            const node = validNodes.find(n => n.id === item.zoneId) || validNodes[idx % validNodes.length];
            const biomeMobs = validMobs.filter(m => m.biomes.includes(node.biome));
            const mob = biomeMobs.find(m => m.id === item.mobId) || validMobs.find(m => m.id === item.mobId) || biomeMobs[0] || validMobs[0] || MONSTERS_DB[0];
            const targetKills = Math.max(2, Math.min(5, parseInt(item.targetKills, 10) || (2 + idx)));
            const baseRankGold = [6, 14, 30, 65, 110, 180, 260, 380, 520, 700][rIdx] || 6;
            const rewardGold = baseRankGold + (node.dist || 1) * 3 + targetKills * (2 + mob.rank * 2);
            const rewardRep = 10 + targetKills * 3 + mob.rank * 8;
            const clientPrefix = item.client ? ('Заказчик: ' + String(item.client).slice(0, 40) + '. ') : '';
            questBoard.push({
              id: 'q_ai_' + node.id + '_' + Date.now() + '_' + idx,
              title: String(item.title || ('Поручение: ' + node.name)).slice(0, 65),
              zoneId: node.id, zoneName: node.name, biome: node.biome,
              mobId: mob.id, mobName: mob.name, targetKills, currentKills: 0,
              rewardGold, rewardRep,
              desc: (clientPrefix + String(item.desc || ('В районе «' + node.name + '» замечены ' + mob.name + '.'))).slice(0, 280)
            });
          });
          aiCreated = questBoard.length > 0;
        }
      }
    }
  } catch (e) {
    console.warn('AI quest fallback:', e);
  }
  if (!aiCreated) ensureQuestBoard();
  else saveAll();
  renderAllTabs();
  alert('Наступил День ' + hero.day + '. На доске гильдии появились новые заказы!');
}
function acceptContract(qId) {
  if (activeQuest) return alert('Сначала завершите активный контракт!');
  const idx = questBoard.findIndex(q => q.id === qId);
  if (idx === -1) return;
  activeQuest = questBoard[idx];
  questBoard.splice(idx, 1);
  saveAll(); renderAllTabs();
}
function turnInCompletedContract() {
  if (!activeQuest || activeQuest.currentKills < activeQuest.targetKills) return;
  hero.gold += activeQuest.rewardGold;
  hero.rep = (hero.rep || 0) + activeQuest.rewardRep;
  if (typeof playSfx === 'function') playSfx('coin'); 
 alert('Контракт сдан! Получено: +' + activeQuest.rewardGold + ' з. и +' + activeQuest.rewardRep + ' репутации.');
  completedQuestIds.push(activeQuest.id);
  activeQuest = null;
  ensureQuestBoard(); renderAllTabs();
}
function restAtTavern() {
  if (hero.gold < 3) return alert('Ночлег стоит 3 з.!');
  hero.gold -= 3;
  hero.hp = hero.maxHp;
  hero.spellSlots = hero.spellSlotsMax || 0;
  (hero.party || []).forEach(p => { p.hp = p.maxHp; });
  advanceGameDay(1);
  addChatMsg('npc', 'Гаррет выдаёт ключ: «Отдохни. Наступил День ' + hero.day + ', отряд восстановил силы».');
  renderAllTabs();
}

/* === КУЗНЯ МАСТЕРА БРУНО === */
function orderForgeItem(recId) {
  try {
    if (!Array.isArray(window.forgeOrders)) window.forgeOrders = [];
    if (!Array.isArray(window.unlockedRecipes)) window.unlockedRecipes = [];
    const rec = CRAFT_RECIPES.find(r => r.id === recId);
    if (!rec) return alert('Чертёж не найден!');
    const smithDiscount = Math.min(3, Math.floor(getPassiveLevel('smithing') / 2));
    const finalCost = Math.max(1, (rec.goldCost || 1) - smithDiscount);
    if ((hero.gold || 0) < finalCost) return alert('Нужно ' + finalCost + ' з. для работы кузнеца!');

    const needName = (rec.needMat || '').trim().toLowerCase();
    const needCnt = rec.needCount || 1;
    let totalHave = 0;
    (hero.bag || []).forEach(it => {
      if ((it.name || '').trim().toLowerCase() === needName) totalHave += (it.count || 1);
    });
    if (totalHave < needCnt) return alert('Не хватает трофеев: нужно «' + rec.needMat + '» (x' + needCnt + '), у вас: ' + totalHave + '.');

    hero.gold -= finalCost;
    let left = needCnt;
    for (let i = hero.bag.length - 1; i >= 0 && left > 0; i--) {
      const it = hero.bag[i];
      if ((it.name || '').trim().toLowerCase() === needName) {
        const st = it.count || 1;
        if (st > left) { it.count = st - left; left = 0; }
        else { left -= st; hero.bag.splice(i, 1); }
      }
    }

    const readyDay = (hero.day || 1) + (rec.days || 1);
    const resItem = rec.result || { name: rec.name, type: 'weapon', slot: 'mainHand', dmg: 4, desc: 'Выковано мастером Бруно.' };
    forgeOrders.push({
      id: 'ord_' + Date.now() + '_' + Math.floor(Math.random() * 999),
      recId: rec.id, name: resItem.name || rec.name, readyDay,
      result: Object.assign({}, resItem), unlocks: rec.unlocks || null
    });
    gainPassiveXp('smithing', 1);
    saveAll(); renderAllTabs();
    if (typeof playSfx === 'function') playSfx('forge');
    alert('Мастер Бруно принял трофеи в работу! Заказ «' + (resItem.name || rec.name) + '» будет готов на День ' + readyDay + '.');
  } catch (e) {
    alert('Ошибка кузни: ' + e.message);
  }
}
function claimForgeOrder(ordId) {
  const idx = forgeOrders.findIndex(o => o.id === ordId);
  if (idx === -1) return;
  const ord = forgeOrders[idx];
  if ((hero.day || 1) < ord.readyDay) return alert('Заказ ещё в работе! Будет готов на День ' + ord.readyDay + '.');
  hero.bag.push(Object.assign({}, ord.result));
  if (ord.unlocks && !unlockedRecipes.includes(ord.unlocks)) {
    unlockedRecipes.push(ord.unlocks);
    alert('Заказ получен: ' + ord.name + '! Кроме того, мастер открыл новый чертёж в кузне!');
  } else {
    alert('Готовое снаряжение «' + ord.name + '» убрано в рюкзак!');
  }
  forgeOrders.splice(idx, 1);
  saveAll();
  renderAllTabs();
}
function cureInfectionAtTemple() {
  if (!hero.infection) return alert('Вы здоровы, очищение не требуется.');
  const cost = 12;
  if (hero.gold < cost) return alert('Пожертвование на молитву «Исцеление ран» составляет ' + cost + ' з.');
  hero.gold -= cost;
  hero.infection = null;
  hero.hp = Math.min(hero.maxHp, hero.hp + 4);
  alert('⛪ Жрица Матери-Земли сотворила молитву «Исцеление ран»! Трупная инфекция полностью очищена.');
  renderAllTabs();
}
function sellOldFriendToTemple() {
  let foundInHand = hero.equipped && hero.equipped.mainHand && (hero.equipped.mainHand.isOldFriend || /старый друг/i.test(hero.equipped.mainHand.name));
  let bagIdx = (hero.bag || new Array()).findIndex(x => x.isOldFriend || /старый друг/i.test(x.name));
  if (!foundInHand && bagIdx === -1) return alert('У вас нет очищенного меча «Старый друг».');
  if (!confirm('Передать реликвию «Старый друг» обратно в Храм за 65 з. и +15 репутации?')) return;
  if (foundInHand) hero.equipped.mainHand = null;
  else hero.bag.splice(bagIdx, 1);
  hero.gold += 65;
  hero.rep = (hero.rep || 0) + 15;
  alert('⛪ Жрец со слезами принимает клинок паладина: «С нами бог... Пусть эта реликвия покоится под сводами Храма». Получено +65 з. и +15 репутации!');
  saveAll();
  renderAllTabs();
}
function openCitySub(subId) {
  if (subId === 'cityMarket' || subId === 'market') return openTradeModal();
  ['cityForge', 'cityTemple', 'cityMarket'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.style.display = (id === subId && el.style.display === 'none') ? 'block' : 'none';
  });
  renderAllTabs();
}
function openGuildHub() {
  document.getElementById('topBadge').innerText = 'Гильдия «Щит Аргуса»';
  if (!marketMercs.length) refreshMercs();
  ensureQuestBoard();
  renderAllTabs();
  const tc = document.getElementById('tavernChat');
  if (tc && !tc.innerHTML.trim()) {
    addChatMsg('npc', 'Гаррет протирает кружку: «Добро пожаловать в "Щит Аргуса". На доске висят контракты, а за дверью таверны — улицы города с кузней, Храмом и рынком».');
  }
}
function switchTab(tabId, el) {
  ['tabHero', 'tabInv', 'tabGuild', 'tabCity'].forEach(id => {
    const t = document.getElementById(id);
    if (t) t.classList.remove('active');
  });
  const target = document.getElementById(tabId);
  if (target) target.classList.add('active');
  document.querySelectorAll('.nav-tab').forEach(t => t.classList.remove('active'));
  if (el) el.classList.add('active');
  if (worldState) {
    worldState.currentScreen = 'guildHub';
    worldState.currentTab = tabId;
  }
  renderAllTabs();
}
function claimAdDmgBuff() {
  showRewardedBonus('dmg_buff', () => {
    activateDamageBuff10Min();
    alert('🔥 Боевой азарт активирован! Все бойцы отряда наносят +10% урона (мин. +1) в течение 10 минут!');
  });
}

function claimAdTavernRest() {
  if (worldState.adRestDay === hero.day) return alert('Бесплатный ночлег за байку уже использован сегодня!');
  showRewardedBonus('tavern_rest', () => {
    worldState.adRestDay = hero.day;
    hero.hp = hero.maxHp;
    hero.spellSlots = hero.spellSlotsMax || 0;
    (hero.party || []).forEach(p => { p.hp = p.maxHp; });
    if (typeof playSfx === 'function') playSfx('heal');
    alert('🛏️ Гаррет выделил тёплую комнату! Весь отряд полностью восстановил здоровье.');
  });
}

function claimAdTravelPack() {
  if (worldState.adPackDay === hero.day) return alert('Походный набор гильдии уже получен сегодня!');
  showRewardedBonus('travel_pack', () => {
    worldState.adPackDay = hero.day;
    const addBag = (it) => {
      const ex = hero.bag.find(x => x.name === it.name);
      if (ex) ex.count = (ex.count || 1) + 1; else hero.bag.push(it);
    };
    addBag({ name: 'Дорожный паёк (1 шт.)', type: 'food', val: 45, count: 1, cost: 3 });
    addBag({ name: 'Бурдюк с водой (1 шт.)', type: 'water', val: 55, count: 1, cost: 2 });
    addBag({ name: 'Факел (1 шт.)', type: 'torch', count: 1, cost: 2 });
    if (typeof playSfx === 'function') playSfx('coin');
    alert('🎒 Интендант выдал походный набор: Дорожный паёк, Бурдюк с водой и Факел!');
  });
}
function renderAllTabs() {
  if (!hero) return;
  if (typeof renderCityAcademy === 'function') renderCityAcademy(); 
  const rObj = getRankObj(hero.rep || 0);
  const nextR = GUILD_RANKS[getRankIndex(hero.rep || 0) + 1];
  const timeStr = TIMES_OF_DAY[worldState.timeSlot || 0];
  const infShort = hero.infection ? (' | 🤢 Инф: ' + hero.infection.daysLeft + 'д.') : '';
  document.getElementById('topResources').innerText = 'День ' + hero.day + ' (' + timeStr + ') | HP: ' + hero.hp + '/' + hero.maxHp + ' | ' + hero.gold + ' з.' + infShort;
  document.getElementById('heroHeaderName').innerText = (hero.raceIcon || '') + ' ' + hero.name + ' (' + hero.race + ' • ' + hero.cls + ')';
  document.getElementById('heroRankBadge').innerText = 'Ранг: ' + rObj.name + ' (' + (hero.rep || 0) + (nextR ? '/' + nextR.minRep : '') + ')';
  document.getElementById('heroSchoolBadge').innerText = hero.school ? ('Путь / Школа: ' + hero.school) : '';
  document.getElementById('boardRankLabel').innerText = rObj.name;
  const infBox = document.getElementById('infectionAlertBox');
  if (infBox) {
    if (hero.infection) {
      const penaltyTxt = hero.infection.part === 'руку' ? 'атаки идут с помехой (2d20)' : '-1 макс. ОД в бою';
      infBox.innerHTML = '<div class="stat-line debuff" style="margin-top:6px;">🤢 <b>Заражение крови (укус в ' + hero.infection.part + '):</b> ' + penaltyTxt + '. Осталось жить: <b>' + hero.infection.daysLeft + ' дн.</b> (Срочно обратитесь в Храм города!)</div>';
    } else infBox.innerHTML = '';
  }
  const sc = document.getElementById('statsContainer'); sc.innerHTML = '';
  Object.entries(hero.stats).forEach(r => {
    const d = document.createElement('div'); d.className = 'stat-row';
    d.innerHTML = '<span>' + r[0] + '</span><b>' + r[1] + '</b>';
    sc.appendChild(d);
  });
  const skBox = document.getElementById('heroSkillsBox'); skBox.innerHTML = '';
  (hero.skills || []).forEach(sk => {
    const d = document.createElement('div'); d.className = 'stat-line buff';
    const star = sk.custom ? '⭐ ' : '';
    const xpTxt = ' (Опыт: ' + (sk.xp || 0) + '/' + (sk.lvl * 3) + ')';
    d.innerHTML = '<b>' + star + sk.name + ' — Ур. ' + sk.lvl + '</b>' + xpTxt + ' — ' + sk.desc;
    skBox.appendChild(d);
  });
  const psBox = document.getElementById('passiveSkillsBox');
  if (psBox) {
    psBox.innerHTML = '';
    (hero.passives || []).forEach(p => {
      const d = document.createElement('div');
      d.className = 'stat-row';
      const lvlTxt = 'Ур. ' + p.lvl + ' (' + (p.xp || 0) + '/' + (p.lvl * 4) + ')';
      d.innerHTML = '<div><b>' + p.name + '</b> — ' + p.desc + '</div><b>' + lvlTxt + '</b>';
      psBox.appendChild(d);
    });
  }
  const ms = document.getElementById('modifiersSummary'); ms.innerHTML = '';
  hero.states.forEach(s => {
    const d = document.createElement('div'); d.className = 'stat-line ' + s.type;
    d.innerText = s.text; ms.appendChild(d);
  });
  document.getElementById('portraitBox').innerText = hero.portrait;
  const allSlots = ['head', 'necklace', 'cloak', 'chest', 'pants', 'boots', 'mainHand', 'offHand', 'gloves', 'belt', 'strap', 'ring1', 'ring2'];
  if (!hero.equipped) hero.equipped = {};
  if (hero.equipped.legs && !hero.equipped.boots) { hero.equipped.boots = hero.equipped.legs; delete hero.equipped.legs; }
  if (hero.equipped.acc && !hero.equipped.necklace) { hero.equipped.necklace = hero.equipped.acc; delete hero.equipped.acc; }
  allSlots.forEach(s => { if (hero.equipped[s] === undefined) hero.equipped[s] = null; });

  const imgMap = { 'Воин': 'images/warrior.png', 'Следопыт': 'images/ranger.png', 'Маг': 'images/mage.png', 'Ремесленник': 'images/craftsman.png' };
  const boxImg = document.getElementById('dollCenterImg');
  if (boxImg) {
    boxImg.innerHTML = '';
    const imgEl = document.createElement('img');
    imgEl.src = imgMap[hero.cls] || 'images/warrior.png';
    boxImg.appendChild(imgEl);
  }

  allSlots.forEach(slot => {
    const it = hero.equipped[slot];
    const box = document.getElementById('slot-' + slot);
    const val = document.getElementById('val-' + slot);
    if (!box || !val) return;
    if (it) {
      box.classList.add('filled');
      val.innerText = it.name + (it.sharp ? ' +' + it.sharp : '');
      box.title = it.name + (it.desc ? (' — ' + it.desc) : '');
    } else {
      box.classList.remove('filled');
      val.innerText = '—';
      box.title = 'Пустой слот';
    }
  });

    const dollStatBox = document.getElementById('dollLiveStats');
  if (dollStatBox) {
    const acTotal = typeof getHeroAc === 'function' ? getHeroAc().total : (10 + (hero.stats['Ловкость'] || 0));
    const wpn = hero.equipped.mainHand;
    const curDie = wpn ? ((wpn.twoHandDice && !hero.equipped.offHand) ? wpn.twoHandDice : (wpn.dice || 6)) : 2;
    const dCnt = (wpn && wpn.diceCount) ? wpn.diceCount : 1;
    const wpnTxt = wpn ? (dCnt + 'к' + curDie + '+' + ((wpn.range > 1 ? hero.stats['Ловкость'] : hero.stats['Сила']) || 0)) : '1к2 (Кулак)';   
    dollStatBox.innerHTML = '🛡️ КД: <b style="color:#f0c850;">' + acTotal + '</b> ⚔️ Урон: <b style="color:#6ee7a8;">' + wpnTxt + '</b>';
  }
  const inv = document.getElementById('invList'); inv.innerHTML = '';
  hero.bag.forEach((it, i) => {
    const row = document.createElement('div'); row.className = 'inv-item';
    row.innerHTML = '<span>' + it.name + (it.count > 1 ? ' (x' + it.count + ')' : '') + '</span>';
    const b = document.createElement('button'); b.className = 'btn'; b.style.padding = '4px 8px'; b.style.fontSize = '11px';
    if (it.slot) {
      b.innerText = 'Надеть';
      b.onclick = () => {
        let targetSlot = it.slot;
        if (targetSlot === 'legs') targetSlot = 'boots';
        if (targetSlot === 'acc') targetSlot = 'necklace';
        if (targetSlot === 'mainHand' && (it.wpnType === 'twoHand' || it.wpnType === 'bow') && hero.equipped.offHand) {
          hero.bag.push(hero.equipped.offHand);
          hero.equipped.offHand = null;
        }
        if (targetSlot === 'offHand' && hero.equipped.mainHand && (hero.equipped.mainHand.wpnType === 'twoHand' || hero.equipped.mainHand.wpnType === 'bow')) {
          return alert('Сначала уберите двуручное оружие или лук из правой руки!');
        }
        if (targetSlot === 'ring') {
          targetSlot = !hero.equipped.ring1 ? 'ring1' : (!hero.equipped.ring2 ? 'ring2' : 'ring1');
        }
        if (hero.equipped[targetSlot]) hero.bag.push(hero.equipped[targetSlot]);
        hero.equipped[targetSlot] = it;
        hero.bag.splice(i, 1);
        renderAllTabs();
      };
        } else if (it.type === 'scroll') {
        b.className = 'btn btn-gold';
        b.innerText = '📖 Изучить';
        b.onclick = () => learnSpellFromScroll(i);
    } else if (it.type === 'potion') {
      b.innerText = 'Выпить';
      b.onclick = () => {
        const heal = it.name.includes('10') ? 10 : 6;
        hero.hp = Math.min(hero.maxHp, hero.hp + heal);
        if (it.count > 1) it.count--; else hero.bag.splice(i, 1);
        renderAllTabs();
      };
    } else if (it.type === 'holy_water') {
      b.innerText = 'Освятить оружие';
      b.onclick = () => {
        if (typeof cleanseRustyFriendItem === 'function' && cleanseRustyFriendItem()) {
          if (it.count > 1) it.count--; else hero.bag.splice(i, 1);
          alert('✨ Вы пролили Святую воду на клинок! Ржавчина и злая аура исчезли — перед вами «Старый друг» (2к6) с гравировкой «С нами бог»!');
          renderAllTabs();
        } else {
          alert('Святую воду можно пролить на проклятый предмет (или использовать против нежити).');
        }
      };
    } else if (it.type === 'food' || it.type === 'water') {
      b.innerText = 'Употребить';
      b.onclick = () => consumeProvisions(it.type);
    } else {
      b.innerText = 'Выбросить';
      b.onclick = () => {
        if (it.count > 1) it.count--; else hero.bag.splice(i, 1);
        renderAllTabs();
      };
    }
    row.appendChild(b); inv.appendChild(row);
  });

  const crList = document.getElementById('craftRecipesList');
  if (crList) {
    crList.innerHTML = '';
    CRAFT_RECIPES.filter(r => !r.hiddenByDefault || unlockedRecipes.includes(r.id)).forEach(rec => {
      const row = document.createElement('div'); row.className = 'inv-item';
      const req = 'Нужно: ' + rec.needMat + ' (x' + rec.needCount + ') + ' + rec.goldCost + ' з. (' + rec.days + ' дн.)';
      row.innerHTML = '<div><b>' + rec.name + '</b> — ' + req + '</div>';
      const b = document.createElement('button');
      b.className = 'btn btn-gold'; b.style.padding = '5px 8px'; b.style.fontSize = '11px';
      b.innerText = 'Заказать'; b.onclick = () => orderForgeItem(rec.id);
      row.appendChild(b); crList.appendChild(row);
    });
  }
  
   const tBox = document.getElementById('templeStatusBox');
  if (tBox) {
    let templeHtml = '';
    if (hero.infection) {
      const part = hero.infection.part;
      const days = hero.infection.daysLeft;
      templeHtml += '<div>🤢 Заражение (' + part + '), жить: ' + days + ' дн. <button class="btn btn-green" onclick="cureInfectionAtTemple()">Исцеление (12 з.)</button></div>';
    } else {
      templeHtml += '<div>✨ Ваша кровь чиста. Жрицы благословляют ваш путь.</div>';
    }
    const hasCursed = (hero.equipped && hero.equipped.mainHand && hero.equipped.mainHand.isRustyFriend) ||
      (hero.bag || new Array()).some(x => x.isRustyFriend || /ржавый друг/i.test(x.name));
    const hasOldFriend = (hero.equipped && hero.equipped.mainHand && (hero.equipped.mainHand.isOldFriend || /старый друг/i.test(hero.equipped.mainHand.name))) ||
      (hero.bag || new Array()).some(x => x.isOldFriend || /старый друг/i.test(x.name));
    if (hasCursed) {
      templeHtml += '<div style="margin-top:8px; padding-top:8px; border-top:1px solid #2e3446;">🕯️ Жрец хмурится, глядя на ваш ржавый двуручник: «От него веет скверной... Пролейте на него Святую воду».</div>';
    }
    if (hasOldFriend) {
      templeHtml += '<div style="margin-top:8px; padding-top:8px; border-top:1px solid #8f6810; color:#f0c850;">⚔️ Жрец замирает, увидев гравировку <b>«С нами бог»</b>: «Это же клинок нашего павшего паладина! Храм готов выкупить реликвию за <b>65 з.</b>» <button class="btn btn-gold" style="margin-top:4px;" onclick="sellOldFriendToTemple()">Передать меч Храму (+65 з.)</button></div>';
    }
    tBox.innerHTML = templeHtml;
  }
    renderMercBoard(); renderPartyUI();
  const aqBox = document.getElementById('activeQuestBox');
  if (!activeQuest) aqBox.innerHTML = 'Нет взятого контракта.';
  else {
    const done = activeQuest.currentKills >= activeQuest.targetKills;
    aqBox.innerHTML = '<div style="color:#f0c850;font-weight:bold;">' + activeQuest.title + '</div>' +
      '<div style="margin:4px 0;">Цель: <b>' + activeQuest.zoneName + '</b> | Прогресс: <b>' + activeQuest.currentKills + '/' + activeQuest.targetKills + '</b></div>' +
      (done ? '<button class="btn btn-green" style="width:100%;margin-top:6px;" onclick="turnInCompletedContract()">Сдать контракт!</button>' : '<span style="font-size:11px;color:#6ee7a8;">Выйдите за ворота города!</span>');
  }
  const ql = document.getElementById('questsList'); ql.innerHTML = '';
  questBoard.forEach(q => {
    const c = document.createElement('div'); c.className = 'card'; c.style.marginBottom = '8px';
    c.innerHTML = '<b>' + q.title + '</b> <span class="badge" style="float:right;">' + q.rewardGold + ' з.</span><p style="font-size:12px; color:#9aa2b8; margin:6px 0;">' + q.desc + '</p>';
    const b = document.createElement('button'); b.className = 'btn btn-gold'; b.style.width = '100%'; b.innerText = 'Взять контракт';
    b.onclick = () => acceptContract(q.id);
    c.appendChild(b); ql.appendChild(c);
  });
  saveAll();
}
function unequipSlot(slot) {
  if (hero.equipped[slot]) { 
hero.bag.push(hero.equipped[slot]); hero.equipped[slot] = null; renderAllTabs(); }
}

function sharpenWeapon() {
  const w = hero.equipped.mainHand;
  if (!w) return alert('Возьмите оружие в руку!');
  if (hero.gold < 4) return alert('Нужно 4 з.!');
  hero.gold -= 4; w.sharp = (w.sharp || 0) + 1; w.dmg = (w.dmg || 3) + 1; renderAllTabs();
}
function useBandage() {
  const idx = hero.bag.findIndex(it => it.type === 'bandage' && it.count > 0);
  if (idx === -1) return alert('Нет бинтов!');
  const healBonus = getPassiveLevel('firstAid');
  hero.hp = Math.min(hero.maxHp, hero.hp + 4 + healBonus);
  hero.bag[idx].count--; if (hero.bag[idx].count <= 0) hero.bag.splice(idx, 1);
gainPassiveXp('firstAid', 1);
  renderAllTabs();
}
function refreshMercs() {
  marketMercs = [];
  CLASSES.forEach((c, idx) => {
    const names = MERC_NAMES[c.name] || ['Роланд', 'Гаррик', 'Лира', 'Бром'];
    const name = names[Math.floor(Math.random() * names.length)];
    const schList = (typeof CLASS_SCHOOLS !== 'undefined' && CLASS_SCHOOLS[c.id]) ? CLASS_SCHOOLS[c.id] : [];
    const sc = schList.length ? schList[Math.floor(Math.random() * schList.length)] : null;
    const rawSkills = sc ? sc.skills : (c.poolSkills || []);
    const activeSkills = rawSkills.filter(s => !s.isPassive);
    const sk = activeSkills.length ? activeSkills[Math.floor(Math.random() * activeSkills.length)] : { name: 'Удар клинком', range: 1, dice: 6 };
    const skLvl = 1 + Math.floor(Math.random() * 2);
    const baseHp = 9 + (c.hpBonus || 0);
    marketMercs.push({
      id: 'm_' + idx + '_' + Date.now(),
      name: name,
      cls: c.name,
      clsId: c.id,
      icon: c.icon,
      school: sc ? sc.name : '',
      hp: baseHp,
      maxHp: baseHp,
      cost: 4 + skLvl * 2,
      skill: sk.name,
      skillDesc: sk.desc || '',
      skillLvl: skLvl,
      range: sk.range || 1,
      dmg: sk.dice || 4,
      heal: sk.healDice || 0,
      cdMax: sk.cdMax || 2,
      cd: 0
    });
  });
  renderMercBoard();
}
function renderMercBoard() {
  const box = document.getElementById('mercList');
  const cnt = document.getElementById('tavernPartyCount');
  if (!box || !hero) return;
  const partyArr = hero.party || new Array();
  if (cnt) cnt.innerText = 1 + partyArr.length;
  box.innerHTML = '';
  marketMercs.forEach(m => {
    const hired = partyArr.some(p => p.name === m.name);
    const row = document.createElement('div');
    row.className = 'inv-item';
    const info = m.icon + ' ' + m.name + ' (' + m.cls + ') — ' + m.cost + ' з. | Приём: ' + m.skill + ' Ур.' + m.skillLvl;
    row.innerHTML = '<div><b>' + info + '</b></div>';
    const b = document.createElement('button');
    b.className = 'btn ' + (hired ? '' : 'btn-gold');
    b.style.padding = '5px 8px';
    b.style.fontSize = '11px';
    b.innerText = hired ? 'В отряде' : 'Нанять';
    b.disabled = hired || partyArr.length >= 3;
    b.onclick = () => {
      if (hero.gold < m.cost) return alert('Нужно ' + m.cost + ' з.');
      hero.gold -= m.cost;
      hero.party.push(Object.assign({}, m, { maxHp: m.hp, cd: 0 }));
      renderAllTabs();
    };
    row.appendChild(b);
    box.appendChild(row);
  });
}
function renderPartyUI() {
  const cnt = document.getElementById('partyCount');
  const pl = document.getElementById('partyList');
  if (!cnt || !pl) return;
  const partyArr = hero.party || new Array();
  cnt.innerText = 1 + partyArr.length;
  pl.innerHTML = '';
  const me = document.createElement('span');
  me.className = 'party-chip';
  me.innerHTML = '<b>' + hero.name + '</b> (' + hero.race + ')';
  pl.appendChild(me);
  partyArr.forEach((p, idx) => {
    const ch = document.createElement('span');
    ch.className = 'party-chip';
    ch.innerHTML = '<b>' + p.name + '</b> (' + p.cls + ') <span style="color:#f28b8b;cursor:pointer;" onclick="hero.party.splice(' + idx + ',1);renderAllTabs()">×</span>';
    pl.appendChild(ch);
  });
}
function addChatMsg(cls, text) {
  const box = document.getElementById('tavernChat');
  if (!box) return;
  const d = document.createElement('div');
  d.className = 'msg ' + cls;
  d.innerText = text;
  box.appendChild(d);
  box.scrollTop = box.scrollHeight;
  if (cls === 'npc') speakText('npc', text);
}
async function sendTavernMsg() {
  const inp = document.getElementById('tavernInput');
  const v = inp.value.trim();
  if (!v) return;
  inp.value = '';
  addChatMsg('me', v);
  const reply = await callLiveMaster('tavern', v);
  addChatMsg('npc', reply);
}
const worldMapImg = new Image();
worldMapImg.src = 'images/map.png';
worldMapImg.onload = () => {
  const sw = document.getElementById('screenWorld');
  if (sw && sw.classList.contains('active')) drawWorldCanvas();
};

function toggleMasterTravelMode() {
  worldState.masterTravelMode = worldState.masterTravelMode === false ? true : false;
  saveAll();
  updateWorldUI();
  const isOn = worldState.masterTravelMode !== false;
  addWorldLog('sys', isOn
    ? '🎭 Режим ИИ-Мастера ВКЛ: Мастер описывает окружение и предлагает варианты действий.'
    : '🗺️ Режим ИИ-Мастера ВЫКЛ: нажимайте в любую точку на карте для свободного перехода.');
  if (isOn) {
    triggerMasterWorldScene('Оглядеться вокруг: что сейчас происходит рядом с отрядом? Предложи 3-4 варианта действий.');
  } else {
    const log = document.getElementById('worldLog');
    const old = log && log.querySelector('.world-choices-box');
    if (old) old.remove();
  }
}

async function enterOpenWorld() {
  if (hero.hp <= 0) return alert('Вы слишком тяжело ранены (0 HP)! Отдохните в таверне.');
  if (worldState.masterTravelMode === undefined) worldState.masterTravelMode = true;
  openMenuSub('screenWorld');
  document.getElementById('topBadge').innerText = 'Путешествие: Пограничье';
  updateWorldUI();
  drawWorldCanvas();
  const log = document.getElementById('worldLog');
  if (log && !log.innerHTML.trim()) {
    if (worldState.masterTravelMode !== false) {
      await triggerMasterWorldScene('Отряд вышел за тяжёлые дубовые ворота города Аргус. Опиши, что видно вокруг на тракте, в лесу и у ближайших земель, и предложи 4 варианта действий.');
    } else {
      addWorldLog('sys', 'Вы вышли за городские ворота Южного Пограничья. Нажмите в любую точку карты для перехода.');
    }
  }
}

function getNearestMapNode(px, py) {
  let best = null, bestDist = 999;
  MAP_NODES.forEach(n => {
    const d = Math.hypot(n.x - px, n.y - py);
    if (d < bestDist) { bestDist = d; best = n; }
  });
  return bestDist <= 9.5 ? best : null;
}

function toggleWorldLogExpand() {
  const sw = document.getElementById('screenWorld');
  if (!sw) return;
  sw.classList.toggle('log-expanded');
  updateWorldUI();
}
function updateWorldUI() {
  const timeStr = TIMES_OF_DAY[worldState.timeSlot || 0];
  const infShort = hero.infection ? (' | 🤢 Инф: ' + hero.infection.daysLeft + 'д.') : '';
  document.getElementById('topResources').innerText = 'День ' + hero.day + ' (' + timeStr + ') | HP: ' + hero.hp + '/' + hero.maxHp + ' | ' + hero.gold + ' з.' + infShort;
  const near = getNearestMapNode(worldState.px, worldState.py);
  document.getElementById('worldZoneTitle').innerText = near ? near.name : 'Дикие земли Пограничья';
  document.getElementById('btnEnterCity').style.display = (near && near.id === 'argus') ? 'inline-block' : 'none';
  const btnExp = document.getElementById('btnExploreNode');
  if (near && near.id !== 'argus') {
    btnExp.style.display = 'inline-block';
    btnExp.innerText = 'Войти в бой: ' + near.name;
  } else {
    btnExp.style.display = 'none';
  }
  ensureSurvivalStats();
  const isMasterOn = worldState.masterTravelMode !== false;
  const isExpanded = document.getElementById('screenWorld')?.classList.contains('log-expanded');
  const qTxt = activeQuest ? (activeQuest.currentKills + '/' + activeQuest.targetKills) : 'Нет';
  const foodColor = hero.food <= 20 ? '#ff6b6b' : hero.food <= 45 ? '#facc15' : '#6ee7a8';
  const waterColor = hero.water <= 20 ? '#ff6b6b' : hero.water <= 45 ? '#facc15' : '#38bdf8';
  const needSupplies = hero.food <= 30 || hero.water <= 30 || hero.hp < hero.maxHp * 0.6;
  document.getElementById('worldBars').innerHTML =
    '<span class="exp-pill">Время: <b>' + timeStr + '</b></span>' +
    '<span class="exp-pill" style="border-color:' + foodColor + '; color:' + foodColor + ';">🍖 Сытость: <b>' + hero.food + '%</b></span>' +
    '<span class="exp-pill" style="border-color:' + waterColor + '; color:' + waterColor + ';">💧 Вода: <b>' + hero.water + '%</b></span>' +
    '<span class="exp-pill">Контракт: <b>' + qTxt + '</b></span>' +
    '<button class="btn ' + (needSupplies ? 'btn-red' : 'btn-gold') + '" style="padding:4px 9px; font-size:11px; font-weight:bold;" onclick="openWorldBackpack()">🎒 Рюкзак' + (needSupplies ? ' (!)' : '') + '</button>' +
    '<button class="btn" style="padding:3px 8px; font-size:11px; margin-left:auto;" onclick="toggleWorldLogExpand()">' + (isExpanded ? '🗺️ Карта' : '📖 На весь экран') + '</button>' +
    '<button class="btn ' + (isMasterOn ? 'btn-gold' : '') + '" style="padding:3px 8px; font-size:11px;" onclick="toggleMasterTravelMode()">🎭 Мастер: ' + (isMasterOn ? 'ВКЛ' : 'ВЫКЛ') + '</button>';
}
function addWorldLog(cls, text) { 
  const log = document.getElementById('worldLog');
  if (!log) return;
  const d = document.createElement('div');
  d.className = 'msg ' + cls;
  const clean = text.replace(/\[[^\]]+\]/g, '').trim();
  d.innerText = clean;
  log.appendChild(d);
  log.scrollTop = log.scrollHeight;
  if (cls === 'gm') speakText('gm', clean);
}

function renderWorldChoiceButtons(choices) {
  const log = document.getElementById('worldLog');
  if (!log || !choices || !choices.length || worldState.masterTravelMode === false) return;
  const old = log.querySelector('.world-choices-box');
  if (old) old.remove();
  const box = document.createElement('div');
  box.className = 'world-choices-box';
  box.style.cssText = 'display:flex; flex-direction:column; gap:5px; margin:6px 0 4px 0;';
  choices.forEach(ch => {
    const b = document.createElement('button');
    b.className = 'btn btn-gold';
    b.style.cssText = 'text-align:left; font-size:12px; padding:7px 10px;';
    b.innerText = '➤ ' + ch;
    b.onclick = () => {
      box.remove();
      worldFreeAction(ch);
    };
    box.appendChild(b);
  });
  log.appendChild(box);
  log.scrollTop = log.scrollHeight;
}

function drawWorldCanvas() {
  const cvs = document.getElementById('worldCanvas');
  if (!cvs) return;
  const ctx = cvs.getContext('2d');
  const W = cvs.width, H = cvs.height;
  ctx.clearRect(0, 0, W, H);
  if (worldMapImg.complete && worldMapImg.naturalWidth > 0) ctx.drawImage(worldMapImg, 0, 0, W, H);
  else { ctx.fillStyle = '#2b2419'; ctx.fillRect(0, 0, W, H); }
  const isNight = (worldState.timeSlot || 0) === 3;
  ctx.save();
  ctx.fillStyle = isNight ? 'rgba(6, 9, 18, 0.72)' : 'rgba(10, 12, 18, 0.45)';
  ctx.fillRect(0, 0, W, H);
  ctx.globalCompositeOperation = 'destination-out';
  (worldState.fogCleared || new Array()).forEach(z => {
    const gx = (z.x / 100) * W, gy = (z.y / 100) * H, gr = (z.r / 100) * W;
    const grad = ctx.createRadialGradient(gx, gy, 10, gx, gy, gr);
    grad.addColorStop(0, 'rgba(0,0,0,1)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(gx, gy, gr, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.restore();
  MAP_NODES.forEach(node => {
    const nx = (node.x / 100) * W, ny = (node.y / 100) * H;
    const isTarget = activeQuest && activeQuest.zoneId === node.id;
    ctx.beginPath();
    ctx.arc(nx, ny, isTarget ? 7 : 5, 0, Math.PI * 2);
    ctx.fillStyle = node.id === 'argus' ? '#6ee7a8' : isTarget ? '#ff3b3b' : '#f0c850';
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = '#000';
    ctx.stroke();
    ctx.font = 'bold 10px sans-serif';
    ctx.textAlign = 'center';
    const label = node.name;
    const tw = ctx.measureText(label).width + 8;
    ctx.fillStyle = 'rgba(12, 14, 20, 0.85)';
    ctx.fillRect(nx - tw / 2, ny - 20, tw, 13);
    ctx.fillStyle = isTarget ? '#ff8585' : '#f0c850';
    ctx.fillText(label, nx, ny - 10);
  });
  const px = (worldState.px / 100) * W, py = (worldState.py / 100) * H;
  ctx.beginPath();
  ctx.arc(px, py, 11, 0, Math.PI * 2);
  ctx.fillStyle = '#141824';
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = '#f0c850';
  ctx.stroke();
  ctx.font = '13px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(hero.raceIcon || '🛡️', px, py + 4);
}
document.addEventListener('DOMContentLoaded', () => {
  const wCvs = document.getElementById('worldCanvas');
  if (!wCvs) return;
  wCvs.addEventListener('click', async e => {
    const rect = wCvs.getBoundingClientRect();
    const tx = Math.max(5, Math.min(95, ((e.clientX - rect.left) / rect.width) * 100));
    const ty = Math.max(5, Math.min(95, ((e.clientY - rect.top) / rect.height) * 100));
    const stepDist = Math.hypot(tx - worldState.px, ty - worldState.py);
    if (stepDist < 1.5) return;

    const maxStep = 9;
    const ratio = stepDist > maxStep ? (maxStep / stepDist) : 1;
    worldState.px = Math.round((worldState.px + (tx - worldState.px) * ratio) * 10) / 10;
    worldState.py = Math.round((worldState.py + (ty - worldState.py) * ratio) * 10) / 10;
    const scoutBonus = getPassiveLevel('scouting') * 2;
    const vision = (hero.darkVision ? 15 : 11) + scoutBonus;
    worldState.fogCleared.push({ x: worldState.px, y: worldState.py, r: vision });
    if (worldState.fogCleared.length > 50) worldState.fogCleared.shift();

    spendTravelProvisions();
    worldState.timeSlot = ((worldState.timeSlot || 0) + 1) % 4;
    if (worldState.timeSlot === 0) advanceGameDay(1);
    if (!hero) return;

    const near = getNearestMapNode(worldState.px, worldState.py);
    updateWorldUI(); drawWorldCanvas(); saveAll();

    if (worldState.masterTravelMode !== false) {
      const targetDesc = near ? ('Отряд подошёл к локации «' + near.name + '».') : 'Отряд продвинулся по карте в дикие земли Пограничья.';
      await triggerMasterWorldScene(targetDesc + ' Опиши окружение и предложи 4 варианта действий.');
    } else if (near) {
      addWorldLog('sys', 'Отряд прибыл в район: «' + near.name + '». ' + near.desc);
    } else {
      addWorldLog('sys', '👣 Отряд перешёл в новый квадрат Пограничья (' + TIMES_OF_DAY[worldState.timeSlot] + ').');
    }
  });
});

function returnToCityFromWorld() {
  openMenuSub('guildHub');
  switchTab('tabCity', document.getElementById('navTabCity'));
}

function exploreCurrentZone() {
  const near = getNearestMapNode(worldState.px, worldState.py);
  if (!near || near.id === 'argus') return;
  const isNight = (worldState.timeSlot || 0) === 3;
  startIsoBattle(near.biome, near.name + ' (Подступы)', isNight, 1, near.id);
}

function campRest() {
  const tIdx = hero.bag.findIndex(it => it.type === 'torch' && it.count > 0);
  if (tIdx === -1 && !hero.darkVision) return alert('Для безопасного привала нужен факел!');
  if (tIdx !== -1) { hero.bag[tIdx].count--; if (hero.bag[tIdx].count <= 0) hero.bag.splice(tIdx, 1); }
  hero.hp = Math.min(hero.maxHp, hero.hp + 3);
  (hero.party || new Array()).forEach(p => { if (p.hp > 0) p.hp = Math.min(p.maxHp, p.hp + 2); });
  worldState.timeSlot = ((worldState.timeSlot || 0) + 1) % 4;
  if (worldState.timeSlot === 0) advanceGameDay(1);
  if (!hero) return;
  updateWorldUI(); saveAll();
  addWorldLog('sys', 'Отряд разбил привал у костра: +3 HP, время сменилось на «' + TIMES_OF_DAY[worldState.timeSlot] + '».');
}

function sendWorldCustom() {
  const inp = document.getElementById('worldCustomInput');
  const v = inp.value.trim(); if (!v) return;
  inp.value = ''; worldFreeAction(v);
}

const ROAD_EVENTS_POOL = [
  {
    id: 'broken_cart',
    biomes: ['road', 'forest'],
    title: '🪵 Разбитая повозка у обочины',
    text: 'На краю тракта лежит опрокинутая телега с поломанным колесом. Вокруг разбросаны ящики, а в грязи видны свежие следы сапог и волочения.',
    options: [
      { label: '🔍 Осмотреть ящики (Восприятие)', stat: 'Восприятие', dc: 11, okTxt: 'Вы находите тайник под сиденьем: +9 з. и Дорожный паёк!', gold: 9, item: { name: 'Дорожный паёк (1 шт.)', type: 'food', val: 45, count: 1, cost: 3 }, failTxt: 'Едва вы наклонились к ящикам, из кустов выскочили мародёры!', ambush: 'road' },
      { label: '👣 Обойти стороной по лесу (Скрытность)', stat: 'Ловкость', dc: 10, okTxt: 'Вы тихо обходите опасное место и открываете тропу впереди.', reveal: 18, failTxt: 'Под ногой хрустнула ветка — засада заметила отряд!', ambush: 'road' }
    ]
  },
  {
    id: 'wounded_scout',
    biomes: ['road', 'forest', 'swamp'],
    title: '🩸 Раненый дозорный Аргуса',
    text: 'Под старой елью сидит окровавленный разведчик в плаще стражи, зажимая рваную рану на плече: «Волки... их целая стая у оврага...»',
    options: [
      { label: '🩹 Перевязать раны и помочь (Выносливость/Медицина)', stat: 'Выносливость', dc: 10, okTxt: 'Вы останавливаете кровь. Дозорный благодарит вас (+8 репутации) и отмечает на карте ближайшие тропы!', rep: 8, reveal: 22, failTxt: 'Рана глубока, но вы делитесь флягой воды и выводите бойца к тракту (+4 репутации).', repFail: 4 },
      { label: '⚔️ Выследить стаю по его указанию', ambush: 'forest' }
    ]
  },
  {
    id: 'herb_glade',
    biomes: ['forest', 'swamp'],
    title: '🌿 Поляна серебристого зверобоя',
    text: 'В низине между корнями вековых дубов растут редкие целебные травы с серебристыми листьями.',
    options: [
      { label: '🧪 Собрать и приготовить отвар (Интеллект)', stat: 'Интеллект', dc: 10, okTxt: 'Вы аккуратно собираете листья и готовите Зелье лечения (+6 HP)!', item: { name: 'Зелье лечения (+6 HP)', type: 'potion', count: 1, cost: 6 }, failTxt: 'Вы собрали лишь немного целебной травы, восстановив +2 HP в пути.', hp: 2 }
    ]
  },
  {
    id: 'old_shrine',
    biomes: ['road', 'forest', 'ruins'],
    title: '🗿 Заросший алтарь Матери-Земли',
    text: 'У развилки стоит древний каменный идол, поросший мхом. В чаше у подножия блестят старые монеты путников.',
    options: [
      { label: '🙏 Помолиться и оставить 2 з. в чаше', costGold: 2, okTxt: 'Тёплый ветер касается лиц отряда — силы восстанавливаются (+4 HP)!', hp: 4 },
      { label: '🔍 Изучить древние руны (Интеллект)', stat: 'Интеллект', dc: 12, okTxt: 'Руны указывают безопасные тропы по всему округу!', reveal: 25, failTxt: 'Символы слишком стёрты временем.' }
    ]
  },
  {
    id: 'ruins_crypt',
    biomes: ['ruins'],
    title: '🏛️ Обвалившийся склеп бастиона',
    text: 'Среди треснувших колонн виден спуск в полузасыпанный склеп. Тяжёлая каменная плита саркофага сдвинута, а по краям выбиты охранные руны.',
    options: [
      { label: '🔮 Обезвредить руны и вскрыть саркофаг (Интеллект)', stat: 'Интеллект', dc: 12, okTxt: 'Вы гасите охранную печать и забираете из ниши +14 з. и Древний костяной амулет!', gold: 14, item: { name: 'Древний костяной амулет', type: 'material', count: 1, cost: 4 }, failTxt: 'Руна вспыхивает ледяным огнём (-3 HP), а из темноты поднимаются стражи склепа!', hp: -3, ambush: 'ruins' },
      { label: '💪 Сдвинуть каменную крышку силой (Сила)', stat: 'Сила', dc: 13, okTxt: 'С глухим скрежетом плита отъезжает: внутри лежат +16 з. и старый кошель!', gold: 16, failTxt: 'Крышка срывается, а на шум сбегаются обитатели руин!', ambush: 'ruins' }
    ]
  },
  {
    id: 'ruins_ritual',
    biomes: ['ruins'],
    title: '🕯️ Остывший ритуальный круг',
    text: 'На каменном полу разрушенного зала мелом и пеплом начерчена пентаграмма. Вокруг валяются оплавленные чёрные свечи и брошенные вещи сектантов.',
    options: [
      { label: '👁️ Обыскать алтарь и тайники (Восприятие)', stat: 'Восприятие',


dc: 11, okTxt: 'Под алтарным камнем вы находите трофейный флакон Святой воды и +10 з.!', gold: 10, item: { name: 'Святая вода', type: 'holy_water', count: 1, cost: 8, desc: 'Освящённая вода Храма. Снимает злую ауру с проклятого оружия и жжёт нежить.' }, failTxt: 'Из теней за колоннами выходят фанатики, вернувшиеся завершить обряд!', ambush: 'ruins' },
      { label: '👣 Тихо покинуть зал (Ловкость)', stat: 'Ловкость', dc: 10, okTxt: 'Вы бесшумно уходите из зала и находите безопасный проход вглубь руин.', reveal: 20, failTxt: 'Осколок плиты гремит под сапогом — на звук бросается нежить!', ambush: 'ruins' }
    ]
  },
  {
    id: 'ruins_armory',
    biomes: ['ruins'],
    title: '⚔️ Засыпанная оружейная ниша',
    text: 'Под обрушившимся сводом бывшей караульной виднеются остатки оружейной стойки и блеск закалённой стали под грудой щебня.',
    options: [
      { label: '🤸 Аккуратно вытянуть снаряжение из-под завала (Ловкость)', stat: 'Ловкость', dc: 11, okTxt: 'Вы ловко извлекаете Пластины закалённой стали и +8 з., не потревожив камни!', gold: 8, item: { name: 'Пластины закалённой стали', type: 'material', count: 1, cost: 14 }, failTxt: 'Камни осыпаются (-2 HP), но вы успеваете отскочить в сторону.', hp: -2 }
    ]
  },
  {
    id: 'swamp_mire',
    biomes: ['swamp'],
    title: '🫧 Трясина с блуждающими огнями',
    text: 'Над чёрной жижей трясины пляшут бледные болотные огоньки. В десяти шагах от тропы из тины торчит окованный край старого купеческого сундука.',
    options: [
      { label: '🤸 Перепрыгнуть по кочкам к сундуку (Ловкость)', stat: 'Ловкость', dc: 12, okTxt: 'Вы ловко добираетесь до сундука и достаёте +14 з.!', gold: 14, failTxt: 'Нога соскальзывает в ледяную жижу (-3 HP), а на плеск приплывают болотные твари!', hp: -3, ambush: 'swamp' },
      { label: '👁️ Отыскать безопасную гать (Восприятие)', stat: 'Восприятие', dc: 10, okTxt: 'Вы находите старый настил из брёвен и открываете безопасный путь через топи.', reveal: 22, failTxt: 'Туман сбивает с толку — из камышей бросается хищник!', ambush: 'swamp' }
    ]
  },
  {
    id: 'swamp_hut',
    biomes: ['swamp'],
    title: '🏚️ Покосившаяся хижина на сваях',
    text: 'Среди гнилых кипарисов стоит заброшенная хижина болотного знахаря. Дверь сорвана с петель, внутри видны полки со склянками и сушёными кореньями.',
    options: [
      { label: '🧪 Осмотреть алхимический стол (Интеллект)', stat: 'Интеллект', dc: 11, okTxt: 'Вы находите уцелевший Большой эликсир жизни (+10 HP) и +6 з.!', gold: 6, item: { name: 'Большой эликсир жизни (+10 HP)', type: 'potion', count: 1, cost: 12 }, failTxt: 'Одна из склянок лопается с едким дымом (-2 HP)!', hp: -2 },
      { label: '🔍 Проверить подпол хижины (Восприятие)', stat: 'Восприятие', dc: 11, okTxt: 'В тайнике под половицей лежат Вонючая бомба и +8 з.!', gold: 8, item: { name: 'Вонючая бомба', type: 'stink', count: 1, cost: 5 }, failTxt: 'Под полом гнездились гигантские пиявки и упыри!', ambush: 'swamp' }
    ]
  },
  {
    id: 'swamp_boats',
    biomes: ['swamp'],
    title: '🦴 Кладбище старых лодок в камышах',
    text: 'У заросшей протоки лежат полузатопленные просмолённые лодки. Под перевёрнутым днищем одной из них виден кожаный тюк.',
    options: [
      { label: '💪 Приподнять тяжёлый остов лодки (Сила)', stat: 'Сила', dc: 12, okTxt: 'Вы вытаскиваете тюк контрабандистов: +12 з. и Бинты!', gold: 12, item: { name: 'Бинты (1 шт.)', type: 'bandage', count: 1, cost: 3 }, failTxt: 'Гнилые доски трещат, привлекая аллигатора из заводи!', ambush: 'swamp' }
    ]
  },
  {
    id: 'cave_crystals',
    biomes: ['cave'],
    title: '💎 Жила светящихся кристаллов',
    text: 'В своде бокового грота мерцают голубоватые кристаллы, освещая выход стальной руды в скальной породе.',
    options: [
      { label: '⛏️ Выбить руду и кристаллы (Сила)', stat: 'Сила', dc: 12, okTxt: 'Вы откалываете Пластины закалённой стали и находите +11 з.!', gold: 11, item: { name: 'Пластины закалённой стали', type: 'material', count: 1, cost: 14 }, failTxt: 'От удара со свода сыплются камни (-3 HP), а эхо будит обитателей пещеры!', hp: -3, ambush: 'cave' },
      { label: '👁️ Осмотреть трещины в своде (Восприятие)', stat: 'Восприятие', dc: 10, okTxt: 'Вы замечаете сквозной лаз и открываете карту подземелий вокруг.', reveal: 22, failTxt: 'В темноте за камнями раздаётся тяжёлое сопение!', ambush: 'cave' }
    ]
  },
  {
    id: 'cave_webs',
    biomes: ['cave'],
    title: '🕸️ Коконы в гигантской паутине',
    text: 'Узкий проход перетянут липкими нитями толщиной в палец. В глубине кокона поблёскивает кошель прежнего путника.',
    options: [
      { label: '🗡️ Аккуратно срезать трофеи, не дёргая нити (Ловкость)', stat: 'Ловкость', dc: 12, okTxt: 'Вы бесшумно срезаете Прочную паутину и забираете +13 з.!', gold: 13, item: { name: 'Прочная паутина', type: 'material', count: 1, cost: 3 }, failTxt: 'Паутина вибрирует — из расщелины сверху спускается гигантский паук!', ambush: 'cave' }
    ]
  },
  {
    id: 'cave_spring',
    biomes: ['cave'],
    title: '🪨 Подземный родник и узкий лаз',
    text: 'Из расщелины бьёт ледяной чистый ключ, а рядом за валуном виден узкий проход в древнюю каверну.',
    options: [
      { label: '💧 Напиться ключевой воды и умыться', okTxt:


'Ледяная вода снимает усталость: +4 HP и полная свежесть!', hp: 4 },
      { label: '🤸 Протиснуться в тайную каверну (Ловкость)', stat: 'Ловкость', dc: 13, okTxt: 'В древней нише вы находите Осколок рунного ядра и +15 з.!', gold: 15, item: { name: 'Осколок рунного ядра', type: 'material', count: 1, cost: 12 }, failTxt: 'Вы застреваете на миг, а из глубины пещеры выходит страж!', ambush: 'cave' }
    ]
  },
  {
    id: 'forest_den',
    biomes: ['forest'],
    title: '🐾 Разорённое логово в буреломе',
    text: 'Под вывороченными корнями огромной сосны виднеется старое звериное логово. Вокруг разбросаны обглоданные кости и обрывки охотничьего плаща.',
    options: [
      { label: '👁️ Обыскать логово и следы вокруг (Восприятие)', stat: 'Восприятие', dc: 11, okTxt: 'Вы находите целую Волчью шкуру и +8 з. из остатков сумы охотника!', gold: 8, item: { name: 'Волчья шкура', type: 'material', count: 1, cost: 3 }, failTxt: 'Хозяева логова вернулись с охоты — стая окружает отряд!', ambush: 'forest' }
    ]
  },
  {
    id: 'forest_oak',
    biomes: ['forest'],
    title: '🌲 Древний дуб с зарубками следопытов',
    text: 'На коре векового дуба вырезаны тайные знаки гильдии разведчиков, указывающие на потайные тропы в чаще.',
    options: [
      { label: '🧭 Расшифровать лесные знаки (Интеллект)', stat: 'Интеллект', dc: 10, okTxt: 'Вы читаете метки следопытов и наносите на карту все окрестные просеки!', reveal: 26, failTxt: 'Кора слишком заросла мхом, но вы находите под корнями забытый Факел.', item: { name: 'Факел (1 шт.)', type: 'torch', count: 1, cost: 2 } }
    ]
  },
  {
    id: 'forest_mushrooms',
    biomes: ['forest'],
    title: '🍄 Ведьмин круг светящихся грибов',
    text: 'На глухой лесной поляне ровным кольцом растут бледно-голубые грибы, источающие сладковатый пряный аромат.',
    options: [
      { label: '🌿 Собрать редкие шляпки для отвара (Интеллект)', stat: 'Интеллект', dc: 11, okTxt: 'Вы готовите целебную настойку: Зелье лечения (+6 HP)!', item: { name: 'Зелье лечения (+6 HP)', type: 'potion', count: 1, cost: 6 }, failTxt: 'Споры вызывают лёгкое головокружение (-2 HP), лучше уйти с поляны.', hp: -2 },
      { label: '👣 Обойти круг стороной (Ловкость)', stat: 'Ловкость', dc: 9, okTxt: 'Вы благополучно минуете странную поляну и продолжаете путь.', reveal: 15, failTxt: 'В чаще за кругом мелькают тени гоблинов-разведчиков!', ambush: 'forest' }
    ]
  },
  {
    id: 'ruins_well',
    biomes: ['ruins'],
    title: '🕳️ Шепчущий колодец душ',
    text: 'В центре внутреннего двора руин стоит глубокий колодец из чёрного базальта. Из темноты снизу доносится едва слышный шёпот на забытом наречии.',
    options: [
      { label: '🙏 Бросить 3 з. и прочесть молитву Матери-Земле', costGold: 3, okTxt: 'Шёпот стихает, колодец озаряется мягким светом: +5 HP и карта вокруг открыта!', hp: 5, reveal: 26 },
      { label: '👁️ Вглядеться в чёрную глубину (Восприятие)', stat: 'Восприятие', dc: 12, okTxt: 'На уступе у самой воды вы замечаете забытый кожаный тубус (+15 з.)!', gold: 15, failTxt: 'Из глубины колодца поднимается холодный туман — мертвецы чуют живых!', ambush: 'ruins' }
    ]
  }
];

function getContextualRoadEvent() {
  const near = getNearestMapNode(worldState.px, worldState.py);
  const curBiome = near ? near.biome : 'road';
  const matching = ROAD_EVENTS_POOL.filter(e => !e.biomes || e.biomes.includes(curBiome));
  const pool = matching.length ? matching : ROAD_EVENTS_POOL;
  return pool.at(Math.floor(Math.random() * pool.length));
}

function triggerInteractiveRoadEvent() {
  const ev = getContextualRoadEvent();
  if (!ev) return;
  addWorldLog('sys', '🎲 СОБЫТИЕ: ' + ev.title + ' — ' + ev.text);
  const log = document.getElementById('worldLog');
  if (!log) return;
  const old = log.querySelector('.world-choices-box');
  if (old) old.remove();
  const box = document.createElement('div');
  box.className = 'world-choices-box';
  box.style.cssText = 'display:flex; flex-direction:column; gap:5px; margin:6px 0 4px 0;';
  ev.options.forEach(opt => {
    const b = document.createElement('button');
    b.className = 'btn btn-gold';
    b.style.cssText = 'text-align:left; font-size:12px; padding:7px 10px;';
    b.innerText = opt.label;
    b.onclick = () => {
      box.remove();
      addWorldLog('me', opt.label);
      if (opt.costGold && hero.gold < opt.costGold) {
        return addWorldLog('sys', 'Не хватает золота (' + opt.costGold + ' з.).');
      }
      if (opt.costGold) hero.gold -= opt.costGold;
      if (opt.ambush && !opt.stat) {
        addWorldLog('gm', 'Отряд выходит прямо на врагов!');
        setTimeout(() => startIsoBattle(opt.ambush, ev.title, (worldState.timeSlot || 0) === 3), 700);
        return;
      }
      const roll = 1 + Math.floor(Math.random() * 20);
      const mod = opt.stat ? (hero.stats[opt.stat] || 0) : 0;
      const total = roll + mod;
      const success = !opt.dc || total >= opt.dc;
      if (success) {
        addWorldLog('gm', (opt.dc ? ('[d20: ' + roll + ' + ' + mod + ' = ' + total + ' vs КС ' + opt.dc + '] ') : '') + opt.okTxt);
        if (opt.gold) hero.gold += opt.gold;
        if (opt.rep) hero.rep = (hero.rep || 0) + opt.rep;
        if (opt.hp) hero.hp = Math.max(1, Math.min(hero.maxHp, hero.hp + opt.hp));
        if (opt.reveal) { worldState.fogCleared.push({ x: worldState.px, y: worldState.py, r: opt.reveal }); drawWorldCanvas(); }
        if (opt.item) {
          const ex = hero.bag.find(x => x.name === opt.item.name);
          if (ex) ex.count = (ex.count || 1) + 1;
          else hero.bag.push(Object.assign({}, opt.item));
        }
      } else {
        addWorldLog('gm', '[d20: ' + roll + ' + ' + mod + ' = ' + total + ' < КС ' + opt.dc + '] ' + opt.failTxt);
        if (opt.repFail) hero.rep = (hero.rep || 0) + opt.repFail;
        if (opt.hp) hero.hp = Math.max(1, Math.min(hero.maxHp, hero.hp + opt.hp));
        if (opt.ambush) {
          setTimeout(() => startIsoBattle(opt.ambush, ev.title, (worldState.timeSlot || 0) === 3), 800);
        }
      }
      updateWorldUI(); saveAll();
    };
    box.appendChild(b);
  });
  log.appendChild(box);
  log.scrollTop = log.scrollHeight;
}

async function triggerMasterWorldScene(actionText) {
  if (worldState.masterTravelMode === false) return;
  const near = getNearestMapNode(worldState.px, worldState.py);
  const availableNodes = MAP_NODES.filter(n => n.minRank <= getRankIndex(hero.rep || 0))
    .map(n => n.id + ': ' + n.name + ' (' + n.desc + ')').join('; ');
  const questInfo = activeQuest ? ('Активный контракт: ' + activeQuest.title + ' (локация: ' + activeQuest.zoneName + ')') : 'Активного контракта нет';
  const randSeed = Math.random() < 0.55 ? getContextualRoadEvent() : null;
  const eventHint = randSeed ? ('Вплети в сцену случайное событие локации: ' + randSeed.title + ' (' + randSeed.text + ').') : '';
  const masterPrompt = [
    'Веди текстовую настольную RPG в духе тёмного фэнтези. Игрок исследует мир вокруг города Аргус.',
    'Текущее место отряда: ' + (near ? near.name : 'Дикие земли Пограничья') + '. Время: ' + TIMES_OF_DAY[worldState.timeSlot || 0] + '. ' + questInfo + '.',
    'Известные места на карте: ' + availableNodes + '.',
    'Действие игрока: «' + actionText + '». ' + eventHint,
    'ЗАДАЧА:',
    '1. Опиши в 3-4 живых предложениях, что происходит вокруг отряда.',
    '2. Если игрок перешёл в локацию из списка — добавь [MOVE:id_локации].',
    '3. Если начался бой — добавь [AMBUSH:биом] (road, forest, swamp, cave, ruins).',
    '4. Если отряд нашёл золото, предмет или получил урон/лечение — добавь [GOLD:+X], [HP:+X] или [HP:-X], [REVEAL_MAP].',
    '5. В конце ВСЕГДА предложи 3-4 варианта действий: [CHOICES: Вариант 1 | Вариант 2 | Вариант 3 | Вариант 4].'
  ].join('\n');
  const reply = await callLiveMaster('world_free', masterPrompt);
  const moveMatch = reply.match(/\[MOVE:([a-z0-9_]+)\]/i);
  if (moveMatch) {
    const dest = MAP_NODES.find(n => n.id === moveMatch[1].toLowerCase());
    if (dest) {
      worldState.px = dest.x; worldState.py = dest.y;
      worldState.fogCleared.push({ x: dest.x, y: dest.y, r: 16 });
      spendTravelProvisions();
      worldState.timeSlot = ((worldState.timeSlot || 0) + 1) % 4;
      if (worldState.timeSlot === 0) advanceGameDay(1);
      drawWorldCanvas();
    }
  }
  const goldMatch = reply.match(/\[GOLD:([+-]?\d+)\]/i);
  if (goldMatch) hero.gold = Math.max(0, hero.gold + parseInt(goldMatch[1], 10));
  const hpMatch = reply.match(/\[HP:([+-]?\d+)\]/i);
  if (hpMatch) hero.hp = Math.max(1, Math.min(hero.maxHp, hero.hp + parseInt(hpMatch[1], 10)));
  if (/\[REVEAL_MAP/i.test(reply)) {
    worldState.fogCleared.push({ x: worldState.px, y: worldState.py, r: 24 });
    drawWorldCanvas();
  }
  const choicesMatch = reply.match(/\[CHOICES:\s*([^\]]+)\]/i);
  const choices = choicesMatch
    ? choicesMatch[1].split('|').map(s => s.trim()).filter(Boolean)
    : ['Осмотреть окрестности и следы', 'Двинуться по Старому тракту', 'Свернуть в Шепчущий лес', 'Разбить привал'];
  addWorldLog('gm', reply);
  renderWorldChoiceButtons(choices);
  updateWorldUI();
  saveAll();
  const ambushMatch = reply.match(/\[AMBUSH:([a-z_]+)\]/i);
  if (ambushMatch) {
    const bType = ambushMatch[1].toLowerCase();
    setTimeout(() => startIsoBattle(bType, 'Внезапная схватка в пути', (worldState.timeSlot || 0) === 3), 900);
  }
}

async function worldFreeAction(actionText) {
  addWorldLog('me', actionText);
  if (/осмотр|след|искат/i.test(actionText)) gainPassiveXp('scouting', 1);
  if (/вернуть|город|ворота/i.test(actionText) && getNearestMapNode(worldState.px, worldState.py)?.id === 'argus') {
    return returnToCityFromWorld();
  }
  if (worldState.masterTravelMode !== false) {
    await triggerMasterWorldScene(actionText);
  } else {
    triggerInteractiveRoadEvent();
  }
} 

let tradeState = { actorIdx: 0, give: new Array(), take: new Array(), merchantGold: 250 };
function openTradeModal() {
  tradeState.give = new Array(); tradeState.take = new Array(); tradeState.actorIdx = 0;
  const m = document.getElementById('tradeModal'); if (m) m.classList.add('active');
  renderTradeModal();
}
function closeTradeModal() {
  const m = document.getElementById('tradeModal'); if (m) m.classList.remove('active');
}
function switchTradeActor(dir) {
  const members = new Array(hero).concat(hero.party || new Array());
  tradeState.actorIdx = (tradeState.actorIdx + dir + members.length) % members.length;
  renderTradeModal();
}
function resetTradeOffer() {
  tradeState.give = new Array(); tradeState.take = new Array(); renderTradeModal();
}
function getSellPrice(it) {
  const isTrophy = it.type === 'trophy' || /шкура|клык|ухо|железа|трофей/i.test(it.name);
  return Math.max(1, it.sellPrice || (isTrophy ? (it.cost || 3) : Math.floor((it.cost || 4) / 2)));
}
function renderTradeModal() {
  const members = new Array(hero).concat(hero.party || new Array());
  const actor = members[tradeState.actorIdx] || hero;
  document.getElementById('tradeHeroName').innerText = actor.name + (actor.cls ? ' (' + actor.cls + ')' : '');
  document.getElementById('tradeHeroGold').innerText = hero.gold;
  document.getElementById('tradeMerchantGold').innerText = tradeState.merchantGold;
  const hBox = document.getElementById('tradeHeroItems'); hBox.innerHTML = '';
  (hero.bag || new Array()).forEach((it, bagIdx) => {
    if (it.equipped) return;
    const totalCnt = it.count || 1;
    const inOffer = tradeState.give.filter(x => x.bagIdx === bagIdx).length;
    const avail = totalCnt - inOffer; if (avail <= 0) return;
    const price = getSellPrice(it);
    const slot = document.createElement('div'); slot.className = 'trade-slot';
    slot.innerHTML = '<span>' + it.name + (avail > 1 ? ' (x' + avail + ')' : '') + '</span><span class="trade-slot-price">+' + price + ' з.</span>';
    slot.onclick = () => { tradeState.give.push({ bagIdx, name: it.name, price }); renderTradeModal(); };
    hBox.appendChild(slot);
  });
  const mBox = document.getElementById('tradeMerchantItems'); mBox.innerHTML = '';
  SHOP_ITEMS.forEach((it, shopIdx) => {
    const slot = document.createElement('div'); slot.className = 'trade-slot';
    slot.innerHTML = '<span>' + it.name + '</span><span class="trade-slot-price">-' + it.cost + ' з.</span>';
    slot.onclick = () => { tradeState.take.push({ shopIdx, item: Object.assign({}, it), price: it.cost }); renderTradeModal(); };
    mBox.appendChild(slot);
  });
  const gList = document.getElementById('tradeGiveList'); gList.innerHTML = ''; let giveSum = 0;
  tradeState.give.forEach((g, idx) => {
    giveSum += g.price;
    const d = document.createElement('div'); d.className = 'trade-slot'; d.style.marginBottom = '4px';
    d.innerHTML = '<span>' + g.name + '</span><span class="trade-slot-price">+' + g.price + ' з. ✕</span>';
    d.onclick = () => { tradeState.give.splice(idx, 1); renderTradeModal(); };
    gList.appendChild(d);
  });
  const tList = document.getElementById('tradeTakeList'); tList.innerHTML = ''; let takeSum = 0;
  tradeState.take.forEach((t, idx) => {
    takeSum += t.price;
    const d = document.createElement('div'); d.className = 'trade-slot'; d.style.marginBottom = '4px';
    d.innerHTML = '<span>' + t.item.name + '</span><span class="trade-slot-price">-' + t.price + ' з. ✕</span>';
    d.onclick = () => { tradeState.take.splice(idx, 1); renderTradeModal(); };
    tList.appendChild(d);
  });
  document.getElementById('tradeGiveSum').innerText = giveSum;
  document.getElementById('tradeTakeSum').innerText = takeSum;
  const diff = giveSum - takeSum;
  const bTxt = document.getElementById('tradeBalanceText');
  if (diff > 0) bTxt.innerText = 'Купец доплатит вам: +' + diff + ' з.';
  else if (diff < 0) bTxt.innerText = 'Вы доплатите купцу: ' + Math.abs(diff) + ' з.';
  else bTxt.innerText = 'Равный бартер: 0 з.';
}
function confirmTradeDeal() {
  if (!tradeState.give.length && !tradeState.take.length) return alert('Выложите товары на весы!');
  const giveSum = tradeState.give.reduce((s, x) => s + x.price, 0);
  const takeSum = tradeState.take.reduce((s, x) => s + x.price, 0);
  const diff = giveSum - takeSum;
  if (diff < 0 && hero.gold < Math.abs(diff)) return alert('Не хватает золота! Нужно ' + Math.abs(diff) + ' з.');
  if (diff > 0 && tradeState.merchantGold < diff) return alert('У купца не хватает золота!');
  const countsToRemove = {};
  tradeState.give.forEach(g => { countsToRemove[g.bagIdx] = (countsToRemove[g.bagIdx] || 0) + 1; });
  Object.keys(countsToRemove).sort((a, b) => b - a).forEach(idxStr => {
    const idx = parseInt(idxStr, 10), rem = countsToRemove[idx];
    if (hero.bag[idx].count && hero.bag[idx].count > rem) hero.bag[idx].count -= rem;
    else hero.bag.splice(idx, 1);
  });
  tradeState.take.forEach(t => {
    const it = t.item, ex = it.count ? hero.bag.find(x => x.name === it.name) : null;
    if (ex) ex.count += it.count; else hero.bag.push(Object.assign({}, it));
  });
  hero.gold += diff; tradeState.merchantGold -= diff;
  tradeState.give = new Array(); tradeState.take = new Array();
  saveAll(); renderAllTabs(); renderTradeModal();
  if (typeof playSfx === 'function') playSfx('coin');
  alert('Сделка совершена! ' + (diff >= 0 ? ('Получено +' + diff + ' з.') : ('Уплачено ' + Math.abs(diff) + ' з.')));
}
function ensureSurvivalStats() {
  if (!hero) return;
  if (typeof hero.food !== 'number') hero.food = 100;
  if (typeof hero.water !== 'number') hero.water = 100;
  if (!hero.gotStarterFood) {
    hero.gotStarterFood = true;
    hero.bag.push({ name: 'Дорожный паёк (2 шт.)', type: 'food', val: 45, count: 2, cost: 3 });
    hero.bag.push({ name: 'Бурдюк с водой (2 шт.)', type: 'water', val: 55, count: 2, cost: 2 });
  }
}
function consumeProvisions(kind) {
  ensureSurvivalStats();
  const idx = (hero.bag || new Array()).findIndex(it => it.type === kind && (it.count || 1) > 0);
  if (idx === -1) return alert(kind === 'food' ? 'В рюкзаке нет еды!' : 'В рюкзаке нет воды!');
  const it = hero.bag[idx], gain = it.val || 45;
  if (kind === 'food') hero.food = Math.min(100, hero.food + gain);
  else hero.water = Math.min(100, hero.water + gain);
  if (it.count && it.count > 1) it.count -= 1; else hero.bag.splice(idx, 1);
  saveAll(); renderAllTabs();
  if (typeof updateWorldUI === 'function') updateWorldUI();
}
function spendTravelProvisions() {
  ensureSurvivalStats();
  const partyMult = 1 + (hero.party || new Array()).length * 0.25;
  hero.food = Math.max(0, Math.round(hero.food - 7 * partyMult));
  hero.water = Math.max(0, Math.round(hero.water - 10 * partyMult));
  if (hero.food === 0 || hero.water === 0) {
    hero.hp = Math.max(1, hero.hp - 2);
    if (typeof addWorldLog === 'function') addWorldLog('sys', '⚠️ Отряд страдает от голода или жажды (-2 HP)! Используйте паёк или воду.');
  }
}
function renderCityAcademy() {
  const info = document.getElementById('academyStatusInfo');
  const box = document.getElementById('academyButtonsBox');
  if (!info || !box || !hero) return;
  const maxSlots = hero.spellSlotsMax || 0;
  const curSlots = hero.spellSlots || 0;
  const expandCost = maxSlots === 0 ? 25 : (20 + maxSlots * 15);
  const expandDays = maxSlots === 0 ? 2 : 1;

  info.innerHTML = 'Сосуд магии: <b>' + curSlots + ' / ' + maxSlots + ' ячеек</b>' +
    (maxSlots === 0 ? ' (сосуд закрыт — наймите Наставника, чтобы открыть доступ к магии)' : '');

  box.innerHTML = '';
  const btnExpand = document.createElement('button');
  btnExpand.className = 'btn btn-gold';
  btnExpand.innerText = (maxSlots === 0 ? '✨ Пробудить сосуд магии (+1 ячейка)' : '✨ Расширить источник магии (+1 ячейка)') +
    ' — ' + expandCost + ' з. (' + expandDays + ' дн.)';
  btnExpand.onclick = () => {
    if (hero.gold < expandCost) return alert('Недостаточно золота! Нужно ' + expandCost + ' з.');
    hero.gold -= expandCost;
    hero.day = (hero.day || 1) + expandDays;
    hero.spellSlotsMax = (hero.spellSlotsMax || 0) + 1;
    hero.spellSlots = hero.spellSlotsMax;
    if (typeof playSfx === 'function') playSfx('magic');
    alert('✨ Наставник помог расширить ваш источник! Теперь у вас ' + hero.spellSlotsMax + ' яч. магии.');
    saveAll(); renderAllTabs();
  };
  box.appendChild(btnExpand);

  const unlearned = hero.unlearnedSkills || [];
  unlearned.forEach((sk, idx) => {
    const learnCost = 14;
    const b = document.createElement('button');
    b.className = 'btn';
    b.innerText = '📜 Изучить: ' + sk.name + ' — ' + learnCost + ' з. (1 день)';
    b.onclick = () => {
      if (hero.gold < learnCost) return alert('Недостаточно золота! Нужно ' + learnCost + ' з.');
      hero.gold -= learnCost;
      hero.day = (hero.day || 1) + 1;
      if (sk.isPassive) {
        hero.passives = hero.passives || [];
        hero.passives.push({ id: sk.passiveId, name: sk.name, desc: sk.desc, lvl: 1, xp: 0 });
      } else {
        hero.skills = hero.skills || [];
        hero.skills.push(Object.assign({ cd: 0, lvl: 1, xp: 0 }, sk));
      }
      hero.unlearnedSkills.splice(idx, 1);
      if (typeof playSfx === 'function') playSfx('magic');
      alert('📜 Вы освоили новый приём: ' + sk.name + '!');
      saveAll(); renderAllTabs();
    };
    box.appendChild(b);
  });
}

function learnSpellFromScroll(bagIdx) {
  const it = hero.bag[bagIdx];
  if (!it || it.type !== 'scroll') return;
  if ((hero.spellSlotsMax || 0) <= 0) {
    return alert('Ваш сосуд магии закрыт (0 ячеек)! Сначала пробудите его у Наставника в городе.');
  }
  const allMageSpells = [
    ...(CLASS_SCHOOLS.mage[0].skills || []),
    ...(CLASS_SCHOOLS.mage[1].skills || [])
  ];
  const spellTpl = allMageSpells.find(s => s.id === it.skillId);
  if (!spellTpl) return;
  if ((hero.skills || []).some(s => s.id === spellTpl.id)) {
    return alert('Вы уже знаете заклинание «' + spellTpl.name + '»!');
  }
  const roll = 1 + Math.floor(Math.random() * 20) + (hero.stats['Интеллект'] || 0);
  it.count = (it.count || 1) - 1;
  if (it.count <= 0) hero.bag.splice(bagIdx, 1);

  if (roll >= 10) {
    hero.skills.push(Object.assign({ cd: 0, lvl: 1, xp: 0 }, spellTpl));
    if (typeof playSfx === 'function') playSfx('magic');
    alert('📖 Проверка Интеллекта (' + roll + ' vs КС 10) — Успех! Заклинание «' + spellTpl.name + '» записано в вашу книгу!');
  } else {
    alert('💨 Проверка Интеллекта (' + roll + ' vs КС 10) — Руны рассыпались в пыль, заклинание не удалось переписать.');
  }
  saveAll(); renderAllTabs();
}  
function openWorldBackpack() {
  window._openedBagFromWorld = true;
  openMenuSub('guildHub');
  const invBtn = document.querySelector('.nav-tab[onclick*="tabInv"]');
  switchTab('tabInv', invBtn);
  const retBar = document.getElementById('worldCampReturnBar');
  if (retBar) retBar.style.display = 'block';
  const navTabs = document.querySelector('#guildHub .nav-tabs');
  if (navTabs) navTabs.style.display = 'none';
}

function returnFromBackpackToWorld() {
  window._openedBagFromWorld = false;
  const retBar = document.getElementById('worldCampReturnBar');
  if (retBar) retBar.style.display = 'none';
  const navTabs = document.querySelector('#guildHub .nav-tabs');
  if (navTabs) navTabs.style.display = 'flex';
  openMenuSub('screenWorld');
  if (typeof updateWorldUI === 'function') updateWorldUI();
}  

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
  openMenuSub('guildHub');
  openGuildHub();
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
    d.innerHTML = '<b>' + c.icon + ' ' + c.id + '</b><span>' + c.desc + '</span>';
    d.onclick = () => { selectedClassIdx = idx; selectedSchoolIdx = 0; init(); };
    grid.appendChild(d);
  });

  const curCls = CLASSES[selectedClassIdx];
  document.getElementById('schoolSectionTitle').innerText = curCls.schoolTitle;
  const sGrid = document.getElementById('schoolGrid'); sGrid.innerHTML = '';
  const list = SCHOOLS[curCls.id] || [];
  list.forEach((sc, idx) => {
    const d = document.createElement('div');
    d.className = 'class-card' + (idx === selectedSchoolIdx ? ' selected' : '');
    d.innerHTML = '<b>' + sc.id + '</b><span>' + sc.desc + '</span>';
    d.onclick = () => { selectedSchoolIdx = idx; init(); };
    sGrid.appendChild(d);
  });

  const curSc = list[selectedSchoolIdx];
  if (curSc) {
    document.getElementById('schoolPreview').innerHTML = '<b>Приёмы школы (Ур. 1):</b> ' + curSc.skills.map(sk => '• <b>' + sk.name + '</b>: ' + sk.desc).join(' | ');
  }
  const btnC = document.getElementById('btnContinueGame');
  if (btnC) btnC.style.display = localStorage.getItem('argus_hero_save') ? 'block' : 'none';
}

function finishCreation(withTest) {
  const race = RACES[selectedRaceIdx];
  const cls = CLASSES[selectedClassIdx];
  const sc = (SCHOOLS[cls.id] || [])[selectedSchoolIdx];
  const name = document.getElementById('heroName').value.trim() || 'Роланд';
  const back = document.getElementById('heroBackstory').value.trim();
  const stats = Object.assign({}, cls.stats);
  Object.entries(race.statsMod || {}).forEach(([k, v]) => { stats[k] = Math.max(0, (stats[


k] || 0) + v); });
  const maxHp = Math.max(8, cls.hp + (race.hpMod || 0));

  const startPassiveIds = cls.id === 'Воин' ? ['oneHand', 'shield', 'athletics']
    : cls.id === 'Следопыт' ? ['bow', 'scouting', 'skinning']
    : cls.id === 'Маг' ? ['herbalism', 'nightVision']
    : ['smithing', 'firstAid', 'skinning'];
  if (race.darkVision && !startPassiveIds.includes('nightVision')) startPassiveIds.push('nightVision');

  hero = {
    name, race: race.id, raceIcon: race.icon, darkVision: race.darkVision, acMod: race.acMod || 0,
    cls: cls.id, clsIcon: cls.icon, school: sc ? sc.id : '', backstory: back,
    rep: 0, day: 1, hp: maxHp, maxHp: maxHp, gold: 15 + (race.goldMod || 0), party: [],
    infection: null,
    skills: sc ? sc.skills.map(s => ({ name: s.name, desc: s.desc, range: s.range || 1, dmg: s.dmg || 3, heal: s.heal || 0, cdMax: s.cd, cd: 0, lvl: 1, xp: 0 })) : [],
    passives: startPassiveIds.map(pid => {
      const tpl = PASSIVE_SKILLS_DB.find(x => x.id === pid);
      return { id: tpl.id, name: tpl.name, desc: tpl.desc, lvl: 1, xp: 0 };
    }),
    stats,
    equipped: { head: null, chest: null, legs: null, mainHand: null, offHand: null, acc: null },
    bag: [], states: [race.trait], traits: [], portrait: back
  };
  cls.items.forEach(it => {
    const copy = Object.assign({}, it);
    if (copy.slot && !hero.equipped[copy.slot]) hero.equipped[copy.slot] = copy;
    else hero.bag.push(copy);
  });
  questBoard = []; activeQuest = null; completedQuestIds = []; forgeOrders = []; unlockedRecipes = [];
  worldState = { px: 71, py: 76, timeSlot: 0, fogCleared: [{ x: 71, y: 76, r: 16 }], history: [] };
  ensureQuestBoard();
  if (withTest) { testIdx = 0; openMenuSub('screenTest'); renderQuestion(); }
  else {
    hero.states.push({ text: 'Нейтральный старт (без теста личности)', type: 'buff' });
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

function generateNewBoardQuest() {
  if (!hero) return;
  questBoard = [];
  advanceGameDay(1);
  renderAllTabs();
  alert('Наступил День ' + hero.day + '. На доске вывешены новые поручения!');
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
  alert('Контракт сдан! Получено: +' + activeQuest.rewardGold + ' з. и +' + activeQuest.rewardRep + ' репутации.');
  completedQuestIds.push(activeQuest.id);
  activeQuest = null;
  ensureQuestBoard(); renderAllTabs();
}

function restAtTavern() {
  if (hero.gold < 3) return alert('Ночлег стоит 3 з.!');
  hero.gold -= 3;
  hero.hp = hero.maxHp;
  (hero.party || []).forEach(p => { p.hp = p.maxHp; });
  advanceGameDay(1);
  addChatMsg('npc', 'Гаррет выдаёт ключ: «Отдохни. Наступил День ' + hero.day + ', отряд восстановил силы».');
  renderAllTabs();
}

function orderForgeItem(recId) {
  const rec = CRAFT_RECIPES.find(r => r.id === recId);
  if (!rec) return;
  const smithDiscount = Math.min(3, Math.floor(getPassiveLevel('smithing') / 2));
  const finalCost = Math.max(1, rec.goldCost - smithDiscount);
  if (hero.gold < finalCost) return alert('Нужно ' + finalCost + ' з.');
  const matIdx = hero.bag.findIndex(it => it.name === rec.needMat && (it.count || 1) >= rec.needCount);
  if (matIdx === -1) return alert('Не хватает трофеев: нужно ' + rec.needMat + ' (x' + rec.needCount + ')');
  hero.gold -= finalCost;
  const mat = hero.bag[matIdx];
  mat.count = (mat.count || 1) - rec.needCount;
  if (mat.count <= 0) hero.bag.splice(matIdx, 1);
  const readyDay = (hero.day || 1) + (rec.days || 1);
  const resItem = rec.result || rec.reward || { name: rec.name, type: 'weapon', dmg: rec.dmg || 4, desc: 'Выковано мастером Бруно.' };
  forgeOrders.push({
    id: 'ord_' + Date.now() + '_' + Math.floor(Math.random() * 999),
    recId: rec.id,
    name: rec.name,
    readyDay,
    result: Object.assign({}, resItem),
    unlocks: rec.unlocks || null
  });
  gainPassiveXp('smithing', 1);
  saveAll();
  renderAllTabs();
  alert('Мастер Бруно принял трофеи в работу! Заказ «' + rec.name + '» будет готов на День ' + readyDay + '.');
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

function openCitySub(subId) {
  ['cityForge', 'cityTemple', 'cityMarket'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.style.display = (id === subId && el.style.display === 'none') ? 'block' : 'none';
  });
  renderAllTabs();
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

function generateNewBoardQuest() {
  if (!hero) return;
  questBoard = [];
  advanceGameDay(1);
  renderAllTabs();
  alert('Наступил День ' + hero.day + '. На доске вывешены новые поручения!');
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
  alert('Контракт сдан! Получено: +' + activeQuest.rewardGold + ' з. и +' + activeQuest.rewardRep + ' репутации.');
  completedQuestIds.push(activeQuest.id);
  activeQuest = null;
  ensureQuestBoard(); renderAllTabs();
}

function restAtTavern() {
  if (hero.gold < 3) return alert('Ночлег стоит 3 з.!');
  hero.gold -= 3;
  hero.hp = hero.maxHp;
  (hero.party || []).forEach(p => { p.hp = p.maxHp; });
  advanceGameDay(1);
  addChatMsg('npc', 'Гаррет выдаёт ключ: «Отдохни. Наступил День ' + hero.day + ', отряд восстановил силы».');
  renderAllTabs();
}

function orderForgeItem(recId) {
  const rec = CRAFT_RE


CIPES.find(r => r.id === recId);
  if (!rec) return;
  const smithDiscount = Math.min(3, Math.floor(getPassiveLevel('smithing') / 2));
  const finalCost = Math.max(1, rec.goldCost - smithDiscount);
  if (hero.gold < finalCost) return alert('Нужно ' + finalCost + ' з. для работы кузнеца!');
  const matIdx = hero.bag.findIndex(it => it.name === rec.needMat && (it.count || 1) >= rec.needCount);
  if (matIdx === -1) return alert('Не хватает трофеев: нужно «' + rec.needMat + '» (x' + rec.needCount + ')!');
  hero.gold -= finalCost;
  const mat = hero.bag[matIdx];
  mat.count = (mat.count || 1) - rec.needCount;
  if (mat.count <= 0) hero.bag.splice(matIdx, 1);
  const readyDay = (hero.day || 1) + (rec.days || 1);
  forgeOrders.push({ id: 'ord_' + Date.now(), recId: rec.id, name: rec.result.name, readyDay, result: Object.assign({}, rec.result), unlocks: rec.unlocks || null });
  gainPassiveXp('smithing', 1);
  alert('Мастер Бруно принял трофеи в работу! Заказ «' + rec.result.name + '» будет готов на День ' + readyDay + '.');
  renderAllTabs();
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
  renderAllTabs();
}

function renderAllTabs() {
  if (!hero) return;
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

  const imgMap = { 'Воин': 'images/warrior.png', 'Следопыт': 'images/ranger.png', 'Маг': 'images/mage.png', 'Ремесленник': 'images/craftsman.png' };
  const boxImg = document.getElementById('dollCenterImg');
  boxImg.innerHTML = '';
  const imgEl = document.createElement('img'); imgEl.src = imgMap[hero.cls] || 'images/warrior.png'; boxImg.appendChild(imgEl);

  ['head', 'chest', 'legs', 'mainHand', 'offHand', 'acc'].forEach(slot => {
    const it = hero.equipped[slot];
    const box = document.getElementById('slot-' + slot);
    const val = document.getElementById('val-' + slot);
    if (it) { box.classList.add('filled'); val.innerText = it.name + (it.sharp ? ' +' + it.sharp : ''); }
    else { box.classList.remove('filled'); val.innerText = '—'; }
  });

  const inv = document.getElementById('invList'); inv.innerHTML = '';
  hero.bag.forEach((it, i) => {
    const row = document.createElement('div'); row.className = 'inv-item';
    row.innerHTML = '<span>' + it.name + (it.count > 1 ? ' (x' + it.count + ')' : '') + '</span>';
    const b = document.createElement('button'); b.className = 'btn'; b.style.padding = '4px 8px'; b.style.fontSize = '11px';
    if (it.slot) {
      b.innerText = 'Надеть';
      b.onclick = () => { if (hero.equipped[it.slot]) hero.bag.push(hero.equipped[it.slot]); hero.equipped[it.slot] = it; hero.bag.splice(i, 1); renderAllTabs(); };
    } else if (it.type === 'potion') {
      b.innerText = 'Выпить (+6 HP)';
      b.onclick = () => { hero.hp = Math.min(hero.maxHp, hero.hp + 6); it.count--; if (it.count <= 0) hero.bag.splice(i, 1); renderAllTabs(); };
    } else if (it.type === 'material') {
      b.innerText = 'Продать (' + it.cost + ' з.)';
      b.onclick = () => { hero.gold += it.cost; it.count = (it.count || 1) - 1; if (it.count <= 0) hero.bag.splice(i, 1); renderAllTabs(); };
    } else {
      b.innerText = 'Взять';
      b.onclick = () => alert('Пригодится в походе!');
    }
    row.appendChild(b); inv.appendChild(row);
  });
const ordList = document.getElementById('forgeOrdersList');
  if (ordList) {
    ordList.innerHTML = forgeOrders.length ? '' : 'Нет активных заказов у кузнеца.';
    forgeOrders.forEach(ord => {
      const ready = (hero.day || 1) >= ord.readyDay;
      const row = document.createElement('div'); row.className = 'inv-item';
      const stTxt = ready ? 'Готово!' : ('В работе (День ' + ord.readyDay + ')');
      row.innerHTML = '<div><b>' + ord.name + '</b> — ' + stTxt + '</div>';
      const b = document.createElement('button');
      b.className = 'btn ' + (ready ? 'btn-green' : '');
      b.style.padding = '5px 8px'; b.style.fontSize = '11px';
      b.innerText = ready ? 'Забрать' : 'Ждать';
      b.disabled = !ready; b.onclick = () => claimForgeOrder(ord.id);
      row.appendChild(b); ordList.appendChild(row);
    });
  }
 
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
    if (hero.infection) {
      const part = hero.infection.part;
      const days = hero.infection.daysLeft;
      const btn = ' <button class="btn btn-green" onclick="cureInfectionAtTemple()">Исцеление (12 з.)</button>';
      tBox.innerHTML = '🤢 Заражение (' + part + '), жить: ' + days + ' дн.' + btn;
    } else {
      tBox.innerHTML = '✨ Ваша кровь чиста. Жрицы благословляют ваш путь.';
    }
  }
  const shop = document.getElementById('shopList');
  if (shop) {
    shop.innerHTML = '';
    SHOP_ITEMS.forEach(it => {
      const row = document.createElement('div');
      row.className = 'inv-item';
      row.innerHTML = '<span>' + it.name + ' — <b>' + it.cost + ' з.</b></span>';
      const b = document.createElement('button');
      b.className = 'btn btn-gold';
      b.style.padding = '4px 8px';
      b.style.fontSize = '11px';
      b.innerText = 'Купить';
      b.onclick = () => {
        if (hero.gold < it.cost) return alert('Не хватает золота!');
        hero.gold -= it.cost;
        const ex = it.count ? hero.bag.find(x => x.name === it.name) : null;
        if (ex) ex.count += it.count;
        else hero.bag.push(Object.assign({}, it));
        renderAllTabs();
      };
      row.appendChild(b);
      shop.appendChild(row);
    });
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
  if (hero.equipped[slot]) { hero.bag.push(hero.equipped[slot]); hero.equipped[slot] = null; renderAllTabs(); }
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
    const names = MERC_NAMES[c.id];
    const name = names[Math.floor(Math.random() * names.length)];
    const sc = SCHOOLS[c.id][Math.floor(Math.random() * SCHOOLS[c.id].length)];
    const sk = sc.skills[Math.floor(Math.random() * sc.skills.length)];
    const skLvl = 1 + Math.floor(Math.random() * 2);
    marketMercs.push({
      id: 'm_' + idx + '_' + Date.now(), name, cls: c.id, icon: c.icon, school: sc.id,
      hp: c.hp - 1, cost: 4 + skLvl * 2, skill: sk.name, skillLvl: skLvl, skillDesc: sk.desc,
      range: sk.range || 1, dmg: sk.dmg || 3, heal: sk.heal || 0, cdMax: sk.cd
    });
  });
 
function renderMercBoard() {
  const box = document.getElementById('mercList');
  const cnt = document.getElementById('tavernPartyCount');
  if (!box || !hero) return;
  if (cnt) cnt.innerText = 1 + (hero.party || []).length;
  box.innerHTML = '';
  marketMercs.forEach(m => {
    const hired = (hero.party || []).some(p => p.name === m.name);
    const row = document.createElement('div');
    row.className = 'inv-item';
    const info = m.icon + ' ' + m.name + ' (' + m.cls + ') — ' + m.cost + ' з. | Приём: ' + m.skill + ' Ур.' + m.skillLvl;
    row.innerHTML = '<div><b>' + info + '</b></div>';
    const b = document.createElement('button');
    b.className = 'btn ' + (hired ? '' : 'btn-gold');
    b.style.padding = '5px 8px';
    b.style.fontSize = '11px';
    b.innerText = hired ? 'В отряде' : 'Нанять';
    b.disabled = hired || hero.party.length >= 3;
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
  const cnt = document.getElementById('partyCount'); const pl = document.getElementById('partyList');
  if (!cnt || !pl) return;
  cnt.innerText = 1 + (hero.party || []).length; pl.innerHTML = '';
  const me = document.createElement('span'); me.className = 'party-chip'; me.innerHTML = '<b>' + hero.name + '</b> (' + hero.race + ')'; pl.appendChild(me);
  (hero.party || []).forEach((p, idx) => {
    const ch = document.createElement('span'); ch.className = 'party-chip';
    ch.innerHTML = '<b>' + p.name + '</b> (' + p.cls + ') <span style="color:#f28b8b;cursor:pointer;" onclick="hero.party.splice(' + idx + ',1);renderAllTabs()">×</span>';
    pl.appendChild(ch);
  });
}

function addChatMsg(cls, text) {
  const box = document.getElementById('tavernChat');
  const d = document.createElement('div'); d.className = 'msg ' + cls; d.innerText = text;
  box.appendChild(d); box.scrollTop = box.scrollHeight;
  if (cls === 'npc') speakText('npc', text);
}

async function sendTavernMsg() {
  const inp = document.getElementById('tavernInput'); const v = inp.value.trim(); if (!v) return;
  inp.value = ''; addChatMsg('me', v);
  const reply = await callLiveMaster('tavern', v);
  addChatMsg('npc', reply);
}
const worldMapImg = new Image();
worldMapImg.src = 'images/map.png';
worldMapImg.onload = () => { if (document.getElementById('screenWorld').classList.contains('active')) drawWorldCanvas(); };

function enterOpenWorld() {
  if (hero.hp <= 0) return alert('Вы слишком тяжело ранены (0 HP)! Отдохните в таверне.');
  openMenuSub('screenWorld');
  document.getElementById('topBadge').innerText = 'Открытый мир: Пограничье';
  updateWorldUI(); drawWorldCanvas();
  const log = document.getElementById('worldLog');
  if (!log.innerHTML.trim()) {
    addWorldLog('sys', 'Вы вышли за городские ворота Южного Пограничья. Нажмите в любую точку карты для перехода.');
  }
}

function getNearestMapNode(px, py) {
  let best = null, bestDist = 999;
  MAP_NODES.forEach(n => {
    const d = Math.hypot(n.x - px, n.y - py);
    if (d < bestDist) { bestDist = d; best = n; }
  });
  return bestDist <= 7.5 ? best : null;
}

function updateWorldUI() {
  const timeStr = TIMES_OF_DAY[worldState.timeSlot || 0];
  const infShort = hero.infection ? (' | 🤢 Инф: ' + hero.infection.daysLeft + 'д.') : '';
  document.getElementById('topResources').innerText = 'День ' + hero.day + ' (' + timeStr + ') | HP: ' + hero.hp + '/' + hero.maxHp + ' | ' + hero.gold + ' з.' + infShort;
  const near = getNearestMapNode(worldState.px, worldState.py);
  document.getElementById('worldZoneTitle').innerText = near ? near.name : 'Дикие земли Пограничья';
  document.getElementById('btnEnterCity').style.display = (near && near.id === 'argus') ? 'inline-block' : 'none';
  const btnExp = document.getElementById('btnExploreNode');
  if (near && near.id !== 'argus') { btnExp.style.display = 'inline-block'; btnExp.innerText = 'Войти: ' + near.name; }
  else btnExp.style.display = 'none';
  document.getElementById('worldBars').innerHTML = '<span class="exp-pill">Время: <b>' + timeStr + '</b></span>' +
    '<span class="exp-pill">HP: <b>' + hero.hp + '/' + hero.maxHp + '</b></span>' +
    '<span class="exp-pill">Контракт: <b>' + (activeQuest ? (activeQuest.currentKills + '/' + activeQuest.targetKills) : 'Нет') + '</b></span>';
}

function addWorldLog(cls, text) {
  const log = document.getElementById('worldLog');
  if (!log) return;
  const d = document.createElement('div'); d.className = 'msg ' + cls;
  const clean = text.replace(/\[[^\]]+\]/g, '').trim();
  d.innerText = clean; log.appendChild(d); log.scrollTop = log.scrollHeight;
  if (cls === 'gm') speakText('gm', clean);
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
  ctx.fillStyle = isNight ? 'rgba(6, 9, 18, 0.72)' : 'rgba(10, 12, 18, 0.48)';
  ctx.fillRect(0, 0, W, H);
  ctx.globalCompositeOperation = 'destination-out';
  (worldState.fogCleared || []).forEach(z => {
    const grad = ctx.createRadialGradient((z.x / 100) * W, (z.y / 100) * H, 10, (z.x / 100) * W, (z.y / 100) * H, (z.r / 100) * W);
    grad.addColorStop(0, 'rgba(0,0,0,1)'); grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.beginPath(); ctx.arc((z.x / 100) * W, (z.y / 100) * H, (z.r / 100) * W, 0, Math.PI * 2); ctx.fill();
  });
  ctx.restore();

  MAP_NODES.forEach(n => {
    const nx = (n.x / 100) * W, ny = (n.y / 100) * H;
    const isTarget = activeQuest && activeQuest.zoneId === n.id;
    ctx.beginPath(); ctx.arc(nx, ny, isTarget ? 7 : 5, 0, Math.PI * 2);
    ctx.fillStyle = n.id === 'argus' ? '#6ee7a8' : isTarget ? '#ff3b3b' : '#f0c850';
    ctx.fill(); ctx.lineWidth = 1.5; ctx.strokeStyle = '#000'; ctx.stroke();
    ctx.font = 'bold 10px sans-serif'; ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(12, 14, 20, 0.85)';
    const tw = ctx.measureText(n.name).width + 8;
    ctx.fillRect(nx - tw / 2, ny - 20, tw, 13);
    ctx.fillStyle = isTarget ? '#ff8585' : '#f0c850';
    ctx.fillText(n.name, nx, ny - 10);
  });

  const px = (worldState.px / 100) * W, py = (worldState.py / 100) * H;
  ctx.beginPath(); ctx.arc(px, py, 11, 0, Math.PI * 2);
  ctx.fillStyle = '#141824'; ctx.fill();
  ctx.lineWidth = 2.5; ctx.strokeStyle = '#f0c850'; ctx.stroke();
  ctx.font = '13px sans-serif'; ctx.textAlign = 'center';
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
    if (stepDist < 2) return;

    const maxStep = 14;
    const ratio = stepDist > maxStep ? (maxStep / stepDist) : 1;
    worldState.px = Math.round((worldState.px + (tx - worldState.px) * ratio) * 10) / 10;
    worldState.py = Math.round((worldState.py + (ty - worldState.py) * ratio) * 10) / 10;

    const scoutBonus = getPassiveLevel('scouting') * 2;
    const vision = (hero.darkVision ? 16 : 12) + scoutBonus;
    worldState.fogCleared.push({ x: worldState.px, y: worldState.py, r: vision });
    if (worldState.fogCleared.length > 40) worldState.fogCleared.shift();

    worldState.timeSlot = ((worldState.timeSlot || 0) + 1) % 4;
    if (worldState.timeSlot === 0) advanceGameDay(1);
    if (!hero) return;

    const near = getNearestMapNode(worldState.px, worldState.py);
    updateWorldUI(); drawWorldCanvas(); saveAll();

    if (near) {
      addWorldLog('sys', 'Отряд прибыл в район: «' + near.name + '». ' + near.desc);
      if (near.id !== 'argus') {
        const reply = await callLiveMaster('world_travel', 'Отряд подошёл к локации «' + near.name + '» (' + near.desc + '). Время: ' + TIMES_OF_DAY[worldState.timeSlot] + '. Коротко опиши следы обитателей.');
        addWorldLog('gm', reply);
      }
      return;
    }

    const isNight = worldState.timeSlot === 3;
    const stealthReduce = getPassiveLevel('stealth') * 0.03;
    const ambushChance = Math.max(0.08, (isNight ? 0.45 : 0.25) - stealthReduce);
    if (Math.random() < ambushChance) {
      addWorldLog('sys', '⚠️ В пути отряд наткнулся на стаю пограничных волков!');
      startIsoBattle('road', 'Дорожная засада (Подступы)', isNight);
    } else {
      const reply = await callLiveMaster('world_travel', 'Отряд движется по диким землям Пограничья. Время: ' + TIMES_OF_DAY[worldState.timeSlot] + '. Коротко опиши обстановку.');
      addWorldLog('gm', reply);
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
  startIsoBattle(near.biome, near.name + ' (Подступы)', isNight);
}

function campRest() {
  const tIdx = hero.bag.findIndex(it => it.type === 'torch' && it.count > 0);
  if (tIdx === -1 && !hero.darkVision) return alert('Для безопасного привала нужен факел!');
  if (tIdx !== -1) { hero.bag[tIdx].count--; if (hero.bag[tIdx].count <= 0) hero.bag.splice(tIdx, 1); }
  hero.hp = Math.min(hero.maxHp, hero.hp + 3);
  (hero.party || []).forEach(p => { if (p.hp > 0) p.hp = Math.min(p.maxHp, p.hp + 2); });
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

async function worldFreeAction(actionText) {
  addWorldLog('me', actionText);
  if (actionText.toLowerCase().includes('осмотр')) gainPassiveXp('scouting', 1);
  const reply = await callLiveMaster('world_free', actionText);
  addWorldLog('gm', reply);
  if (reply.match(/\[REVEAL_MAP:(\d+)\]/i) || actionText.toLowerCase().includes('дерев')) {
    worldState.fogCleared.push({ x: worldState.px, y: worldState.py, r: 28 });
    gainPassiveXp('scouting', 1);
    drawWorldCanvas();
  }
  const hpMatch = reply.match(/\[HP:([+-]\d+)\]/i);
  if (hpMatch) hero.hp = Math.max(0, Math.min(hero.maxHp, hero.hp + parseInt(hpMatch[1], 10)));
  updateWorldUI(); saveAll();
}
}
function renderMercBoard() {
  const box = document.getElementById('mercList');
  const cnt = document.getElementById('tavernPartyCount');
  if (!box || !hero) return;
  if (cnt) cnt.innerText = 1 + (hero.party || []).length;
  box.innerHTML = '';
  marketMercs.forEach(m => {
    const hired = (hero.party || []).some(p => p.name === m.name);
    const row = document.createElement('div');
    row.className = 'inv-item';
    const info = m.icon + ' ' + m.name + ' (' + m.cls + ') — ' + m.cost + ' з. | Приём: ' + m.skill + ' Ур.' + m.skillLvl;
    row.innerHTML = '<div><b>' + info + '</b></div>';
    const b = document.createElement('button');
    b.className = 'btn ' + (hired ? '' : 'btn-gold');
    b.style.padding = '5px 8px';
    b.style.fontSize = '11px';
    b.innerText = hired ? 'В отряде' : 'Нанять';
    b.disabled = hired || hero.party.length >= 3;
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
  cnt.innerText = 1 + (hero.party || []).length;
  pl.innerHTML = '';
  const me = document.createElement('span');
  me.className = 'party-chip';
  me.innerHTML = '<b>' + hero.name + '</b> (' + hero.race + ')';
  pl.appendChild(me);
  (hero.party || []).forEach((p, idx) => {
    const ch = document.createElement('span');
    ch.className = 'party-chip';
    ch.innerHTML = '<b>' + p.name + '</b> (' + p.cls + ') <span style="color:#f28b8b;cursor:pointer;" onclick="hero.party.splice(' + idx + ',1);renderAllTabs()">×</span>';
    pl.appendChild(ch);
  });
}function renderPartyUI() {
  const cnt = document.getElementById('partyCount');
  const pl = document.getElementById('partyList');
  if (!cnt || !pl) return;
  cnt.innerText = 1 + (hero.party || []).length;
  pl.innerHTML = '';
  const me = document.createElement('span');
  me.className = 'party-chip';
  me.innerHTML = '<b>' + hero.name + '</b> (' + hero.race + ')';
  pl.appendChild(me);
  (hero.party || []).forEach((p, idx) => {
    const ch = document.createElement('span');
    ch.className = 'party-chip';
    ch.innerHTML = '<b>' + p.name + '</b> (' + p.cls + ') <span style="color:#f28b8b;cursor:pointer;" onclick="hero.party.splice(' + idx + ',1);renderAllTabs()">×</span>';
    pl.appendChild(ch);
  });
}
function renderPartyUI() {
  const cnt = document.getElementById('partyCount');
  const pl = document.getElementById('partyList');
  if (!cnt || !pl) return;
  cnt.innerText = 1 + (hero.party || []).length;
  pl.innerHTML = '';
  const me = document.createElement('span');
  me.className = 'party-chip';
  me.innerHTML = '<b>' + hero.name + '</b> (' + hero.race + ')';
  pl.appendChild(me);
  (hero.party || []).forEach((p, idx) => {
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

function enterOpenWorld() {
  if (hero.hp <= 0) return alert('Вы слишком тяжело ранены (0 HP)! Отдохните в таверне.');
  openMenuSub('screenWorld');
  document.getElementById('topBadge').innerText = 'Открытый мир: Пограничье';
  updateWorldUI();
  drawWorldCanvas();
  const log = document.getElementById('worldLog');
  if (log && !log.innerHTML.trim()) {
    addWorldLog('sys', 'Вы вышли за городские ворота Южного Пограничья. Нажмите в любую точку карты для перехода.');
  }
}

function getNearestMapNode(px, py) {
  let best = null, bestDist = 999;
  MAP_NODES.forEach(n => {
    const d = Math.hypot(n.x - px, n.y - py);
    if (d < bestDist) { bestDist = d; best = n; }
  });
  return bestDist <= 7.5 ? best : null;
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
    btnExp.innerText = 'Войти: ' + near.name;
  } else {
    btnExp.style.display = 'none';
  }
  const qTxt = activeQuest ? (activeQuest.currentKills + '/' + activeQuest.targetKills) : 'Нет';
  document.getElementById('worldBars').innerHTML = '<span class="exp-pill">Время: ' + timeStr + '</span> <span class="exp-pill">HP: ' + hero.hp + '/' + hero.maxHp + '</span> <span class="exp-pill">Контракт: ' + qTxt + '</span>';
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
  ctx.fillStyle = isNight ? 'rgba(6, 9, 18, 0.72)' : 'rgba(10, 12, 18, 0.48)';
  ctx.fillRect(0, 0, W, H);
  ctx.globalCompositeOperation = 'destination-out';
  (worldState.fogCleared || []).forEach(z => {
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
    if (stepDist < 2) return;

    const maxStep = 14;
    const ratio = stepDist > maxStep ? (maxStep / stepDist) : 1;
    worldState.px = Math.round((worldState.px + (tx - worldState.px) * ratio) * 10) / 10;
    worldState.py = Math.round((worldState.py + (ty - worldState.py) * ratio) * 10) / 10;

    const scoutBonus = getPassiveLevel('scouting') * 2;
    const vision = (hero.darkVision ? 16 : 12) + scoutBonus;
    worldState.fogCleared.push({ x: worldState.px, y: worldState.py, r: vision });
    if (worldState.fogCleared.length > 40) worldState.fogCleared.shift();

    worldState.timeSlot = ((worldState.timeSlot || 0) + 1) % 4;
    if (worldState.timeSlot === 0) advanceGameDay(1);
    if (!hero) return;

    const near = getNearestMapNode(worldState.px, worldState.py);
    updateWorldUI(); drawWorldCanvas(); saveAll();

    if (near) {
      addWorldLog('sys', 'Отряд прибыл в район: «' + near.name + '». ' + near.desc);
      if (near.id !== 'argus') {
        const reply = await callLiveMaster('world_travel', 'Отряд подошёл к локации «' + near.name + '». Время: ' + TIMES_OF_DAY[worldState.timeSlot] + '. Коротко опиши следы.');
        addWorldLog('gm', reply);
      }
      return;
    }

    const isNight = worldState.timeSlot === 3;
    const stealthReduce = getPassiveLevel('stealth') * 0.03;
    const ambushChance = Math.max(0.08, (isNight ? 0.45 : 0.25) - stealthReduce);
    if (Math.random() < ambushChance) {
      addWorldLog('sys', '⚠️ В пути отряд наткнулся на стаю пограничных волков!');
      startIsoBattle('road', 'Дорожная засада (Подступы)', isNight);
    } else {
      const reply = await callLiveMaster('world_travel', 'Отряд движется по диким землям Пограничья. Время: ' + TIMES_OF_DAY[worldState.timeSlot] + '. Коротко опиши обстановку.');
      addWorldLog('gm', reply);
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
  startIsoBattle(near.biome, near.name + ' (Подступы)', isNight);
}

function campRest() {
  const tIdx = hero.bag.findIndex(it => it.type === 'torch' && it.count > 0);
  if (tIdx === -1 && !hero.darkVision) return alert('Для безопасного привала нужен факел!');
  if (tIdx !== -1) { hero.bag[tIdx].count--; if (hero.bag[tIdx].count <= 0) hero.bag.splice(tIdx, 1); }
  hero.hp = Math.min(hero.maxHp, hero.hp + 3);
  (hero.party || []).forEach(p => { if (p.hp > 0) p.hp = Math.min(p.maxHp, p.hp + 2); });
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

async function worldFreeAction(actionText) {
  addWorldLog('me', actionText);
  if (actionText.toLowerCase().includes('осмотр')) gainPassiveXp('scouting', 1);
  const reply = await callLiveMaster('world_free', actionText);
  addWorldLog('gm', reply);
  if (reply.match(/\[REVEAL_MAP:(\d+)\]/i) || actionText.toLowerCase().includes('дерев')) {
    worldState.fogCleared.push({ x: worldState.px, y: worldState.py, r: 28 });
    gainPassiveXp('scouting', 1);
    drawWorldCanvas();
  }
  const hpMatch = reply.match(/\[HP:([+-]\d+)\]/i);
  if (hpMatch) hero.hp = Math.max(0, Math.min(hero.maxHp, hero.hp + parseInt(hpMatch[1], 10)));
  updateWorldUI(); saveAll();
}
let tradeState = { actorIdx: 0, give: [], take: [], merchantGold: 250 };

function openTradeModal() {
  tradeState.give = [];
  tradeState.take = [];
  tradeState.actorIdx = 0;
  const m = document.getElementById('tradeModal');
  if (m) m.classList.add('active');
  renderTradeModal();
}

function closeTradeModal() {
  const m = document.getElementById('tradeModal');
  if (m) m.classList.remove('active');
}

function switchTradeActor(dir) {
  const members = [hero, ...(hero.party || [])];
  tradeState.actorIdx = (tradeState.actorIdx + dir + members.length) % members.length;
  renderTradeModal();
}

function resetTradeOffer() {
  tradeState.give = [];
  tradeState.take = [];
  renderTradeModal();
}

function getSellPrice(it) {
  const isTrophy = it.type === 'trophy' || /шкура|клык|ухо|железа|трофей/i.test(it.name);
  return Math.max(1, it.sellPrice || (isTrophy ? (it.cost || 3) : Math.floor((it.cost || 4) / 2)));
}

function renderTradeModal() {
  const members = [hero, ...(hero.party || [])];
  const actor = members[tradeState.actorIdx] || hero;
  document.getElementById('tradeHeroName').innerText = actor.name + (actor.cls ? ' (' + actor.cls + ')' : '');
  document.getElementById('tradeHeroGold').innerText = hero.gold;
  document.getElementById('tradeMerchantGold').innerText = tradeState.merchantGold;

  const hBox = document.getElementById('tradeHeroItems');
  hBox.innerHTML = '';
  (hero.bag || []).forEach((it, bagIdx) => {
    if (it.equipped) return;
    const totalCnt = it.count || 1;
    const inOffer = tradeState.give.filter(x => x.bagIdx === bagIdx).length;
    const avail = totalCnt - inOffer;
    if (avail <= 0) return;
    const price = getSellPrice(it);
    const slot = document.createElement('div');
    slot.className = 'trade-slot';
    slot.innerHTML = '<span>' + it.name + (avail > 1 ? ' (x' + avail + ')' : '') + '</span><span class="trade-slot-price">+' + price + ' з.</span>';
    slot.onclick = () => {
      tradeState.give.push({ bagIdx, name: it.name, price });
      renderTradeModal();
    };
    hBox.appendChild(slot);
  });

  const mBox = document.getElementById('tradeMerchantItems');
  mBox.innerHTML = '';
  SHOP_ITEMS.forEach((it, shopIdx) => {
    const slot = document.createElement('div');
    slot.className = 'trade-slot';
    slot.innerHTML = '<span>' + it.name + '</span><span class="trade-slot-price">-' + it.cost + ' з.</span>';
    slot.onclick = () => {
      tradeState.take.push({ shopIdx, item: Object.assign({}, it), price: it.cost });
      renderTradeModal();
    };
    mBox.appendChild(slot);
  });

  const gList = document.getElementById('tradeGiveList');
  gList.innerHTML = '';
  let giveSum = 0;
  tradeState.give.forEach((g, idx) => {
    giveSum += g.price;
    const d = document.createElement('div');
    d.className = 'trade-slot';
    d.style.marginBottom = '4px';
    d.innerHTML = '<span>' + g.name + '</span><span class="trade-slot-price">+' + g.price + ' з. ✕</span>';
    d.onclick = () => { tradeState.give.splice(idx, 1); renderTradeModal(); };
    gList.appendChild(d);
  });

  const tList = document.getElementById('tradeTakeList');
  tList.innerHTML = '';
  let takeSum = 0;
  tradeState.take.forEach((t, idx) => {
    takeSum += t.price;
    const d = document.createElement('div');
    d.className = 'trade-slot';
    d.style.marginBottom = '4px';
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
  else bTxt.innerText = 'Равный бартер: 0з.';
}

function confirmTradeDeal() {
  if (!tradeState.give.length && !tradeState.take.length) return alert('Выложите товары на весы!');
  const giveSum = tradeState.give.reduce((s, x) => s + x.price, 0);
  const takeSum = tradeState.take.reduce((s, x) => s + x.price, 0);
  const diff = giveSum - takeSum;
  if (diff < 0 && hero.gold < Math.abs(diff)) return alert('Не хватает золота для доплаты! Нужно ' + Math.abs(diff) + ' з.');
  if (diff > 0 && tradeState.merchantGold < diff) return alert('У купца не хватает золота в казне!');

  const countsToRemove = {};
  tradeState.give.forEach(g => { countsToRemove[g.bagIdx] = (countsToRemove[g.bagIdx] || 0) + 1; });
  Object.keys(countsToRemove).sort((a, b) => b - a).forEach(idxStr => {
    const idx = parseInt(idxStr, 10);
    const rem = countsToRemove[idx];
    if (hero.bag[idx].count && hero.bag[idx].count > rem) hero.bag[idx].count -= rem;
    else hero.bag.splice(idx, 1);
  });

  tradeState.take.forEach(t => {
    const it = t.item;
    const ex = it.count ? hero.bag.find(x => x.name === it.name) : null;
    if (ex) ex.count += it.count;
    else hero.bag.push(Object.assign({}, it));
  });

  hero.gold += diff;
  tradeState.merchantGold -= diff;
  tradeState.give = [];
  tradeState.take = [];
  saveAll();
  renderAllTabs();
  renderTradeModal();
  alert('Сделка совершена! ' + (diff >= 0 ? ('Получено +' + diff + ' з.') : ('Уплачено ' + Math.abs(diff) + ' з.')));
}
function ensureSurvivalStats() { if (!hero) return; if (typeof hero.food !== 'number') hero.food = 100; if (typeof hero.water !== 'number') hero.water = 100; if (!hero.gotStarterFood) { hero.gotStarterFood = true; hero.bag.push({ name: 'Дорожный паёк (2 шт.)', type: 'food', val: 45, count: 2, cost: 3 }); hero.bag.push({ name: 'Бурдюк с водой (2 шт.)', type: 'water', val: 55, count: 2, cost: 2 }); } }

function consumeProvisions(kind) {
  ensureSurvivalStats();
  const idx = (hero.bag || []).findIndex(it => it.type === kind && (it.count || 1) > 0);
  if (idx === -1) return alert(kind === 'food' ? 'В рюкзаке нет еды!' : 'В рюкзаке нет воды!');
  const it = hero.bag[idx];
  const gain = it.val || 45;
  if (kind === 'food') hero.food = Math.min(100, hero.food + gain);
  else hero.water = Math.min(100, hero.water + gain);

  if (it.count && it.count > 1) it.count -= 1;
  else hero.bag.splice(idx, 1);

  saveAll();
  renderAllTabs();
  if (typeof updateWorldUI === 'function') updateWorldUI();
}

function spendTravelProvisions() {
  ensureSurvivalStats();
  const partyMult = 1 + (hero.party || []).length * 0.25;
  hero.food = Math.max(0, Math.round(hero.food - 7 * partyMult));
  hero.water = Math.max(0, Math.round(hero.water - 10 * partyMult));
  if (hero.food === 0 || hero.water === 0) {
    hero.hp = Math.max(1, hero.hp - 2);
    if (typeof addWorldLog === 'function') {
      addWorldLog('sys', '⚠️ Отряд страдает от голода или жажды (-2 HP)! Используйте паёк или воду.');
    }
  }
}
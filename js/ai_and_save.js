window.onerror = function(msg, url, line, col) {
  console.error('Ошибка игры:', url, line, col, msg);
};

let selectedRaceIdx = 0, selectedClassIdx = 0, selectedSchoolIdx = 0, testIdx = 0;
let hero = null, marketMercs = [];
let voiceCfg = JSON.parse(localStorage.getItem('argus_voice_cfg') || 'null') || { enabled: false, gmPitch: 0.9, gmRate: 1.0, npcPitch: 0.7 };
let questBoard = JSON.parse(localStorage.getItem('argus_quest_board') || 'null') || [];
let activeQuest = JSON.parse(localStorage.getItem('argus_active_quest') || 'null');
let completedQuestIds = JSON.parse(localStorage.getItem('argus_completed_quests') || '[]');
let forgeOrders = JSON.parse(localStorage.getItem('argus_forge_orders') || '[]');
let unlockedRecipes = JSON.parse(localStorage.getItem('argus_unlocked_recipes') || '[]');

let worldState = JSON.parse(localStorage.getItem('argus_world_state') || 'null') || {
  px: 71, py: 76, timeSlot: 0, fogCleared: [{ x: 71, y: 76, r: 16 }], history: []
};
const TIMES_OF_DAY = ['Утро', 'День', 'Вечер', 'Ночь'];

let battleState = {
  active: false, biome: 'road', stage: 1, lairBiome: null, round: 1, activeUnitIdx: 0,
  selectedSkillIdx: -1, light: true, scroll: true, killsThisRun: 0,
  terrain: [], units: [], history: []
};

function saveAll() {
  if (hero) localStorage.setItem('argus_hero_save', JSON.stringify(hero));
  localStorage.setItem('argus_quest_board', JSON.stringify(questBoard));
  localStorage.setItem('argus_active_quest', JSON.stringify(activeQuest));
  localStorage.setItem('argus_completed_quests', JSON.stringify(completedQuestIds));
  localStorage.setItem('argus_forge_orders', JSON.stringify(forgeOrders));
  localStorage.setItem('argus_unlocked_recipes', JSON.stringify(unlockedRecipes));
  localStorage.setItem('argus_world_state', JSON.stringify(worldState));
}

function advanceGameDay(days = 1) {
  if (!hero) return;
  hero.day = (hero.day || 1) + days;
  worldState.timeSlot = 0;
  ensureQuestBoard();

  // Проверка 3-дневной инфекции от укуса волка
  if (hero.infection) {
    hero.infection.daysLeft -= days;
    if (hero.infection.daysLeft <= 0) {
      hero.hp = 0;
      saveAll();
      alert('💀 Инфекция от укуса волка достигла сердца. Герой погиб от заражения крови...');
      deleteHeroNoConfirm();
      return;
    } else {
      alert('🤢 Лихорадка усиливается! От инфекции (' + hero.infection.part + ') осталось жить дней: ' + hero.infection.daysLeft + '. Срочно обратитесь в Храм Матери-Земли!');
    }
  }
  saveAll();
}

function deleteHeroNoConfirm() {
  localStorage.removeItem('argus_hero_save');
  localStorage.removeItem('argus_active_quest');
  localStorage.removeItem('argus_forge_orders');
  hero = null;
  openMenuSub('screenMenu');
}

function getPassiveLevel(id) {
  if (!hero || !hero.passives) return 0;
  const p = hero.passives.find(x => x.id === id);
  return p ? p.lvl : 0;
}

function gainPassiveXp(id, amount = 1) {
  if (!hero) return;
  if (!hero.passives) hero.passives = [];
  let p = hero.passives.find(x => x.id === id);
  if (!p) {
    const tpl = PASSIVE_SKILLS_DB.find(x => x.id === id);
    if (!tpl) return;
    p = { id: tpl.id, name: tpl.name, desc: tpl.desc, lvl: 1, xp: 0 };
    hero.passives.push(p);
    const openMsg = '📘 Открыт пассивный навык: «' + p.name + '» (Ур. 1)!';
    if (battleState.active) addExpLog('sys', openMsg);
    else if (typeof addWorldLog === 'function') addWorldLog('sys', openMsg);
  }
  if (p.lvl >= 10) return;
  const mult = hero.race === 'Человек' ? 1.15 : 1;
  p.xp = Math.round(((p.xp || 0) + amount * mult) * 10) / 10;
  const need = p.lvl * 4;
  if (p.xp >= need) {
    p.xp = 0; p.lvl++;
    const msg = '🌟 Пассивный навык «' + p.name + '» вырос до Ур. ' + p.lvl + '!';
    if (battleState.active) addExpLog('sys', msg);
    else if (typeof addWorldLog === 'function') addWorldLog('sys', msg);
  }
}

function gainSkillXp(sk, amount = 1, ownerName = null) {
  if (!sk || (sk.lvl || 1) >= 10) return;
  const mult = (!ownerName && hero && hero.race === 'Человек') ? 1.15 : 1;
  sk.xp = Math.round(((sk.xp || 0) + amount * mult) * 10) / 10;
  const need = (sk.lvl || 1) * 3;
  if (sk.xp >= need) {
    sk.xp = 0; sk.lvl = (sk.lvl || 1) + 1;
    const who = ownerName ? (' у ' + ownerName) : '';
    const msg = '✨ Приём «' + sk.name + '»' + who + ' вырос до Ур. ' + sk.lvl + '!';
    if (battleState.active) addExpLog('sys', msg);
    else if (typeof addWorldLog === 'function') addWorldLog('sys', msg);
  }
}

let cachedRuVoices = [];
let voiceQueueTimer = null;
let currentNeuroAudio = null;

function loadRuVoices() {
  if (!('speechSynthesis' in window)) return [];
  const all = window.speechSynthesis.getVoices() || [];
  cachedRuVoices = all.filter(v => /ru/i.test(v.lang));
  const sel = document.getElementById('voiceSelect');
  if (sel) {
    const curVal = voiceCfg.voiceURI || '';
    sel.innerHTML =
      '<option value="">Авто (Лучший рабочий голос)</option>' +
      '<option value="neuro_male">🎙️ Нейро-голос: Мужской (Клон)</option>' +
      '<option value="neuro_female">🎙️ Нейро-голос: Женский (Клон)</option>';
    cachedRuVoices.forEach(v => {
      const opt = document.createElement('option');
      opt.value = v.voiceURI;
      opt.textContent = v.name.replace(/Microsoft |Google |Online \(Natural\) - /g, '');
      sel.appendChild(opt);
    });
    if (curVal) sel.value = curVal;
  }
  return cachedRuVoices;
}
if ('speechSynthesis' in window) {
  window.speechSynthesis.onvoiceschanged = loadRuVoices;
  setTimeout(loadRuVoices, 300);
}

function pickBestRuVoice(preferFemale = false) {
  const list = cachedRuVoices.length ? cachedRuVoices : loadRuVoices();
  if (!list.length) return null;
  if (voiceCfg.voiceURI && !voiceCfg.voiceURI.startsWith('neuro_')) {
    const chosen = list.find(v => v.voiceURI === voiceCfg.voiceURI);
    if (chosen) return chosen;
  }
  const femaleOrder = [/irina|ирина/i, /milena|милена/i, /svetlana|светлана/i, /google/i];
  const maleOrder = [/pavel|павел/i, /yuri|юрий/i, /dmitry|дмитрий/i, /google/i, /irina|ирина/i];
  const order = preferFemale ? femaleOrder : maleOrder;
  for (let i = 0; i < order.length; i++) {
    const match = list.find(v => order[i].test(v.name));
    if (match) return match;
  }
  return list[0];
}

function applyVoicePreset(preset) {
  if (preset === 'chronicler') {
    voiceCfg.gmPitch = 0.8; voiceCfg.gmRate = 0.95; voiceCfg.gmPause = 300; voiceCfg.gmVol = 100;
    voiceCfg.npcPitch = 0.95; voiceCfg.npcRate = 1.05; voiceCfg.preferFemale = false;
  } else if (preset === 'alice') {
    voiceCfg.gmPitch = 1.1; voiceCfg.gmRate = 1.05; voiceCfg.gmPause = 150; voiceCfg.gmVol = 100;
    voiceCfg.npcPitch = 0.9; voiceCfg.npcRate = 1.05; voiceCfg.preferFemale = true;
    const fem = pickBestRuVoice(true);
    if (fem && !String(voiceCfg.voiceURI || '').startsWith('neuro_')) voiceCfg.voiceURI = fem.voiceURI;
  } else if (preset === 'tavern') {
    voiceCfg.gmPitch = 1.0; voiceCfg.gmRate = 1.1; voiceCfg.gmPause = 100; voiceCfg.gmVol = 100;
    voiceCfg.npcPitch = 0.9; voiceCfg.npcRate = 1.15; voiceCfg.preferFemale = false;
  } else if (preset === 'demon') {
    voiceCfg.gmPitch = 0.55; voiceCfg.gmRate = 0.82; voiceCfg.gmPause = 400; voiceCfg.gmVol = 100;
    voiceCfg.npcPitch = 0.7; voiceCfg.npcRate = 0.9; voiceCfg.preferFemale = false;
  }
  syncVoiceInputsFromCfg();
  localStorage.setItem('argus_voice_cfg', JSON.stringify(voiceCfg));
  testVoice('gm');
}

function syncVoiceInputsFromCfg() {
  const setVal = (id, val, txtId) => {
    const el = document.getElementById(id);
    if (el && val !== undefined) el.value = val;
    const tx = document.getElementById(txtId);
    if (tx && val !== undefined) tx.innerText = val;
  };
  if (document.getElementById('voiceEnabled')) document.getElementById('voiceEnabled').checked = !!voiceCfg.enabled;
  setVal('gmPitch', voiceCfg.gmPitch ?? 0.9, 'gmPitchVal');
  setVal('gmRate', voiceCfg.gmRate ?? 1.0, 'gmRateVal');
  setVal('gmPause', voiceCfg.gmPause ?? 250, 'gmPauseVal');
  setVal('gmVol', voiceCfg.gmVol ?? 100, 'gmVolVal');
  setVal('npcPitch', voiceCfg.npcPitch ?? 0.85, 'npcPitchVal');
  setVal('npcRate', voiceCfg.npcRate ?? 1.05, 'npcRateVal');
  const sel = document.getElementById('voiceSelect');
  if (sel && voiceCfg.voiceURI !== undefined) sel.value = voiceCfg.voiceURI;
}

function saveVoiceSettings() {
  voiceCfg.enabled = document.getElementById('voiceEnabled').checked;
  voiceCfg.gmPitch = parseFloat(document.getElementById('gmPitch').value);
  voiceCfg.gmRate = parseFloat(document.getElementById('gmRate').value);
  voiceCfg.gmPause = parseInt(document.getElementById('gmPause')?.value || '250', 10);
  voiceCfg.gmVol = parseInt(document.getElementById('gmVol')?.value || '100', 10);
  voiceCfg.npcPitch = parseFloat(document.getElementById('npcPitch').value);
  voiceCfg.npcRate = parseFloat(document.getElementById('npcRate')?.value || '1.05', 10);
  const sel = document.getElementById('voiceSelect');
  if (sel) voiceCfg.voiceURI = sel.value;
  syncVoiceInputsFromCfg();
  localStorage.setItem('argus_voice_cfg', JSON.stringify(voiceCfg));
}

function stopVoice() {
  if (voiceQueueTimer) { clearTimeout(voiceQueueTimer); voiceQueueTimer = null; }
  if (currentNeuroAudio) {
    try { currentNeuroAudio.pause(); currentNeuroAudio.src = ''; } catch (e) {}
    currentNeuroAudio = null;
  }
  if ('speechSynthesis' in window) window.speechSynthesis.cancel();
}

async function speakText(who, text) {
  if (!voiceCfg.enabled) return;
  stopVoice();
  const clean = text
    .replace(/\[[^\]]+\]/g, '')
    .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (!clean) return;

  const vol = Math.max(0.1, Math.min(1, (voiceCfg.gmVol ?? 100) / 100));
  const baseRate = who === 'npc' ? (voiceCfg.npcRate || 1.05) : (voiceCfg.gmRate || 1.0);

  if (voiceCfg.voiceURI === 'neuro_male' || voiceCfg.voiceURI === 'neuro_female') {
    try {
      const gender = voiceCfg.voiceURI === 'neuro_female' ? 'female' : 'male';
      const ttsUrl = ['http://', '127.0.0.1', ':5055/tts'].join('');
      const res = await fetch(ttsUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: clean, gender, speed: baseRate })
      });
      if (res.ok) {
        const blob = await res.blob();
        const url = URL.createObjectURL(blob);
        const audio = new Audio(url);
        audio.volume = vol;
        audio.onended = () => URL.revokeObjectURL(url);
        currentNeuroAudio = audio;
        await audio.play();
        return;
      }
    } catch (e) {}
  }

  if (!('speechSynthesis' in window)) return;
  const chunks = clean.split(/(?<=[.!?…])\s+/).filter(Boolean);
  const pauseMs = who === 'npc' ? Math.round((voiceCfg.gmPause || 250) * 0.6) : (voiceCfg.gmPause ?? 250);

  let idx = 0;
  const speakNextChunk = (useSelectedVoice = true) => {
    if (idx >= chunks.length) return;
    const phrase = chunks[idx];
    const u = new SpeechSynthesisUtterance(phrase);
    u.lang = 'ru-RU';
    if (useSelectedVoice) {
      const bestVoice = pickBestRuVoice(!!voiceCfg.preferFemale);
      if (bestVoice) u.voice = bestVoice;
    } else {
      const fallback = (cachedRuVoices || []).find(v => !/online|natural|дмитрий|светлана|dmitry|svetlana/i.test(v.name));
      if (fallback) u.voice = fallback;
    }
    const basePitch = who === 'npc' ? (voiceCfg.npcPitch || 0.85) : (voiceCfg.gmPitch || 0.9);
    u.pitch = phrase.endsWith('?') ? Math.min(1.6, basePitch + 0.08) : phrase.endsWith('!') ? Math.min(1.6, basePitch + 0.05) : basePitch;
    u.rate = baseRate;
    u.volume = vol;

    u.onend = () => {
      idx++;
      if (idx < chunks.length) {
        voiceQueueTimer = setTimeout(() => speakNextChunk(useSelectedVoice), pauseMs);
      }
    };
    u.onerror = () => {
      if (useSelectedVoice) {
        window.speechSynthesis.cancel();
        speakNextChunk(false);
      }
    };
    window.speechSynthesis.speak(u);
  };

  speakNextChunk(true);
}

function testVoice(who) {
  const prev = voiceCfg.enabled;
  voiceCfg.enabled = true;
  speakText(
    who,
    who === 'npc'
      ? 'Добро пожаловать в таверну Щит Аргуса, путник! Что налить после дороги?'
      : 'Боги кидают кости... А мы считаем факелы во тьме Пограничья!'
  );
  voiceCfg.enabled = prev;
}
   
function copyContacts() {
  const txt = 'Почта: ' + CONTACTS.email + ' | ВК: ' + CONTACTS.vk;
  if (navigator.clipboard) navigator.clipboard.writeText(txt);
  alert('Скопировано: ' + txt);
}

function toggleApiInput() {
  const mode = document.getElementById('aiMode').value;
  document.getElementById('apiKeyWrap').style.display = mode === 'demo' ? 'none' : 'block';
}

async function callLiveMaster(mode, userText) {
  const aiMode = localStorage.getItem('argus_ai_mode') || 'proxyapi';
  const testKey = atob('c2stM1ZuVUFmRzhaaVFOM3ZyRGRWdlRHamxYaWFjanI1eVU=');
  const apiKey = (localStorage.getItem('argus_api_key') || testKey).trim();
  const customModel = (localStorage.getItem('argus_ai_model') || '').trim();
  const roll = Math.floor(Math.random() * 20) + 1;
  if (aiMode !== 'demo' && apiKey) {
    const endpoints = {
      proxyapi: { url: 'https://api.proxyapi.ru' + '/v1/chat/completions', model: customModel || 'gpt-4o-mini' },
      openrouter: { url: 'https://' + 'openrouter' + '.ai/api/v1/chat/completions', model: customModel || 'openai/gpt-4o-mini' },
      deepseek: { url: 'https://' + 'api.deepseek' + '.com/chat/completions', model: customModel || 'deepseek-chat' }
    };
    const cfg = endpoints[aiMode] || endpoints.proxyapi;
    const nearNode = typeof getNearestMapNode === 'function' ? getNearestMapNode(worldState.px, worldState.py) : null;
    const locContext = nearNode ? (nearNode.name + ' (' + nearNode.desc + ')') : 'Дикие земли Пограничья';
    const questContext = activeQuest ? ('Активный контракт: ' + activeQuest.title) : 'Свободная разведка';
    const socialBonus = (hero.equipped && hero.equipped.head && hero.equipped.head.socialBonus ? hero.equipped.head.socialBonus : 0) +
      (hero.equipped && hero.equipped.chest && hero.equipped.chest.socialBonus ? hero.equipped.chest.socialBonus : 0);

    let sysPrompt = '';
    if (mode === 'tavern') {
      sysPrompt = `Ты — Гаррет, опытный ветеран-наёмник и хозяин таверны и гильдии «Щит Аргуса» в пограничном городе.
Собеседник: ${hero.name} (${hero.race}, ${hero.cls}, Ранг: ${getRankObj(hero.rep || 0).name}, Золото: ${hero.gold} з., Бонус уважения стражи: +${socialBonus}).
Текущий контракт: ${questContext}.
Отвечай живым, характерным голосом сурового, но справедливого трактирщика (2–4 предложения, строго на русском языке). Можешь рассказать свежие слухи Пограничья, дать совет по снаряжению, зельям или монстрам, отреагировать на реплику игрока.`;
    } else if (mode === 'board_gen') {
      sysPrompt = 'Ты — писарь гильдии «Щит Аргуса». Отвечай строго валидным JSON-массивом без лишних пояснений.';
    } else {
      sysPrompt = `Ты — суровый тактический Мастер настольной RPG (дух Goblin Slayer и Darkest Dungeon).
Место: ${locContext}. Время: ${TIMES_OF_DAY[worldState.timeSlot || 0]}. ${questContext}.
Герой: ${hero.name} (${hero.race}, ${hero.cls}), Восприятие: ${hero.stats['Восприятие'] || 1}. Бросок d20 = ${roll}.
ПРАВИЛА:
1. Пиши строго на русском, 3–4 конкретных предложения без поэтической воды.
2. Опирайся на d20 (${roll}) и учитывай прошлые реплики диалога.
3. Разрешённые теги в конце: [NEW_SKILL:Название|Описание], [HP:+X], [HP:-X], [GOLD:+X], [REVEAL_MAP], [MOVE:id], [AMBUSH:biом], [CHOICES: Вар1 | Вар2 | Вар3 | Вар4].`;
    }

    if (!hero.tavernHistory) hero.tavernHistory = [];
    if (!worldState.history) worldState.history = [];
    if (!battleState.history) battleState.history = [];
    const historyArr = mode === 'tavern' ? hero.tavernHistory : (battleState.active ? battleState.history : worldState.history);
    const userContent = (mode === 'tavern' || mode === 'board_gen') ? userText : (userText + ' (Бросок d20: ' + roll + ')');
    const apiMessages = mode === 'board_gen'
      ? [{ role: 'system', content: sysPrompt }, { role: 'user', content: userContent }]
      : [{ role: 'system', content: sysPrompt }].concat(historyArr.slice(-6)).concat([{ role: 'user', content: userContent }]);

    try {
      const res = await fetch(cfg.url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + apiKey },
        body: JSON.stringify({ model: cfg.model, messages: apiMessages, temperature: 0.7, max_tokens: 700 })
      });
      if (res.ok) {
        const data = await res.json();
        const reply = data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content;
        if (reply) {
          if (mode !== 'board_gen') {
            historyArr.push({ role: 'user', content: userText });
            historyArr.push({ role: 'assistant', content: reply });
            if (historyArr.length > 12) historyArr.splice(0, 2);
            saveAll();
          }
          return reply;
        }
      } else {
        const errText = await res.text().catch(() => '');
        console.warn('API error:', res.status, errText);
        if (mode === 'tavern') {
          return 'Гаррет хмурится (Ошибка API ' + res.status + ' — проверьте баланс или ключ в Настройках ИИ-Мастера): «Связь с магистрами гильдии сейчас прервана...»';
        }
      }
    } catch (e) {
      console.warn('Network error:', e);
      return '[Ошибка сети] ' + fallbackReply(mode, userText, roll);
    }
  }
  return fallbackReply(mode, userText, roll);
}

function fallbackReply(mode, userText, roll) {
  const low = userText.toLowerCase();
  if (mode === 'tavern') {
    const rumors = [
      'Гаррет понижает голос: «Говорят, у Затопленных руин ночью видели бледные огни. Без святой воды и факелов туда лучше не соваться».',
      'Гаррет ставит на стойку кружку эля: «Хобгоблин в лесу утащил старый двуручник у одного из паладинов. Клинок проклят, но жрец в Храме знает, как его очистить».',
      'Гаррет кивает на доску объявлений: «Начни с простых заказов у Старого тракта, подкопи золота на кольчугу и щит — в Пограничье слабых не жалеют».'
    ];
    return rumors[Math.floor(Math.random() * rumors.length)];
  }
  if (low.includes('дерев') || low.includes('уступ')) {
    return roll >= 8
      ? 'Бросок разведки (d20: ' + roll + '): Вы забрались наверх и оглядели окрестности. Туман войны рассеялся! [REVEAL_MAP:3]'
      : 'Бросок разведки (d20: ' + roll + '): Сук хрустнул под ногой, вы сорвались вниз и ушиблись! [HP:-2]';
  }
  if (mode === 'battle_free' && roll >= 14) {
    return 'Бросок тактики (d20: ' + roll + '): Ваш нестандартный манёвр сработал блестяще! [NEW_SKILL:Хитрый выпад|Нестандартный тактический приём в обход защиты]';
  }
  return 'Бросок разведки (d20: ' + roll + '): На сырой земле видны свежие отпечатки волчьих лап, уходящие в сторону зарослей.';
}
/* === ЗВУКОВЫЕ ЭФФЕКТЫ (WEB AUDIO API БЕЗ ВНЕШНИХ ФАЙЛОВ) === */
let sfxEnabled = localStorage.getItem('argus_sfx_enabled') !== 'false';
let sharedAudioCtx = null;

function getSfxCtx() {
  if (!sharedAudioCtx) {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (Ctx) sharedAudioCtx = new Ctx();
  }
  if (sharedAudioCtx && sharedAudioCtx.state === 'suspended') {
    sharedAudioCtx.resume().catch(() => {});
  }
  return sharedAudioCtx;
}

function toggleGameSfx() {
  sfxEnabled = !sfxEnabled;
  localStorage.setItem('argus_sfx_enabled', sfxEnabled ? 'true' : 'false');
  const btn = document.getElementById('btnSfxToggle');
  if (btn) btn.innerText = sfxEnabled ? '🔊' : '🔇';
  if (sfxEnabled) playSfx('coin');
}

function playSfx(type) {
  if (!sfxEnabled) return;
  try {
    const ctx = getSfxCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);

    if (type === 'coin') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(1320, now);
      osc.frequency.setValueAtTime(1760, now + 0.07);
      gain.gain.setValueAtTime(0.14, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
      osc.start(now); osc.stop(now + 0.28);
    } else if (type === 'hit') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(280, now);
      osc.frequency.exponentialRampToValueAtTime(65, now + 0.16);
      gain.gain.setValueAtTime(0.18, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.17);
      osc.start(now); osc.stop(now + 0.17);
    } else if (type === 'bow') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(520, now);
      osc.frequency.exponentialRampToValueAtTime(160, now + 0.14);
      gain.gain.setValueAtTime(0.15, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
      osc.start(now); osc.stop(now + 0.15);
    } else if (type === 'block') {
      osc.type = 'square';
      osc.frequency.setValueAtTime(150, now);
      osc.frequency.exponentialRampToValueAtTime(55, now + 0.11);
      gain.gain.setValueAtTime(0.12, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
      osc.start(now); osc.stop(now + 0.12);
    } else if (type === 'magic' || type === 'heal') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(type === 'heal' ? 440 : 587, now);
      osc.frequency.exponentialRampToValueAtTime(type === 'heal' ? 880 : 1174, now + 0.32);
      gain.gain.setValueAtTime(0.14, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.34);
      osc.start(now); osc.stop(now + 0.34);
    } else if (type === 'forge') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(980, now);
      osc.frequency.exponentialRampToValueAtTime(420, now + 0.25);
      gain.gain.setValueAtTime(0.18, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
      osc.start(now); osc.stop(now + 0.26);
    } else if (type === 'dice') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(340, now);
      osc.frequency.setValueAtTime(460, now + 0.06);
      osc.frequency.setValueAtTime(390, now + 0.12);
      gain.gain.setValueAtTime(0.12, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
      osc.start(now); osc.stop(now + 0.18);
    }
  } catch (e) {}
}

document.addEventListener('DOMContentLoaded', () => {
  const topRes = document.getElementById('topResources');
  if (topRes && topRes.parentElement && !document.getElementById('btnSfxToggle')) {
    const b = document.createElement('button');
    b.id = 'btnSfxToggle';
    b.className = 'btn';
    b.style.cssText = 'padding:2px 6px; font-size:12px; margin-left:4px;';
    b.title = 'Включить/выключить звуковые эффекты';
    b.innerText = sfxEnabled ? '🔊' : '🔇';
    b.onclick = toggleGameSfx;
    topRes.parentElement.appendChild(b);
  }
});
const ENCRYPTED_TESTER_KEY = 'HVIbWv97ILzLW3f5I786RLLlSyWkgB9RA4q1HwoBmd5O0FiY3ezWwQzRSdcB6XB3B2YUQf1F3oJEFdbCwUpP2GNds30MY9FMfKsIB3U0mw==';

async function unlockMasterKeyByPassword(passInput) {
  const pass = (passInput || prompt('Введите секретный пароль тестера для активации ИИ-Мастера:') || '').trim();
  if (!pass) return false;
  try {
    const raw = Uint8Array.from(atob(ENCRYPTED_TESTER_KEY), c => c.charCodeAt(0));
    const salt = raw.slice(0, 16);
    const iv = raw.slice(16, 28);
    const data = raw.slice(28);
    const enc = new TextEncoder();
    const km = await crypto.subtle.importKey('raw', enc.encode(pass), 'PBKDF2', false, ['deriveKey']);
    const aesKey = await crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: 100000, hash: 'SHA-256' }, km, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
    const dec = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, aesKey, data);
    const unlockedKey = new TextDecoder().decode(dec);
    if (unlockedKey && unlockedKey.startsWith('sk-')) {
      localStorage.setItem('argus_api_key', unlockedKey);
      localStorage.setItem('argus_ai_mode', 'proxyapi');
      alert('🔓 Пароль принят! Живой ИИ-Мастер и Гаррет активированы.');
      return true;
    }
  } catch (e) {
    alert('❌ Неверный пароль тестера!');
  }
  return false;
}

// === SDK ВК И ЯНДЕКС + РЕКЛАМА ===
let ysdkInstance = null;
let vkBridgeReady = false;
let dmgBuffUntil = parseInt(localStorage.getItem('argus_dmg_buff_until') || '0', 10);

window.addEventListener('load', () => {
  if (typeof vkBridge !== 'undefined' && vkBridge.send) {
    vkBridge.send('VKWebAppInit').then(() => {
      vkBridgeReady = true;
      vkBridge.send('VKWebAppCheckNativeAds', { ad_format: 'reward' }).catch(() => {});
    }).catch(() => {});
  }
  if (typeof YaGames !== 'undefined') {
    YaGames.init().then(ysdk => {
      ysdkInstance = ysdk;
      if (ysdk.features && ysdk.features.LoadingAPI) ysdk.features.LoadingAPI.ready();
    }).catch(() => {});
  }
});

function getDmgBuffRemainingSec() {
  return Math.max(0, Math.floor((dmgBuffUntil - Date.now()) / 1000));
}

function activateDamageBuff10Min() {
  dmgBuffUntil = Date.now() + 10 * 60 * 1000;
  localStorage.setItem('argus_dmg_buff_until', String(dmgBuffUntil));
  if (typeof playSfx === 'function') playSfx('magic');
  if (typeof updateWorldUI === 'function') updateWorldUI();
}

function showRewardedBonus(rewardType, onRewardSuccess) {
  const grant = () => {
    if (typeof onRewardSuccess === 'function') onRewardSuccess();
    if (typeof saveAll === 'function') saveAll();
    if (typeof renderAllTabs === 'function') renderAllTabs();
    if (typeof updateWorldUI === 'function') updateWorldUI();
  };

  if (vkBridgeReady && typeof vkBridge !== 'undefined') {
    vkBridge.send('VKWebAppShowNativeAds', { ad_format: 'reward' })
      .then(data => {
        if (data && data.result) {
          grant();
          vkBridge.send('VKWebAppCheckNativeAds', { ad_format: 'reward' }).catch(() => {});
        } else {
          alert('Ролик не досмотрен до конца.');
        }
      })
      .catch(() => alert('Реклама ВК сейчас недоступна.'));
  } else if (ysdkInstance && ysdkInstance.adv && ysdkInstance.adv.showRewardedVideo) {
    ysdkInstance.adv.showRewardedVideo({
      callbacks: {
        onRewarded: () => grant(),
        onError: () => alert('Реклама сейчас недоступна.')
      }
    });
  } else if (confirm('🎬 [Тест рекламы]\nПолучить награду?')) {
    grant();
  }
}
setInterval(() => {
  const sec = getDmgBuffRemainingSec();
  const topRes = document.getElementById('topResources');
  if (!topRes) return;
  const oldTag = document.getElementById('dmgBuffTimerBadge');
  if (sec > 0) {
    const m = String(Math.floor(sec / 60)).padStart(2, '0');
    const s = String(sec % 60).padStart(2, '0');
    if (!oldTag) {
      const span = document.createElement('span');
      span.id = 'dmgBuffTimerBadge';
      span.style.cssText = 'color:#ff9f43; font-weight:bold; margin-left:6px;';
      span.innerText = '🔥 +10% урон (' + m + ':' + s + ')';
      topRes.parentElement.insertBefore(span, topRes.nextSibling);
    } else {
      oldTag.innerText = '🔥 +10% урон (' + m + ':' + s + ')';
    }
  } else if (oldTag) {
    oldTag.remove();
  }
}, 1000);
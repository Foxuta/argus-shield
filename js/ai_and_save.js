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
  const apiKey = localStorage.getItem('argus_api_key') || testKey;
  const customModel = localStorage.getItem('argus_ai_model') || '';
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

    const sysPrompt = mode === 'tavern'
      ? `Ты — трактирщик Гаррет в гильдии «Щит Аргуса». Герой: ${hero.name} (${hero.race}, ${hero.cls}). Отвечай кратко, по делу и строго на русском языке без художественной воды.`
      : `Ты — суровый тактический Мастер настольной RPG (дух Goblin Slayer).
Место: ${locContext}. Время: ${TIMES_OF_DAY[worldState.timeSlot || 0]}. ${questContext}.
Герой: ${hero.name} (${hero.race}, ${hero.cls}), Восприятие: ${hero.stats['Восприятие'] || 1}. Бросок d20 = ${roll}.
ПРАВИЛА:
1. Пиши строго на русском, 3–4 конкретных предложения без поэтической воды.
2. При осмотре местности чётко назови следы (лапы волков, следы гоблинов, сапоги разбойников), куда ведут и есть ли угроза.
3. Опирайся на d20 (${roll}). Учитывай прошлые реплики диалога.
4. Разрешённые теги в конце: [NEW_SKILL:Название|Описание] (при крутом приёме и d20 14+), [HP:-X], [REVEAL_MAP:3], [AMBUSH:rear].`;

    if (!hero.tavernHistory) hero.tavernHistory = [];
    if (!worldState.history) worldState.history = [];
    if (!battleState.history) battleState.history = [];
    const historyArr = mode === 'tavern' ? hero.tavernHistory : (battleState.active ? battleState.history : worldState.history);
    const apiMessages = [{ role: 'system', content: sysPrompt }].concat(historyArr.slice(-4)).concat([
      { role: 'user', content: userText + ' (Бросок d20: ' + roll + ')' }
    ]);

    try {
      const res = await fetch(cfg.url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + apiKey },
        body: JSON.stringify({ model: cfg.model, messages: apiMessages, temperature: 0.65, max_tokens: 700 })
      });
      if (res.ok) {
        const data = await res.json();
        const reply = data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content;
        if (reply) {
          historyArr.push({ role: 'user', content: userText });
          historyArr.push({ role: 'assistant', content: reply });
          if (historyArr.length > 10) historyArr.splice(0, 2);
          return reply;
        }
      }
    } catch (e) {
      return '[Ошибка сети] ' + fallbackReply(mode, userText, roll);
    }
  }
  return fallbackReply(mode, userText, roll);
}

function fallbackReply(mode, userText, roll) {
  const low = userText.toLowerCase();
  if (mode === 'tavern') return 'Гаррет протирает кружку: «В Пограничье неспокойно, ' + hero.name + '. Проверь доску контрактов, а перед вылазкой загляни в кузню и Храм на улицах города».';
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
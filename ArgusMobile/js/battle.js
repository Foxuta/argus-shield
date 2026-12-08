const HEX_COLS = 7, HEX_ROWS = 5, HEX_R = 38;
const arenaBgCache = {};
let floatingTexts = [];

function getArenaBgImage(biome) {
  let key = 'forest';
  if (biome === 'lair_entrance') key = 'lair_entrance';
  else if (biome === 'cave' || biome === 'lair_wolf' || biome === 'mountain') key = 'cave';
  else if (biome === 'swamp' || biome === 'flooded') key = 'swamp';

  if (!arenaBgCache[key]) {
    const img = new Image();
    img.src = 'images/arena_' + key + '.png';
    img.onload = () => { if (battleState.active) drawIsoArena(); };
    arenaBgCache[key] = img;
  }
  return arenaBgCache[key];
}

function addFloatingText(gx, gy, text, color = '#ff5555') {
  floatingTexts.push({ gx, gy, text, color, alpha: 1.0, offsetY: 0 });
  if (floatingTexts.length === 1) requestAnimationFrame(animateFloatingTexts);
}

function animateFloatingTexts() {
  if (!floatingTexts.length) return;
  floatingTexts.forEach(ft => { ft.offsetY -= 0.7; ft.alpha -= 0.025; });
  floatingTexts = floatingTexts.filter(ft => ft.alpha > 0);
  if (battleState.active) drawIsoArena();
  if (floatingTexts.length) requestAnimationFrame(animateFloatingTexts);
}

function hexToScreen(col, row) {
  const ox = 82, oy = 68;
  const dx = HEX_R * 1.65;
  const dy = HEX_R * 1.18;
  const sx = ox + col * dx + (row % 2 === 1 ? dx * 0.5 : 0);
  const sy = oy + row * dy;
  return { sx, sy };
}

function screenToHex(mx, my) {
  let best = null, minD = 9999;
  for (let r = 0; r < HEX_ROWS; r++) {
    for (let c = 0; c < HEX_COLS; c++) {
      const { sx, sy } = hexToScreen(c, r);
      const d = Math.hypot(mx - sx, my - sy);
      if (d < minD) { minD = d; best = { gx: c, gy: r }; }
    }
  }
  return minD <= HEX_R * 0.95 ? best : null;
}

function hexDist(c1, r1, c2, r2) {
  const x1 = c1 - Math.floor(r1 / 2), z1 = r1, y1 = -x1 - z1;
  const x2 = c2 - Math.floor(r2 / 2), z2 = r2, y2 = -x2 - z2;
  return Math.max(Math.abs(x1 - x2), Math.abs(y1 - y2), Math.abs(z1 - z2));
}

function getHeroAc(extraBonus = 0) {
  const dexBonus = Math.min(2, hero.stats['Ловкость'] || 0);
  const dodgeBonus = (hero.equipped && (!hero.equipped.chest || (hero.equipped.chest.absorb || 0) <= 1)) ? Math.floor(getPassiveLevel('dodge') / 2) : 0;
  let itemAc = (hero.acMod || 0) + dodgeBonus;
  if (hero.equipped) {
    Object.values(hero.equipped).forEach(it => { if (it) itemAc += (it.absorb || 0); });
  }
  return { total: 10 + dexBonus + itemAc + extraBonus };
}
function generateBiomeTerrain(biome) {
  const t = Array.from({ length: HEX_ROWS }, () => Array(HEX_COLS).fill(0));
  if (biome === 'cave' || biome === 'lair_wolf') {
    t[0][2] = 1; t[1][4] = 1; t[3][3] = 2; t[4][2] = 1;
  } else if (biome === 'flooded' || biome === 'swamp') {
    t[1][3] = 3; t[2][2] = 3; t[2][4] = 3; t[3][3] = 2;
  } else {
    t[1][2] = 2; t[2][4] = 1; t[3][2] = 2;
  }
  return t;
}

function buildAllyUnits() {
  const units = [];
  const wpn = hero.equipped && hero.equipped.mainHand ? hero.equipped.mainHand : { dmg: 3, range: 1, wpnType: 'oneHand' };
  const legInfected = hero.infection && hero.infection.part === 'ногу';
  const heroMaxAp = legInfected ? 1 : 2;
  units.push({
    id: 'hero', isHero: true, name: hero.name, side: 'ally', gx: 1, gy: 2,
    hp: hero.hp, maxHp: hero.maxHp, ap: heroMaxAp, maxAp: heroMaxAp, ac: getHeroAc(0).total, defBonus: 0,
    prone: false, debuffs: {}, dmg: wpn.dmg || 3, range: wpn.range || 1, wpnType: wpn.wpnType || 'oneHand',
    icon: hero.clsIcon || '🛡️', skills: hero.skills || []
  });
  (hero.party || []).forEach((p, idx) => {
    if (p.hp > 0 && !p.captured) {
      units.push({
        id: p.id, isHero: false, allyRef: p, name: p.name, side: 'ally',
        gx: 0, gy: idx === 0 ? 1 : (idx === 1 ? 3 : 4),
        hp: p.hp, maxHp: p.maxHp, ap: 2, maxAp: 2, ac: 12, defBonus: 0, prone: false, debuffs: {}, dmg: 3,
        range: p.cls === 'Следопыт' ? 4 : p.cls === 'Маг' ? 3 : 1,
        icon: p.icon || '⚔️',
        skills: [{ name: p.skill, desc: p.skillDesc, range: p.range || 1, dmg: p.dmg || 4, heal: p.heal || 0, cdMax: p.cdMax || 2, cd: 0, lvl: p.skillLvl || 1, xp: p.skillXp || 0 }]
      });
    }
  });
  return units;
}

function startIsoBattle(biome, title, isNight, stage = 1) {
  const hasTorch = hero.bag.some(it => it.type === 'torch' && it.count > 0);
  const rIdx = getRankIndex(hero.rep || 0);
  const units = buildAllyUnits();
  const spawnCoords = [{ gx: 5, gy: 1 }, { gx: 5, gy: 3 }, { gx: 6, gy: 2 }, { gx: 5, gy: 2 }];
  let hasLairAfter = false;

  if (stage === 2 && biome === 'lair_wolf') {
    const alpha = MONSTERS_DB.find(m => m.id === 'alpha_wolf') || MONSTERS_DB[0];
    const guard = MONSTERS_DB.find(m => m.id === 'dire_wolf') || MONSTERS_DB[0];
    const pack = [alpha, guard, guard];
    pack.forEach((tpl, i) => {
      units.push({
        id: 'lair_' + i + '_' + Date.now(), tplId: tpl.id, isWolf: true, isAlpha: !!tpl.isAlpha,
        name: tpl.name, side: 'enemy', gx: spawnCoords[i].gx, gy: spawnCoords[i].gy,
        hp: tpl.hp, maxHp: tpl.hp, ap: 2, maxAp: 2, ac: tpl.ac, dmg: tpl.dmg, range: tpl.range,
        icon: tpl.icon, lungeCd: 0, loot: tpl.loot
      });
    });
  } else {
    const validMobs = MONSTERS_DB.filter(m => m.biomes.includes(biome) && m.rank <= rIdx + 1);
    const pool = validMobs.length ? validMobs : [MONSTERS_DB[0]];
    const isWolfRoad = (biome === 'road' || biome === 'forest');
    const enemyCount = isWolfRoad ? 3 : (2 + (Math.random() < 0.5 ? 1 : 0));
    for (let i = 0; i < enemyCount; i++) {
      const tpl = isWolfRoad ? (MONSTERS_DB.find(m => m.id === 'dire_wolf') || pool[0])
        : (activeQuest && activeQuest.biome === biome && i === 0) ? (MONSTERS_DB.find(m => m.id === activeQuest.mobId) || pool[0])
        : pool[Math.floor(Math.random() * pool.length)];
      units.push({
        id: 'en_' + i + '_' + Date.now(), tplId: tpl.id, isWolf: !!tpl.isWolf, isAlpha: !!tpl.isAlpha,
        name: tpl.name, side: 'enemy', gx: spawnCoords[i].gx, gy: spawnCoords[i].gy,
        hp: tpl.hp, maxHp: tpl.hp, ap: 2, maxAp: 2, ac: tpl.ac, dmg: tpl.dmg, range: tpl.range,
        icon: tpl.icon, trait: tpl.trait || null, lungeCd: 0, loot: tpl.loot
      });
    }
    if (units.some(u => u.side === 'enemy' && u.isWolf)) hasLairAfter = true;
  }

const effectiveBiome = (hasLairAfter && stage === 1) ? 'lair_entrance' : biome;
  battleState = {
    active: true, biome: effectiveBiome, stage, hasLairAfter, round: 1, activeUnitIdx: 0, selectedSkillIdx: -1,
    light: stage === 2 ? (hasTorch || hero.darkVision) : (!isNight || hasTorch || hero.darkVision),
    scroll: true, killsThisRun: 0, terrain: generateBiomeTerrain(biome), units, history: []
  };
  document.getElementById('btnEnterLair').style.display = 'none';
  openMenuSub('screenExpedition');
  document.getElementById('topBadge').innerText = 'Схватка: ' + title;
  document.getElementById('fighterSkillPopup').style.display = 'none';
  document.getElementById('expLog').innerHTML = '';
  addExpLog('sys', stage === 2 ? '🕳️ Вы спустились в тёмное Волчье логово! Впереди скалит клыки Матёрый вожак!' : '🐺 На подступах вас встретила сторожевая стая! Нажмите на зелёную клетку или врага.');
  renderBattleHud(); drawIsoArena();
}

function enterWolfLairStage() {
  startIsoBattle('lair_wolf', 'Волчье логово (Глубина)', true, 2);
}
function drawHexPoly(ctx, sx, sy, r, fill, stroke, lw = 1.5) {
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const ang = (Math.PI / 180) * (60 * i - 30);
    const px = sx + r * Math.cos(ang);
    const py = sy + r * 0.72 * Math.sin(ang);
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); }
}

function drawIsoArena() {
  const cvs = document.getElementById('isoArena');
  if (!cvs) return;
  const ctx = cvs.getContext('2d');
  const W = cvs.width, H = cvs.height;
  ctx.clearRect(0, 0, W, H);

  const bgImg = getArenaBgImage(battleState.biome);
  if (bgImg && bgImg.complete && bgImg.naturalWidth > 0) {
    ctx.drawImage(bgImg, 0, 0, W, H);
    ctx.fillStyle = 'rgba(10, 12, 16, 0.25)';
    ctx.fillRect(0, 0, W, H);
  } else {
    const bg = ctx.createRadialGradient(W * 0.5, H * 0.45, 30, W * 0.5, H * 0.5, W * 0.65);
    if (battleState.biome === 'cave' || battleState.biome === 'lair_wolf') { bg.addColorStop(0, '#3a352f'); bg.addColorStop(1, '#141316'); }
    else if (battleState.biome === 'swamp' || battleState.biome === 'flooded') { bg.addColorStop(0, '#273a32'); bg.addColorStop(1, '#0f1816'); }
    else { bg.addColorStop(0, '#3b422c'); bg.addColorStop(1, '#141812'); }
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
  }

  const cur = battleState.units[battleState.activeUnitIdx];
  const activeSkill = (cur && cur.side === 'ally' && battleState.selectedSkillIdx >= 0) ? cur.skills[battleState.selectedSkillIdx] : null;
  const atkRange = activeSkill ? (activeSkill.range || 1) : (cur ? cur.range : 1);

  for (let r = 0; r < HEX_ROWS; r++) {
    for (let c = 0; c < HEX_COLS; c++) {
      const { sx, sy } = hexToScreen(c, r);
      const cell = battleState.terrain[r][c];
      const occ = battleState.units.find(u => u.gx === c && u.gy === r && u.hp > 0);
      const dist = cur ? hexDist(cur.gx, cur.gy, c, r) : 99;
      const canMove = cur && cur.side === 'ally' && !cur.prone && cur.ap > 0 && dist <= cur.ap && dist > 0 && cell !== 1 && !occ;

      let fill = cell === 3 ? 'rgba(30, 90, 130, 0.42)' : 'rgba(255, 240, 190, 0.06)';
      let stroke = 'rgba(195, 175, 110, 0.30)';
      let lw = 1.2;
      if (canMove) { fill = 'rgba(110, 220, 120, 0.24)'; stroke = 'rgba(130, 245, 140, 0.78)'; lw = 2; }
      drawHexPoly(ctx, sx, sy, HEX_R - 2, fill, stroke, lw);

      if (cell === 1) {
        ctx.font = '24px "Segoe UI Emoji", sans-serif'; ctx.textAlign = 'center'; ctx.fillText('🪨', sx, sy + 6);
      } else if (cell === 2) {
        ctx.font = '20px "Segoe UI Emoji", sans-serif'; ctx.textAlign = 'center'; ctx.fillText('📦', sx, sy + 6);
      }

      if (occ) {
        const isTarget = cur && cur.side === 'ally' && occ.side === 'enemy' && cur.ap > 0 && dist <= atkRange + (cur.ap - 1);
        ctx.save(); ctx.translate(sx, sy + 4); ctx.scale(1, 0.65);
        ctx.beginPath(); ctx.arc(0, 0, occ.isAlpha ? 27 : 23, 0, Math.PI * 2); ctx.lineWidth = occ.isAlpha ? 4.5 : 3.5;
        ctx.strokeStyle = occ === cur ? '#f5d376' : isTarget ? '#ff3b3b' : occ.isAlpha ? '#f97316' : occ.side === 'ally' ? '#3b82f6' : 'rgba(239,68,68,0.6)';
        ctx.stroke(); ctx.restore();

        ctx.save();
        if (occ.prone) { ctx.translate(sx, sy); ctx.rotate(Math.PI / 2); ctx.translate(-sx, -sy); }
        ctx.fillStyle = '#ffffff';
        ctx.font = (occ.isAlpha ? '28px' : '24px') + ' "Segoe UI Emoji", "Apple Color Emoji", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(occ.icon || '⚔️', sx, sy + 2);
        ctx.restore();

        if (occ.isAlpha) {
          ctx.font = '13px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('👑', sx, sy - 20);
        }
        const pw = 36, ph = 13;
        ctx.fillStyle = occ.side === 'ally' ? '#1d4ed8' : '#c2410c';
        ctx.strokeStyle = '#f0c850'; ctx.lineWidth = 1;
        ctx.fillRect(sx - pw / 2, sy + 11, pw, ph); 
        ctx.strokeRect(sx - pw / 2, sy + 11, pw, ph);
        ctx.fillStyle = '#fff'; ctx.font = 'bold 10px sans-serif';
        ctx.fillText(occ.hp + '/' + occ.maxHp, sx, sy + 21);
      }
    }
  }

  floatingTexts.forEach(ft => {
    const { sx, sy } = hexToScreen(ft.gx, ft.gy);
    ctx.save(); ctx.globalAlpha = Math.max(0, ft.alpha);
    ctx.font = 'bold 14px sans-serif'; ctx.textAlign = 'center';
    ctx.fillStyle = '#000'; ctx.fillText(ft.text, sx + 1, sy - 21 + ft.offsetY);
    ctx.fillStyle = ft.color; ctx.fillText(ft.text, sx, sy - 22 + ft.offsetY);
    ctx.restore();
  });

  if (!battleState.light) { ctx.fillStyle = 'rgba(6, 9, 18, 0.52)'; ctx.fillRect(0, 0, W, H); }
}

function renderBattleHud() {
  const hUnit = battleState.units.find(u => u.isHero);
  if (hUnit) hero.hp = hUnit.hp;
  const medBox = document.getElementById('partyMedallions');
  if (medBox) {
    medBox.innerHTML = '';
    battleState.units.forEach((u, idx) => {
      if (u.side !== 'ally' || u.hp <= 0) return;
      const d = document.createElement('div');
      d.className = 'medallion' + (idx === battleState.activeUnitIdx ? ' active' : '') + (u.ap <= 0 ? ' acted' : '');
      d.innerText = u.icon;
      d.onclick = () => { battleState.activeUnitIdx = idx; battleState.selectedSkillIdx = -1; renderBattleHud(); drawIsoArena(); };
      medBox.appendChild(d);
    });
  }
  const cur = battleState.units[battleState.activeUnitIdx];
  if (cur) {
    const proneStr = cur.prone ? ' [СБИТ С НОГ]' : '';
    document.getElementById('activeFighterLabel').innerText = cur.name + proneStr + ' • HP ' + cur.hp + '/' + cur.maxHp;
    document.getElementById('expBars').innerText = 'Раунд ' + battleState.round + ' • ОД: ' + cur.ap + '/' + cur.maxAp + (battleState.light ? '' : ' • Тьма');
  }
}

function switchToNextAlly() {
  const nextAlly = battleState.units.findIndex(u => u.side === 'ally' && u.hp > 0 && u.ap > 0);
  if (nextAlly !== -1) {
    battleState.activeUnitIdx = nextAlly;
    renderBattleHud(); drawIsoArena(); saveAll();
  } else {
    renderBattleHud(); drawIsoArena();
    if (battleState.units.some(u => u.side === 'enemy' && u.hp > 0)) {
      addExpLog('sys', '⏳ У отряда закончились ОД — ход переходит к врагам...');
      setTimeout(() => { if (battleState.active) endBattleRound(); }, 650);
    }
  }
}
function openCurrentFighterSkills() { openFighterMenu(battleState.activeUnitIdx); }

function unitDefendAction() {
  const cur = battleState.units[battleState.activeUnitIdx];
  if (!cur || cur.side !== 'ally' || cur.ap <= 0) return;
  if (cur.prone) {
    cur.prone = false; cur.ap--;
    if (cur.isHero) gainPassiveXp('athletics', 1);
    addExpLog('sys', '🧗 ' + cur.name + ' вскакивает на ноги (потрачено 1 ОД)!');
    if (cur.ap <= 0) switchToNextAlly(); else { renderBattleHud(); drawIsoArena(); }
    return;
  }
  const shieldBonus = (cur.isHero && hero.equipped && hero.equipped.offHand) ? Math.floor(getPassiveLevel('shield') / 2) : 0;
  cur.defBonus = 2 + shieldBonus;
  cur.ap = 0;
  if (cur.isHero && hero.equipped && hero.equipped.offHand) gainPassiveXp('shield', 1);
  addExpLog('sys', '🛡️ ' + cur.name + ' встаёт в глухую оборону (+' + cur.defBonus + ' к КД).');
  switchToNextAlly();
}

function unitWaitAction() {
  const cur = battleState.units[battleState.activeUnitIdx];
  if (!cur || cur.side !== 'ally' || cur.ap <= 0) return;
  const allies = battleState.units.map((u, idx) => ({ u, idx })).filter(x => x.u.side === 'ally' && x.u.hp > 0 && x.u.ap > 0 && x.idx !== battleState.activeUnitIdx);
  if (allies.length) {
    battleState.activeUnitIdx = allies[0].idx;
    addExpLog('sys', '⏳ ' + cur.name + ' уступает очередь хода.');
    renderBattleHud(); drawIsoArena();
  } else endBattleRound();
}

function openFighterMenu(unitIdx) {
  const u = battleState.units[unitIdx];
  if (!u || u.side !== 'ally' || u.hp <= 0) return;
  battleState.activeUnitIdx = unitIdx;
  const popup = document.getElementById('fighterSkillPopup');
  const list = document.getElementById('popupSkillsList');
  if (popup.style.display === 'block') { popup.style.display = 'none'; return; }
  document.getElementById('popupFighterTitle').innerText = u.icon + ' ' + u.name + ' — Приёмы (ОД: ' + u.ap + ')';
  popup.style.display = 'block'; list.innerHTML = '';
  const baseBtn = document.createElement('button');
  baseBtn.className = 'btn'; baseBtn.style.padding = '5px 9px'; baseBtn.style.fontSize = '11px';
  baseBtn.innerText = '⚔️ Обычный удар';
  baseBtn.onclick = () => { battleState.selectedSkillIdx = -1; popup.style.display = 'none'; drawIsoArena(); };
  list.appendChild(baseBtn);

  (u.skills || []).forEach((sk, sIdx) => {
    const b = document.createElement('button');
    b.className = 'btn btn-gold'; b.style.padding = '5px 9px'; b.style.fontSize = '11px';
    b.disabled = (sk.cd || 0) > 0 || u.ap <= 0;
    b.innerText = (sk.cd > 0) ? (sk.name + ' (КД ' + sk.cd + ')') : (sk.name + ' Ур.' + (sk.lvl || 1));
    b.onclick = () => {
      if (sk.heal && sk.range === 0) {
        const val = sk.heal + (sk.lvl || 1);
        u.hp = Math.min(u.maxHp, u.hp + val);
        if (u.isHero) hero.hp = u.hp;
        sk.cd = sk.cdMax || 2; u.ap--;
        gainSkillXp(sk, 1, u.isHero ? null : u.name);
        addFloatingText(u.gx, u.gy, '+' + val + ' HP', '#4ade80');
        popup.style.display = 'none';
        addExpLog('gm', u.name + ' применяет «' + sk.name + '» (+' + val + ' HP).');
        switchToNextAlly(); return;
      }
      battleState.selectedSkillIdx = sIdx; popup.style.display = 'none'; drawIsoArena();
      addExpLog('sys', 'Выбран приём «' + sk.name + '» — нажмите на врага!');
    };
    list.appendChild(b);
  });
}

document.addEventListener('DOMContentLoaded', () => {
  const cvs = document.getElementById('isoArena');
  if (!cvs) return;
  cvs.addEventListener('click', e => {
    const rect = cvs.getBoundingClientRect();
    const cellPos = screenToHex(((e.clientX - rect.left) / rect.width) * cvs.width, ((e.clientY - rect.top) / rect.height) * cvs.height);
    if (!cellPos) return;
    const { gx, gy } = cellPos;
    const clickedUnitIdx = battleState.units.findIndex(u => u.gx === gx && u.gy === gy && u.hp > 0);

    if (clickedUnitIdx !== -1 && battleState.units[clickedUnitIdx].side === 'ally') {
      const clickedAlly = battleState.units[clickedUnitIdx];
      if (clickedAlly.prone && clickedAlly.ap > 0) {
        clickedAlly.prone = false; clickedAlly.ap--;
        if (clickedAlly.isHero) gainPassiveXp('athletics', 1);
        addExpLog('sys', '🧗 ' + clickedAlly.name + ' поднимается с земли (1 ОД)!');
        if (clickedAlly.ap <= 0) switchToNextAlly(); else { renderBattleHud(); drawIsoArena(); }
        return;
      }
      battleState.activeUnitIdx = clickedUnitIdx; battleState.selectedSkillIdx = -1; renderBattleHud(); drawIsoArena(); return;
    }

    const cur = battleState.units[battleState.activeUnitIdx];
    if (!cur || cur.side !== 'ally' || cur.hp <= 0) return;
    if (cur.prone) {
      if (cur.ap <= 0) return addExpLog('sys', cur.name + ' лежит сбитым с ног и не имеет ОД!');
      cur.prone = false; cur.ap--;
      if (cur.isHero) gainPassiveXp('athletics', 1);
      addExpLog('sys', '🧗 ' + cur.name + ' тратит 1 ОД, чтобы встать на ноги!');
      if (cur.ap <= 0) switchToNextAlly(); else { renderBattleHud(); drawIsoArena(); }
      return;
    }
    if (cur.ap <= 0) return addExpLog('sys', 'У ' + cur.name + ' не осталось ОД.');

    const dist = hexDist(cur.gx, cur.gy, gx, gy);
    const activeSkill = battleState.selectedSkillIdx >= 0 ? cur.skills[battleState.selectedSkillIdx] : null;
    const atkRange = activeSkill ? (activeSkill.range || 1) : cur.range;

    if (clickedUnitIdx !== -1 && battleState.units[clickedUnitIdx].side === 'enemy') {
      const target = battleState.units[clickedUnitIdx];
      if (dist > atkRange) {
        if (dist <= atkRange + (cur.ap - 1)) {
          let bestHex = null, bestD = 99;
          for (let r = 0; r < HEX_ROWS; r++) {
            for (let c = 0; c < HEX_COLS; c++) {
              if (battleState.terrain[r][c] === 1 || battleState.units.some(u => u.gx === c && u.gy === r && u.hp > 0)) continue;
              const dToMe = hexDist(cur.gx, cur.gy, c, r);
              const dToEn = hexDist(c, r, target.gx, target.gy);
              if (dToMe === 1 && dToEn <= atkRange && dToEn < bestD) { bestD = dToEn; bestHex = { c, r }; }
            }
          }
          if (bestHex) { cur.gx = bestHex.c; cur.gy = bestHex.r; cur.ap--; }
          else return addExpLog('sys', 'Путь к врагу перекрыт!');
        } else return addExpLog('sys', 'Слишком далеко! Подойдите ближе.');
      }

      const r1 = Math.floor(Math.random() * 20) + 1;
      const r2 = Math.floor(Math.random() * 20) + 1;
      const hasArmInf = cur.isHero && hero.infection && hero.infection.part === 'руку';
      const roll = hasArmInf ? Math.min(r1, r2) : r1;

      const statBonus = cur.isHero ? Math.max(hero.stats['Сила'] || 0, hero.stats['Ловкость'] || 0, hero.stats['Интеллект'] || 0) : 2;
      const wpnPassive = cur.isHero ? Math.floor(getPassiveLevel(cur.wpnType || 'oneHand') / 2) : 0;
      const flankAlly = battleState.units.some(u => u !== cur && u.side === 'ally' && u.hp > 0 && hexDist(u.gx, u.gy, target.gx, target.gy) <= 1);
      const flankBonus = (cur.isHero && flankAlly) ? Math.min(2, Math.floor(getPassiveLevel('packTactics') / 2) + 1) : 0;
      const skBonus = activeSkill ? (activeSkill.lvl || 1) : 0;
      const nightLvl = cur.isHero ? getPassiveLevel('nightVision') : 0;
      const rawLightPen = (!battleState.light && hero.race !== 'Дварф') ? (hero.race === 'Высший Эльф' ? -1 : -3) : 0;
      const lightPen = Math.min(0, rawLightPen + Math.floor(nightLvl / 2));
      const total = roll + statBonus + wpnPassive + flankBonus + skBonus + lightPen;

      cur.ap--;
      if (activeSkill) {
        activeSkill.cd = activeSkill.cdMax || 2;
        gainSkillXp(activeSkill, 1, cur.isHero ? null : cur.name);
        if (!cur.isHero && cur.allyRef) cur.allyRef.skillLvl = activeSkill.lvl;
      }
      battleState.selectedSkillIdx = -1;

      if (roll === 1 || (roll !== 20 && total < target.ac)) {
        addFloatingText(target.gx, target.gy, 'Промах!', '#9aa2b8');
        addExpLog('gm', cur.name + (hasArmInf ? ' (помеха от инфекции)' : '') + ' промахивается по «' + target.name + '» (' + total + ' vs КД ' + target.ac + ').');
      } else {
        if (cur.isHero) {
          gainPassiveXp(cur.wpnType || 'oneHand', 1);
          if (flankAlly) gainPassiveXp('packTactics', 1);
          if (!battleState.light) gainPassiveXp('nightVision', 1);
        }
        const baseDmg = activeSkill ? (activeSkill.dmg || 4) : cur.dmg;
        const dmg = (baseDmg + Math.floor(Math.random() * 3) + skBonus) * (roll === 20 ? 2 : 1);
        target.hp = Math.max(0, target.hp - dmg);
        addFloatingText(target.gx, target.gy, (roll === 20 ? 'КРИТ -' : '-') + dmg, roll === 20 ? '#facc15' : '#ff5555');
        let msg = '⚔️ ' + cur.name + (activeSkill ? ' («' + activeSkill.name + '»)' : '') + ' наносит ' + dmg + ' ур. по «' + target.name + '»!';
        if (target.hp === 0) {
          msg += ' 💀 Повержен!';
          battleState.killsThisRun++;
          if (activeQuest && (target.tplId === activeQuest.mobId || (activeQuest.mobId === 'dire_wolf' && target.isWolf))) {
            activeQuest.currentKills = Math.min(activeQuest.targetKills, activeQuest.currentKills + 1);
          }
        }
        addExpLog('gm', msg);
      }
      checkBattleVictory();
      if (cur.ap <= 0) switchToNextAlly();
      else { renderBattleHud(); drawIsoArena(); saveAll(); }
      return;
    }

    if (dist > 0 && dist <= cur.ap && battleState.terrain[gy][gx] !== 1 && clickedUnitIdx === -1) {
      cur.gx = gx; cur.gy = gy; cur.ap -= dist;
      if (cur.ap <= 0) switchToNextAlly();
      else { renderBattleHud(); drawIsoArena(); saveAll(); }
    }
  });
});
function checkBattleVictory() {
  if (!battleState.units.some(u => u.side === 'enemy' && u.hp > 0)) {
    if (battleState.hasLairAfter && battleState.stage === 1) {
      document.getElementById('btnEnterLair').style.display = 'inline-block';
      addExpLog('sys', '🏆 Сторожевая стая перебита! Соберите трофеи и нажмите «🕳️ В логово» вверху, чтобы добить Вожака!');
    } else {
      addExpLog('sys', '🏆 Победа! Нажмите «Трофеи» (слева снизу), чтобы собрать добычу.');
    }
  }
}

function endBattleRound() {
  battleState.round++;
  document.getElementById('fighterSkillPopup').style.display = 'none';
  const enemies = battleState.units.filter(u => u.side === 'enemy' && u.hp > 0);

  enemies.forEach(en => {
    en.ap = en.maxAp || 2;
    if (en.lungeCd > 0) en.lungeCd--;
    if (en.trait === 'regen' && en.hp < en.maxHp) {
      en.hp = Math.min(en.maxHp, en.hp + 3);
      addExpLog('sys', en.name + ' регенерирует +3 HP!');
    }

    while (en.ap > 0) {
      const aliveAllies = battleState.units.filter(u => u.side === 'ally' && u.hp > 0);
      if (!aliveAllies.length) break;

      let target = aliveAllies[0], bestD = 99;
      aliveAllies.forEach(a => {
        const d = hexDist(en.gx, en.gy, a.gx, a.gy);
        if (d < bestD) { bestD = d; target = a; }
      });

      // Навык волков «Наскок» (прыжок на 2 гекса, сбивание с ног и утаскивание одиночки в логово)
      let usedPounce = false;
      if (en.isWolf && bestD === 2 && en.ap === 2 && !en.lungeCd) {
        let landHex = null;
        for (let r = 0; r < HEX_ROWS; r++) {
          for (let c = 0; c < HEX_COLS; c++) {
            if (battleState.terrain[r][c] === 1 || battleState.units.some(u => u.gx === c && u.gy === r && u.hp > 0)) continue;
            if (hexDist(en.gx, en.gy, c, r) === 1 && hexDist(c, r, target.gx, target.gy) === 1) {
              landHex = { c, r }; break;
            }
          }
          if (landHex) break;
        }
        if (landHex) {
          en.gx = landHex.c; en.gy = landHex.r;
          en.lungeCd = 2; usedPounce = true; bestD = 1;
          addExpLog('sys', '🐺 ' + en.name + ' совершает «Наскок» на ' + target.name + '!');
        }
      }

      if (bestD > en.range) {
        let bestHex = null, minD = bestD;
        for (let r = 0; r < HEX_ROWS; r++) {
          for (let c = 0; c < HEX_COLS; c++) {
            if (battleState.terrain[r][c] === 1 || battleState.units.some(u => u.gx === c && u.gy === r && u.hp > 0)) continue;
            if (hexDist(en.gx, en.gy, c, r) === 1) {
              const d2 = hexDist(c, r, target.gx, target.gy);
              if (d2 <= minD) { minD = d2; bestHex = { c, r }; }
            }
          }
        }
        if (bestHex) { en.gx = bestHex.c; en.gy = bestHex.r; en.ap--; continue; }
        else break;
      }

      en.ap = 0;
      const packAlly = en.isWolf && battleState.units.some(u => u !== en && u.isWolf && u.hp > 0 && hexDist(u.gx, u.gy, target.gx, target.gy) <= 1);
      const hasAdv = packAlly || target.prone;
      const r1 = Math.floor(Math.random() * 20) + 1;
      const r2 = Math.floor(Math.random() * 20) + 1;
      const rawRoll = hasAdv ? Math.max(r1, r2) : r1;
      const roll = rawRoll + 2 + (usedPounce ? 1 : 0);

      if (!target.debuffs) target.debuffs = {};
      const effAc = target.ac + (target.defBonus || 0);

      if (roll >= effAc) {
        const absorb = target.isHero ? Object.values(hero.equipped || {}).reduce((s, it) => s + (it ? (it.absorb || 0) : 0), 0) : 0;
        const rawDmg = en.dmg + (usedPounce ? 1 : 0);
        const dmg = Math.max(1, rawDmg - absorb);
        target.hp = Math.max(0, target.hp - dmg);
        if (target.isHero) hero.hp = target.hp;
        else if (target.allyRef) target.allyRef.hp = target.hp;
        addFloatingText(target.gx, target.gy, '-' + dmg, '#ff4444');

        let extraTxt = packAlly ? ' [Тактика стаи!]' : '';
        if (usedPounce && !target.prone) {
          const athlSave = Math.floor(Math.random() * 20) + 1 + (target


.isHero ? getPassiveLevel('athletics') : 0);
          if (athlSave < 13) {
            target.prone = true;
            extraTxt += ' 💥 Сбит с ног (1 ОД чтобы встать)!';
            const nearbyAllies = battleState.units.filter(u => u !== target && u.side === 'ally' && u.hp > 0 && hexDist(u.gx, u.gy, target.gx, target.gy) <= 2);
            if (nearbyAllies.length === 0) {
              if (!target.isHero && target.allyRef) {
                target.hp = 0; target.allyRef.captured = true;
                addExpLog('sys', '🚨 СОЮЗНИК ПОХИЩЕН! Волки утащили ' + target.name + ' в своё логово!');
              } else if (target.isHero && battleState.stage === 1) {
                addExpLog('sys', '🚨 Одинокого героя сбили с ног и потащили в глубину Волчьего логова!');
                setTimeout(() => enterWolfLairStage(), 900);
                return;
              }
            }
          } else if (target.isHero) gainPassiveXp('athletics', 1);
        }

        if (en.isWolf && rawDmg > absorb) {
          if (Math.random() < 0.35 && !target.debuffs.bleed) { target.debuffs.bleed = 3; extraTxt += ' 🩸 Кровотечение!'; }
          const biteRng = Math.random();
          if (biteRng < 0.10 && target.isHero && !hero.infection) {
            const part = Math.random() < 0.5 ? 'руку' : 'ногу';
            hero.infection = { part, daysLeft: 3 };
            extraTxt += ' 🤢 Инфекция (укус в ' + part + ', осталось 3 дн. — срочно в Храм)!';
          } else if (biteRng < 0.20 && !target.debuffs.rabies) {
            target.debuffs.rabies = 2; extraTxt += ' 🌀 Бешенство (-1 ОД)!';
          }
        }
        addExpLog('gm', '⚠️ ' + en.name + ' кусает ' + target.name + ' (-' + dmg + ' HP)!' + extraTxt);
      } else {
        if (target.isHero) {
          if (hero.equipped && hero.equipped.offHand) gainPassiveXp('shield', 1);
          else gainPassiveXp('dodge', 1);
        }
        addFloatingText(target.gx, target.gy, 'Блок!', '#60a5fa');
        addExpLog('gm', en.name + ' атакует ' + target.name + ', но броня держит удар!');
      }
    }
  });

  battleState.units.forEach(u => {
    if (u.side === 'ally' && u.hp > 0) {
      if (!u.debuffs) u.debuffs = {};
      u.ap = u.maxAp; u.defBonus = 0;
      if (u.debuffs.bleed > 0) {
        u.hp = Math.max(0, u.hp - 1);
        if (u.isHero) hero.hp = u.hp; else if (u.allyRef) u.allyRef.hp = u.hp;
        u.debuffs.bleed--;
        addFloatingText(u.gx, u.gy, '-1 (Кровь)', '#dc2626');
        addExpLog('sys', '🩸 ' + u.name + ' теряет 1 HP от кровотечения!');
      }
      if (u.debuffs.rabies > 0) {
        u.ap = Math.max(1, u.ap - 1);
        u.debuffs.rabies--;
        addExpLog('sys', '🌀 ' + u.name + ' в приступе бешенства (-1 ОД)!');
      }
      (u.skills || []).forEach(sk => { if (sk.cd > 0) sk.cd--; });
    }
  });

  const firstAlive = battleState.units.findIndex(u => u.side === 'ally' && u.hp > 0);
  battleState.activeUnitIdx = firstAlive !== -1 ? firstAlive : 0;
  if (hero.hp <= 0) addExpLog('sys', '💀 Герой пал! Нажмите «Отступить».');
  else addExpLog('sys', '--- Раунд ' + battleState.round + '. Ход вашего отряда ---');
  renderBattleHud(); drawIsoArena(); saveAll();
}

function retreatFromBattle() {
  if (hero.hp <= 0) hero.hp = 1;
  battleState.active = false;
  saveAll(); enterOpenWorld();
}

function skinAndLootEnemies() {
  const deadEnemies = battleState.units.filter(u => u.side === 'enemy' && u.hp <= 0 && !u.skinned);
  if (!deadEnemies.length) return addExpLog('sys', 'Нет неразделанных туш врагов!');
  const skinLvl = getPassiveLevel('skinning');
  deadEnemies.forEach(en => {
    en.skinned = true;
    const roll = Math.floor(Math.random() * 20) + 1 + (hero.stats['Ловкость'] || 0) + skinLvl;
    const gold = 1 + Math.floor(Math.random() * 4);
    hero.gold += gold;
    if (roll >= 10 && en.loot) {
      const ex = hero.bag.find(x => x.name === en.loot.name);
      if (ex) ex.count = (ex.count || 1) + 1;
      else hero.bag.push(Object.assign({ count: 1 }, en.loot));
      gainPassiveXp('skinning', 1);
      addExpLog('gm', '🔪 Добыто: «' + en.loot.name + '» и ' + gold + ' з.!');
    } else addExpLog('gm', 'При разделке «' + en.name + '» найдено лишь ' + gold + ' з.');
  });
  renderBattleHud(); saveAll();
}

function toggleTorch() {
  if (!battleState.light) {
    const tIdx = hero.bag.findIndex(it => it.type === 'torch' && it.count > 0);
    if (tIdx === -1) return alert('В рюкзаке закончились факелы!');
    hero.bag[tIdx].count--; if (hero.bag[tIdx].count <= 0) hero.bag.splice(tIdx, 1);
    battleState.light = true; addExpLog('sys', '🔥 Факел зажжён.');
  } else { battleState.light = false; addExpLog('sys', '🌑 Факел потушен.'); }
  renderBattleHud(); drawIsoArena(); saveAll();
}

function openExpBag() {
  const modal = document.getElementById('expBagModal');
  const list = document.getElementById('expBagList');
  modal.style.display = modal.style.display === 'none' ? 'block' : 'none';
  if (modal.style.display === 'none') return;
  list.innerHTML = hero.bag.length ? '' : '<div style="font-size:11px; color:#9aa2b8;">Рюкзак пуст.</div>';
  hero.bag.forEach((it, i) => {
    if (!['potion', 'bandage', 'smoke', 'trap'].includes(it.type)) return;
    const row = document.createElement('div'); row.className = 'inv-item';
    row.innerHTML = '<span>' + it.name + ' (x' + it.count + ')</span>';
    const b = document.createElement('button'); b.className = 'btn btn-gold'; b.style.padding = '3px 8px'; b.style.fontSize = '11px';
    b.innerText = 'Применить';
    b.onclick = () => {
      const hUnit = battleState.units.find(u => u.isHero);
      if (it.type === 'potion') {
        hero.hp = Math.min(hero.maxHp, hero.hp + 6);
        if (hUnit) { hUnit.hp = hero.hp; if (hUnit.debuffs) hUnit.debuffs.rabies = 0; }
      }
      if (it.type === 'bandage') {
        const bonus = getPassiveLevel('firstAid');
        hero.hp = Math.min(hero.maxHp, hero.hp + 4 + bonus);
        if (hUnit) { hUnit.hp = hero.hp; if (hUnit.debuffs) hUnit.debuffs.bleed = 0; }
        gainPassiveXp('firstAid', 1);
      }
      it.count--; if (it.count <= 0) hero.bag.splice(i, 1);
      addExpLog('gm', hero.name + ' применяет: ' + it.name + ' (раны обработаны, но от инфекции спасёт только Храм)!');
      renderBattleHud(); drawIsoArena(); openExpBag(); saveAll();
    };
    row.appendChild(b); list.appendChild(row);
  });
}

function addExpLog(cls, text) {
  const log = document.getElementById('expLog');
  if (!log) return;
  const d = document.createElement('div'); d.className = 'msg ' + cls;
  const clean = text.replace(/\[[^\]]+\]/g, '').trim();
  d.innerText = clean; log.appendChild(d); log.scrollTop = log.scrollHeight;
  if (cls === 'gm') speakText('gm', clean);
}

function sendCustomExp() {
  const inp = document.getElementById('expCustomInput');
  const v = inp.value.trim(); if (!v) return;
  inp.value = ''; sendCustomBattleAction(v);
}

async function sendCustomBattleAction(actionText) {
  addExpLog('me', actionText);
  const reply = await callLiveMaster('battle_free', actionText);
  addExpLog('gm', reply);
  const newSkMatch = reply.match(/\[NEW_SKILL:([^|\]]+)\|([^\]]+)\]/i);
  if (newSkMatch) {
    const skName = newSkMatch[1].trim(), skDesc = newSkMatch[2].trim();
    if (!hero.skills.some(s => s.name === skName)) {
      hero.skills.push({ name: skName, desc: skDesc, range: 2, dmg: 5, cdMax: 2, cd: 0, lvl: 1, xp: 0, custom: true });
      addExpLog('sys', '🌟 НЕВЕРОЯТНОЕ ОБУЧЕНИЕ! Открыт приём: «' + skName + '»!');
    }
  }
  saveAll();
}

window.addEventListener('DOMContentLoaded', () => {
  init(); openMenuSub('screenMenu');
  const keyInput = document.getElementById('apiKey');
  const modeSelect = document.getElementById('aiMode');
  const modelInput = document.getElementById('aiModel');
  if (modeSelect && localStorage.getItem('argus_ai_mode')) modeSelect.value = localStorage.getItem('argus_ai_mode');
  if (keyInput && localStorage.getItem('argus_api_key')) keyInput.value = localStorage.getItem('argus_api_key');
  if (modelInput && localStorage.getItem('argus_ai_model')) modelInput.value = localStorage.getItem('argus_ai_model');
  toggleApiInput();
  if (modeSelect) modeSelect.addEventListener('change', () => localStorage.setItem('argus_ai_mode', modeSelect.value));
  if (keyInput) keyInput.addEventListener('input', () => localStorage.setItem('argus_api_key', keyInput.value.trim()));
  if (modelInput) modelInput.addEventListener('input', () => localStorage.setItem('argus_ai_model', modelInput.value.trim()));
});

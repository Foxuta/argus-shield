const HEX_COLS = 9, HEX_ROWS = 6, HEX_R = 42;
const arenaBgCache = {};
let floatingTexts = [];
const unitSpriteCache = {};
let activeAnim = null;
let vfxList = [];
let shakeTime = 0;
let shakePower = 0;

function triggerScreenShake(power = 7, duration = 0.35) {
  shakePower = power;
  shakeTime = duration;
  requestAnimationFrame(stepBattleAnim);
}

function triggerUnitAnim(unit, type, targetGx, targetGy) {
  if (!unit) return;
  activeAnim = { unitId: unit.id, type, fromGx: unit.gx, fromGy: unit.gy, toGx: targetGx, toGy: targetGy, t: 0 };
  if (type === 'bite' || type === 'strike' || type === 'shield_bash') {
    vfxList.push({ gx: targetGx, gy: targetGy, kind: type, t: 0 });
  } else if (type === 'shield') {
    vfxList.push({ gx: unit.gx, gy: unit.gy, kind: 'shield', t: 0 });
  } else if (type === 'shot') {
    vfxList.push({ gx: unit.gx, gy: unit.gy, tx: targetGx, ty: targetGy, kind: 'shot', t: 0 });
  }
  requestAnimationFrame(stepBattleAnim);
}

function stepBattleAnim() {
  let running = false;
  if (activeAnim) {
    activeAnim.t += 0.015;
    if (activeAnim.t >= 1) activeAnim = null;
    else running = true;
  }
  if (shakeTime > 0) {
    shakeTime = Math.max(0, shakeTime - 0.015);
    if (shakeTime > 0) running = true;
  }
  vfxList.forEach(v => { v.t += 0.015; });
  vfxList = vfxList.filter(v => v.t < 1);
  if (vfxList.length > 0) running = true;
  if (battleState.active) drawIsoArena();
  if (running) requestAnimationFrame(stepBattleAnim);
}

function getCleanUnitSprite(key) {
  if (unitSpriteCache[key]) return unitSpriteCache[key];
  const entry = { ready: false, canvas: null };
  unitSpriteCache[key] = entry;
  const img = new Image();
  img.src = 'images/units/' + key + '.png';
  img.onload = () => {
    const c = document.createElement('canvas');
    c.width = img.width;
    c.height = img.height;
    const x = c.getContext('2d');
    x.drawImage(img, 0, 0);
    try {
      const id = x.getImageData(0, 0, c.width, c.height);
      const d = id.data;
      const w = c.width, h = c.height;
      const visited = new Uint8Array(w * h);
      const stack = [0, w - 1, (h - 1) * w, h * w - 1];
      const bgR = d[0], bgG = d[1], bgB = d[2];
      const isBg = i => {
        const r = d[i], g = d[i + 1], b = d[i + 2];
        const diffCorner = Math.abs(r - bgR) + Math.abs(g - bgG) + Math.abs(b - bgB);
        const max = Math.max(r, g, b), min = Math.min(r, g, b);
        return diffCorner < 85 || (max < 75) || (min > 175 && max - min < 40);
      };   
      while (stack.length) {
        const p = stack.pop();
        if (p < 0 || p >= w * h || visited[p]) continue;
        visited[p] = 1;
        const idx = p * 4;
        if (isBg(idx)) {
          d[idx + 3] = 0;
          const px = p % w, py = (p / w) | 0;
          if (px > 0) stack.push(p - 1);
          if (px < w - 1) stack.push(p + 1);
          if (py > 0) stack.push(p - w);
          if (py < h - 1) stack.push(p + w);
        }
      }
      x.putImageData(id, 0, 0);
    } catch (e) {}
    entry.canvas = c;
    entry.ready = true;
    if (battleState.active) drawIsoArena();
  };
  return entry;
}

function getUnitSpriteKey(occ) {
  if (occ.side === 'enemy') {
    if (/гоблин.*луч|стрел/i.test(occ.name)) return 'goblin_archer';
    if (/гоблин/i.test(occ.name)) return 'goblin';
    if (occ.isAlpha) return 'wolf_alpha';
    if (/волк/i.test(occ.name)) return 'wolf';
    return null;
  }
  const cls = occ.isHero ? hero.cls : (occ.allyRef ? occ.allyRef.cls : 'Воин');
  if (cls === 'Следопыт') return 'ranger';
  if (cls === 'Ремесленник') return 'artisan';
  if (cls === 'Маг') return 'mage';
  if (cls === 'Жрец') return 'priest';
  return 'warrior';
}

function rollDice(sides) {
  return 1 + Math.floor(Math.random() * sides);
}

function getStatMod(val) {
  return Math.floor(((val || 10) - 10) / 2);
}

function calcAttackDamage(attacker, isRanged, isCrit) {
  let diceSides = 6;
  let sharpBonus = 0;
  let buffBonus = attacker.dmgBuff || 0;
  let statMod = 0;
  let passBonus = 0;

  if (attacker.isHero) {
    const wpn = hero.equip && hero.equip.mainHand;
    if (wpn) {
      diceSides = wpn.dice || (/двуруч|секир|длинн|арбалет|молот/i.test(wpn.name) ? 8 : /кинжал/i.test(wpn.name) ? 4 : 6);
      sharpBonus = wpn.sharp || 0;
    } else {
      diceSides = 2;
    }
    const statVal = isRanged ? hero.stats.dex : hero.stats.str;
    statMod = getStatMod(statVal);
    passBonus = isRanged
      ? Math.floor(getPassiveLevel('archery') / 3)
      : Math.floor(getPassiveLevel('blade') / 3);
  } else if (attacker.side === 'ally') {
    const statVal = isRanged ? (attacker.dex || 14) : (attacker.str || 14);
    statMod = getStatMod(statVal);
  } else {
    diceSides = attacker.isAlpha ? 8 : 6;
    statMod = attacker.strMod != null ? attacker.strMod : (attacker.isAlpha ? 3 : 2);
  }

  const d1 = rollDice(diceSides);
  const d2 = isCrit ? rollDice(diceSides) : 0;
  const diceTotal = d1 + d2;
  const extra = sharpBonus + buffBonus + passBonus;
  const total = Math.max(1, diceTotal + statMod + extra);

  const statName = isRanged ? 'Лов' : 'Сил';
  let breakdown = (isCrit ? '2к' : '1к') + diceSides + '[' + diceTotal + ']';
  if (statMod !== 0) breakdown += (statMod > 0 ? ' + ' : ' - ') + statName + '[' + Math.abs(statMod) + ']';
  if (extra > 0) breakdown += ' + Бафф[' + extra + ']';

  return { total, breakdown };
}
function addBattleCorpse(u) {
  if (!u || !battleState.corpses) return;
  const isBeast = /волк|вожак|медведь|паук|зверь|аллигатор/i.test(u.name);
  battleState.corpses.push({
    gx: u.gx,
    gy: u.gy,
    name: u.name,
    icon: u.icon || '💀',
    isBeast,
    isAlpha: !!u.isAlpha,
    looted: isBeast,
    skinned: !isBeast,
    gold: isBeast ? 0 : (1 + Math.floor(Math.random() * 3)),
    lootName: isBeast ? (u.isAlpha ? 'Клык вожака' : 'Волчья шкура') : 'Ухо гоблина'
  });
}

function useShieldBash(actor, target) {
  if (!actor || !target || actor.ap < 1) return false;
  const hasShield = actor.isHero
    ? (hero.equip && hero.equip.offHand && /щит/i.test(hero.equip.offHand.name))
    : (actor.cls === 'Воин' || actor.cls === 'Жрец');
  if (!hasShield) {
    addExpLog('sys', 'Для «Удара щитом» нужен экипированный щит!');
    return true;
  }
  actor.ap -= 1;
  const strMod = actor.isHero ? getStatMod(hero.stats.str) : 2;
  const shieldLvl = actor.isHero ? getPassiveLevel('shield') : 1;
  const dmg = Math.max(1, rollDice(4) + strMod + Math.floor(shieldLvl / 2));
  target.hp = Math.max(0, target.hp - dmg);
  addFloatingText(target.gx, target.gy, '-' + dmg + ' (Щит!)', '#38bdf8');
  if (typeof triggerUnitAnim === 'function') triggerUnitAnim(actor, 'shield_bash', target.gx, target.gy);
  if (typeof triggerScreenShake === 'function') triggerScreenShake(7, 0.3);

  const dc = 10 + strMod + Math.floor(shieldLvl / 2);
  const enemySave = rollDice(20) + (target.strMod || 2);
  if (enemySave < dc && target.hp > 0) {
    const dx = Math.sign(target.gx - actor.gx);
    const dy = Math.sign(target.gy - actor.gy);
    const nx = target.gx + dx;
    const ny = target.gy + dy;
    const blocked = nx < 0 || nx >= GRID_COLS || ny < 0 || ny >= GRID_ROWS ||
      battleState.units.some(u => u.hp > 0 && u.gx === nx && u.gy === ny) ||
      (battleState.terrain || []).some(t => t.gx === nx && t.gy === ny && t.block);
    if (!blocked) {
      target.gx = nx;
      target.gy = ny;
      addExpLog('sys', '🛡️ ' + actor.name + ' бьёт щитом (' + dmg + ' ур.) и отбрасывает ' + target.name + ' назад!');
    } else {
      target.hp = Math.max(0, target.hp - 2);
      target.prone = true;
      addExpLog('sys', '💥 ' + actor.name + ' впечатывает ' + target.name + ' щитом в преграду (+2 ур., сбит с ног)!');
    }
  } else {
    addExpLog('sys', '🛡️ ' + actor.name + ' наносит удар щитом (' + dmg + ' ур.), но ' + target.name + ' устоял на ногах.');
  }
if (actor.isHero) gainPassiveXp('shield', 1);
  return true;
}
const arenaPropCache = {};
function getArenaPropImg(name) {
  if (arenaPropCache[name]) return arenaPropCache[name];
  const img = new Image();
  img.src = 'images/prop_' + name + '.png';
  img.onload = () => {
    try {
      const c = document.createElement('canvas');
      c.width = img.width; c.height = img.height;
      const x = c.getContext('2d'); x.drawImage(img, 0, 0);
      const id = x.getImageData(0, 0, c.width, c.height), d = id.data;
      const w = c.width, h = c.height, vis = new Uint8Array(w * h);
      const st = [0, w - 1, (h - 1) * w, h * w - 1];
      const bgR = d[0], bgG = d[1], bgB = d[2];
      while (st.length) {
        const p = st.pop();
        if (p < 0 || p >= w * h || vis[p]) continue;
        vis[p] = 1; const i = p * 4;
        const r = d[i], g = d[i + 1], b = d[i + 2];
        const min = Math.min(r, g, b), max = Math.max(r, g, b);
        const diff = Math.abs(r - bgR) + Math.abs(g - bgG) + Math.abs(b - bgB);
        if (diff < 85 || (min > 175 && max - min < 40)) {
          d[i + 3] = 0;
          const px = p % w, py = (p / w) | 0;
          if (px > 0) st.push(p - 1); if (px < w - 1) st.push(p + 1);
          if (py > 0) st.push(p - w); if (py < h - 1) st.push(p + w);
        }
      }
      x.putImageData(id, 0, 0);
      arenaPropCache[name] = c;
    } catch (e) {}
    if (battleState.active) drawIsoArena();
  };
  arenaPropCache[name] = img;
  return img;
}
function getArenaBgImage(biome) {
  const aliases = {
    tract: ['arena_tract', 'arena_old_road', 'arena_forest'],
    forest: ['arena_forest', 'arena_wolf_hollow', 'arena_coal_pits', 'arena_abandoned_mill'],
    swamp: ['arena_swamp', 'arena_rotten_bog', 'arena_troll_ford'],
    water_ruins: ['arena_water_ruins', 'arena_flooded_quarry', 'arena_ruins', 'arena_ruined_chapel'],
    goblin_cave: ['arena_goblin_cave', 'arena_cave'],
    dwarf_mines: ['arena_dwarf_mines', 'arena_jagged_cliffs', 'arena_cave'],
    lair_entrance: ['arena_lair_entrance', 'arena_wolf_hollow', 'arena_forest'],
    lair_wolf: ['arena_cave', 'arena_lair_entrance']
  };
  const key = battleState.nodeId || biome || 'forest';
  if (arenaBgCache[key]) return arenaBgCache[key];

  const candidates = aliases[key] || aliases[biome] || ['arena_' + key, 'arena_forest'];
  const img = new Image();
  let idx = 0;
  const tryNext = () => {
    if (idx < candidates.length) {
      img.src = 'images/' + candidates[idx++] + '.png';
    }
  };
  img.onerror = tryNext;
  img.onload = () => { if (battleState.active) drawIsoArena(); };
  tryNext();
  arenaBgCache[key] = img;
  return img;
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
  const ox = 86, oy = 115;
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

function isHexBlocked(r, c) {
  if (!battleState.terrain || !battleState.terrain[r]) return false;
  const v = battleState.terrain[r][c];
  return v === 1 || v === 7 || v === 8;
}
function generateBiomeTerrain(biome, nodeId = null) {
  const t = Array.from({ length: HEX_ROWS }, () => Array(HEX_COLS).fill(0));
  const variant = Math.floor(Math.random() * 3);

  if (nodeId === 'tract') {
    if (variant === 0) { t[1][3] = 7; t[1][4] = 8; t[1][5] = 8; t[4][2] = 2; t[4][3] = 9; t[5][2] = 9; }
    else if (variant === 1) { t[3][3] = 1; t[3][4] = 8; t[4][3] = 8; t[0][4] = 5; t[2][5] = 6; }
    else { t[2][2] = 2; t[2][3] = 9; t[3][2] = 9; t[4][4] = 7; t[4][5] = 8; t[4][6] = 8; }
  } else if (nodeId === 'forest' || biome === 'lair_entrance') {
    if (variant === 0) { t[1][2] = 2; t[1][3] = 9; t[2][2] = 9; t[3][4] = 7; t[3][5] = 8; t[3][6] = 8; }
    else if (variant === 1) { t[2][4] = 1; t[2][5] = 8; t[3][4] = 8; t[0][3] = 5; t[4][2] = 6; }
    else { t[1][4] = 7; t[1][5] = 8; t[1][6] = 8; t[3][1] = 2; t[3][2] = 9; t[4][1] = 9; }
  } else if (nodeId === 'swamp' || biome === 'swamp') {
    if (variant === 0) { t[1][3] = 3; t[2][2] = 3; t[2][4] = 3; t[4][2] = 7; t[4][3] = 8; t[4][4] = 8; }
    else if (variant === 1) { t[2][3] = 3; t[3][3] = 3; t[3][4] = 3; t[1][4] = 5; t[4][5] = 6; }
    else { t[0][3] = 3; t[1][4] = 3; t[3][2] = 7; t[3][3] = 8; t[3][4] = 8; }
  } else if (nodeId === 'water_ruins' || biome === 'ruins') {
    if (variant === 0) { t[1][2] = 1; t[1][3] = 8; t[2][2] = 8; t[3][4] = 4; t[4][2] = 6; }
    else if (variant === 1) { t[2][3] = 3; t[3][3] = 3; t[1][4] = 1; t[1][5] = 8; t[2][4] = 8; t[4][4] = 5; }
    else { t[3][2] = 1; t[3][3] = 8; t[4][2] = 8; t[1][3] = 4; t[2][5] = 5; }
  } else if (nodeId === 'goblin_cave' || nodeId === 'dwarf_mines' || biome === 'cave' || biome === 'lair_wolf') {
    if (variant === 0) { t[1][2] = 1; t[1][3] = 8; t[2][2] = 8; t[3][4] = 4; t[2][5] = 5; }
    else if (variant === 1) { t[3][3] = 1; t[3][4] = 8; t[4][3] = 8; t[1][4] = 6; t[0][3] = 4; }
    else { t[1][4] = 1; t[1][5] = 8; t[2][4] = 8; t[3][2] = 5; t[4][4] = 6; }
  } else {
    t[2][3] = 1; t[2][4] = 8; t[3][3] = 8; t[4][2] = 5;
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

  function startIsoBattle(biome, title, isNight, stage = 1, nodeId = null) {
  const hasTorch = hero.bag.some(it => it.type === 'torch' && it.count > 0);
  const rIdx = getRankIndex(hero.rep || 0);
  const units = buildAllyUnits();
  const spawnCoords = [
    { gx: 7, gy: 0 },
    { gx: 8, gy: 2 },
    { gx: 7, gy: 4 },
    { gx: 6, gy: 1 },
    { gx: 6, gy: 4 }
  ];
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
    active: true, nodeId, biome: effectiveBiome, stage, hasLairAfter, round: 1, activeUnitIdx: 0, selectedSkillIdx: -1,
    light: stage === 2 ? (hasTorch || hero.darkVision) : (!isNight || hasTorch || hero.darkVision),
    scroll: true, killsThisRun: 0, terrain: generateBiomeTerrain(biome, nodeId), terrainHp: { log: 12, chest: 8 }, units, corpses: [], history: []
  }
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

  ctx.save();
  if (shakeTime > 0) {
    const dx = (Math.random() - 0.5) * 2 * shakePower * shakeTime;
    const dy = (Math.random() - 0.5) * 2 * shakePower * shakeTime;
    ctx.translate(dx, dy);
  }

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
      const canMove = cur && cur.side === 'ally' && !cur.prone && cur.ap > 0 && dist <= cur.ap && dist > 0 && !isHexBlocked(r, c) && !occ;      

      let fill = cell === 3 ? 'rgba(30, 90, 130, 0.42)' : isHexBlocked(r, c) ? 'rgba(45, 52, 68, 0.55)' : 'rgba(235, 205, 145, 0.14)';
      let stroke = isHexBlocked(r, c) ? 'rgba(148, 163, 184, 0.45)' : 'rgba(245, 222, 165, 0.38)';
      let lw = 1.4;
      const canAtk = cur && cur.side === 'ally' && occ && occ.side === 'enemy' && cur.ap > 0 && dist <= atkRange + (cur.ap - 1);
      if (occ && occ === cur) { fill = 'rgba(250, 204, 21, 0.28)'; stroke = '#facc15'; lw = 2.2; }
      else if (canAtk) { fill = 'rgba(239, 68, 68, 0.28)'; stroke = '#ef4444'; lw = 2.0; }
      else if (canMove) { fill = 'rgba(74, 222, 128, 0.26)'; stroke = '#4ade80'; lw = 1.8; }
      drawHexPoly(ctx, sx, sy, HEX_R - 2, fill, stroke, lw);
      
       if (cell === 1) {
        const pImg = getArenaPropImg('rock');
        if (pImg instanceof HTMLCanvasElement || (pImg.complete && pImg.naturalWidth > 0)) {
          ctx.drawImage(pImg, sx - 25, sy - 38, 125, 110);
        } else {
          ctx.save();
          ctx.fillStyle = 'rgba(0,0,0,0.42)';
          ctx.beginPath(); ctx.ellipse(sx + 28, sy + 24, 56, 30, 0, 0, Math.PI * 2); ctx.fill();
          const rg = ctx.createRadialGradient(sx + 16, sy - 4, 8, sx + 28, sy + 14, 58);
          rg.addColorStop(0, '#94a3b8'); rg.addColorStop(0.6, '#475569'); rg.addColorStop(1, '#1e293b');
          ctx.fillStyle = rg;
          ctx.beginPath();
          ctx.moveTo(sx - 24, sy + 20); ctx.lineTo(sx - 10, sy - 24); ctx.lineTo(sx + 34, sy - 34);
          ctx.lineTo(sx + 76, sy - 14); ctx.lineTo(sx + 84, sy + 28); ctx.lineTo(sx + 32, sy + 46); ctx.closePath();
          ctx.fill(); ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 2; ctx.stroke();
          ctx.restore();
        }
      } else if (cell === 2) {
        const pImg = getArenaPropImg('bush');
        if (pImg instanceof HTMLCanvasElement || (pImg.complete && pImg.naturalWidth > 0)) {
          ctx.drawImage(pImg, sx - 25, sy - 36, 125, 108);
        } else {
          ctx.save();
          ctx.fillStyle = 'rgba(0,0,0,0.35)';
          ctx.beginPath(); ctx.ellipse(sx + 28, sy + 24, 54, 28, 0, 0, Math.PI * 2); ctx.fill();
          [[0, 0, 24], [48, 2, 24], [24, 34, 26], [24, -12, 22]].forEach(([ox, oy, rad]) => {
            const bg = ctx.createRadialGradient(sx + ox - 5, sy + oy - 5, 4, sx + ox, sy + oy, rad);
            bg.addColorStop(0, '#4ade80'); bg.addColorStop(1, '#14532d');
            ctx.fillStyle = bg;
            ctx.beginPath(); ctx.arc(sx + ox, sy + oy, rad, 0, Math.PI * 2); ctx.fill();
          });
          ctx.restore();
        }
      } else if (cell === 4) {
        const pImg = getArenaPropImg('chest');
        if (pImg instanceof HTMLCanvasElement || (pImg.complete && pImg.naturalWidth > 0)) {
          ctx.drawImage(pImg, sx - 22, sy - 26, 44, 38);
        } else {
          ctx.save();
          ctx.fillStyle = 'rgba(0,0,0,0.4)';
          ctx.beginPath(); ctx.ellipse(sx, sy + 8, 18, 7, 0, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#78350f'; ctx.strokeStyle = '#facc15'; ctx.lineWidth = 1.5;
          ctx.fillRect(sx - 14, sy - 10, 28, 16); ctx.strokeRect(sx - 14, sy - 10, 28, 16);
          ctx.fillStyle = '#facc15'; ctx.fillRect(sx - 3, sy - 4, 6, 5);
          ctx.restore();
        }
      } else if (cell === 5) {
        const pImg = getArenaPropImg('skeleton');
        if (pImg instanceof HTMLCanvasElement || (pImg.complete && pImg.naturalWidth > 0)) {
          ctx.drawImage(pImg, sx - 26, sy - 24, 52, 40);
        } else {
          ctx.save();
          ctx.strokeStyle = '#e2e8f0'; ctx.fillStyle = '#cbd5e1'; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.arc(sx - 10, sy - 2, 5, 0, Math.PI * 2); ctx.fill();
          ctx.beginPath(); ctx.moveTo(sx - 5, sy); ctx.lineTo(sx + 14, sy + 4); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(sx + 2, sy + 1); ctx.lineTo(sx - 2, sy + 9); ctx.moveTo(sx + 6, sy + 2); ctx.lineTo(sx + 12, sy - 6); ctx.stroke();
          ctx.restore();
        }
      } else if (cell === 6) {
        const pImg = getArenaPropImg('bones');
        if (pImg instanceof HTMLCanvasElement || (pImg.complete && pImg.naturalWidth > 0)) {
          ctx.drawImage(pImg, sx - 26, sy - 26, 52, 42);
        } else {
          ctx.save();
          ctx.fillStyle = 'rgba(0,0,0,0.35)';
          ctx.beginPath(); ctx.ellipse(sx, sy + 7, 19, 7, 0, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = '#f1f5f9'; ctx.lineWidth = 2.5;
          ctx.beginPath(); ctx.moveTo(sx - 12, sy + 4); ctx.lineTo(sx + 12, sy - 4); ctx.moveTo(sx - 10, sy - 5); ctx.lineTo(sx + 10, sy + 5); ctx.stroke();
          ctx.fillStyle = '#e2e8f0'; ctx.beginPath(); ctx.arc(sx, sy - 5, 5, 0, Math.PI * 2); ctx.fill();
          ctx.restore();

    }
      } else if (cell === 7) {
        const pImg = getArenaPropImg('log');
        if (pImg instanceof HTMLCanvasElement || (pImg.complete && pImg.naturalWidth > 0)) {
          ctx.drawImage(pImg, sx - 28, sy - 52, 210, 105);
        } else {
          ctx.save();
          ctx.fillStyle = 'rgba(0,0,0,0.42)';
          ctx.beginPath(); ctx.ellipse(sx + 74, sy + 10, 96, 12, 0, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#5c4033'; ctx.strokeStyle = '#2d1e17'; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.roundRect(sx - 24, sy - 11, 196, 20, 7); ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#4d7c0f';
          ctx.beginPath(); ctx.arc(sx + 10, sy - 10, 9, 0, Math.PI, true); ctx.arc(sx + 74, sy - 10, 11, 0, Math.PI, true); ctx.arc(sx + 132, sy - 10, 8, 0, Math.PI, true); ctx.fill();
          ctx.restore();
        }
      }     
      const corpse = (battleState.corpses || []).find(cr => cr.gx === c && cr.gy === r);
      if (corpse) {
        ctx.save();
        ctx.translate(sx, sy + 5);
        ctx.scale(1, 0.55);
        ctx.fillStyle = 'rgba(136, 19, 55, 0.65)';
        ctx.beginPath();
        ctx.arc(0, 0, 17, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        ctx.save();
        ctx.translate(sx, sy + 2);
        ctx.rotate(Math.PI / 2);
        ctx.globalAlpha = (corpse.looted && corpse.skinned) ? 0.45 : 0.85;
        ctx.font = (corpse.isAlpha ? '24px' : '20px') + ' "Segoe UI Emoji", "Apple Color Emoji", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(corpse.icon, 0, 4);
        ctx.restore();
        if (!corpse.looted || !corpse.skinned) {
          ctx.font = 'bold 10px sans-serif';
          ctx.fillStyle = '#facc15';
          ctx.textAlign = 'center';
          ctx.fillText(corpse.isBeast ? '🔪' : '🔍', sx + 14, sy - 6);
        }
      }  
     
     if (occ) {
        let drawX = sx, drawY = sy, tiltAngle = 0, flashHit = false;
        if (activeAnim) {
          const src = hexToScreen(activeAnim.fromGx, activeAnim.fromGy);
          const dst = hexToScreen(activeAnim.toGx, activeAnim.toGy);
          const p = activeAnim.t;

          if (activeAnim.unitId === occ.id) {
            if (activeAnim.type === 'pounce') {
              const arc = Math.sin(p * Math.PI) * 42;
              const prog = p < 0.6 ? (p / 0.6) * 0.72 : (1 - (p - 0.6) / 0.4) * 0.72;
              drawX = sx + (dst.sx - sx) * prog;
              drawY = sy + (dst.sy - sy) * prog - arc;
              tiltAngle = (dst.sx >= sx ? 1 : -1) * Math.sin(p * Math.PI) * 0.35;
            } else if (activeAnim.type === 'strike' || activeAnim.type === 'shield_bash' || activeAnim.type === 'bite') {
              let lunge = 0;
              if (p < 0.25) {
                lunge = -(p / 0.25) * 0.14;
                tiltAngle = (dst.sx >= sx ? -1 : 1) * (p / 0.25) * 0.28;
              } else if (p < 0.45) {
                const k = (p - 0.25) / 0.2;
                lunge = -0.14 + k * 0.74;
                tiltAngle = (dst.sx >= sx ? 1 : -1) * (-0.28 + k * 0.68);
              } else if (p < 0.65) {
                lunge = 0.60;
                tiltAngle = (dst.sx >= sx ? 1 : -1) * 0.40;
              } else {
                const k = 1 - (p - 0.65) / 0.35;
                lunge = 0.60 * k;
                tiltAngle = (dst.sx >= sx ? 1 : -1) * 0.40 * k;
              }
              drawX = sx + (dst.sx - sx) * lunge;
              drawY = sy + (dst.sy - sy) * lunge;
            } else if (activeAnim.type === 'shot') {
              const dirX = dst.sx >= sx ? 1 : -1;
              if (p < 0.42) {
                const drawP = p / 0.42;
                drawX -= dirX * drawP * 6;
                tiltAngle = -dirX * drawP * 0.16;
              } else if (p < 0.58) {
                const relP = 1 - (p - 0.42) / 0.16;
                drawX += dirX * relP * 4;
                tiltAngle = dirX * relP * 0.12;
              }
            }
          } else if (occ.gx === activeAnim.toGx && occ.gy === activeAnim.toGy && p >= 0.42 && p <= 0.85) {
            const hitP = (p - 0.42) / 0.43;
            const recoil = Math.sin(hitP * Math.PI) * 14;
            const dirX = Math.sign(dst.sx - src.sx) || 1;
            drawX += dirX * recoil;
            tiltAngle = dirX * Math.sin(hitP * Math.PI) * 0.25;
            flashHit = hitP < 0.45;
          }
        }
        const isTarget = cur && cur.side === 'ally' && occ.side === 'enemy' && cur.ap > 0 && dist <= atkRange + (cur.ap - 1);
        ctx.save(); ctx.translate(drawX, drawY + 4); ctx.scale(1, 0.65);
        ctx.beginPath(); ctx.arc(0, 0, occ.isAlpha ? 27 : 23, 0, Math.PI * 2); ctx.lineWidth = occ.isAlpha ? 4.5 : 3.5;
        ctx.strokeStyle = occ === cur ? '#f5d376' : isTarget ? '#ff3b3b' : occ.isAlpha ? '#f97316' : occ.side === 'ally' ? '#3b82f6' : 'rgba(239,68,68,0.6)';
        ctx.stroke(); ctx.restore();

        const spKey = getUnitSpriteKey(occ);
        const sp = spKey ? getCleanUnitSprite(spKey) : null;
        ctx.save();
        if (occ.prone) { ctx.translate(drawX, drawY); ctx.rotate(Math.PI / 2); ctx.translate(-drawX, -drawY); }
        if (tiltAngle) { ctx.translate(drawX, drawY + 8); ctx.rotate(tiltAngle); ctx.translate(-drawX, -drawY - 8); }
        if (flashHit) { ctx.filter = 'brightness(1.85) sepia(0.4)'; }
        ctx.save();
        ctx.fillStyle = 'rgba(0, 0, 0, 0.38)';
        ctx.beginPath();
        ctx.ellipse(drawX, drawY + 10, 20, 8, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        if (sp && sp.ready && sp.canvas) {
          const h = occ.isAlpha ? 94 : 82;
          const w = h * (sp.canvas.width / sp.canvas.height);
          ctx.drawImage(sp.canvas, drawX - w / 2, drawY - h + 14, w, h);
        }
          else {
          ctx.fillStyle = '#ffffff';
          ctx.font = (occ.isAlpha ? '28px' : '24px') + ' "Segoe UI Emoji", "Apple Color Emoji", sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(occ.icon || '⚔️', drawX, drawY + 2);
        }
        ctx.restore();

        if (occ.isAlpha) {
          ctx.font = '13px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('👑', drawX, drawY - 20);
        }
        const pw = 36, ph = 13;
        ctx.fillStyle = occ.side === 'ally' ? '#1d4ed8' : '#c2410c';
        ctx.strokeStyle = '#f0c850'; ctx.lineWidth = 1;
        ctx.fillRect(drawX - pw / 2, drawY + 11, pw, ph); ctx.strokeRect(drawX - pw / 2, drawY + 11, pw, ph);
        ctx.fillStyle = '#fff'; ctx.font = 'bold 10px sans-serif';
        ctx.fillText(occ.hp + '/' + occ.maxHp, drawX, drawY + 21);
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
  vfxList.forEach(v => {
    const p1 = hexToScreen(v.gx, v.gy);
    if (v.t < 0.35 && v.kind !== 'shot') return;
    const vt = v.kind === 'shot' ? v.t : (v.t - 0.35) / 0.65;
    ctx.save();
    ctx.globalAlpha = Math.max(0, 1 - vt * 0.9);
    if (v.kind === 'shield_bash' || v.kind === 'shield') {
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 5 * (1 - vt * 0.6);
      ctx.beginPath();
      ctx.arc(p1.sx, p1.sy, 14 + vt * 38, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(p1.sx, p1.sy, 8 + vt * 24, -Math.PI * 0.4, Math.PI * 0.4);
      ctx.stroke();
    } else if (v.kind === 'strike') {
      const grad = ctx.createLinearGradient(p1.sx - 26, p1.sy - 26, p1.sx + 26, p1.sy + 26);
      grad.addColorStop(0, 'rgba(255,255,255,0)');
      grad.addColorStop(0.5, '#fef08a');
      grad.addColorStop(1, '#f97316');
      ctx.strokeStyle = grad;
      ctx.lineWidth = 7 * (1 - vt * 0.7);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(p1.sx - 6, p1.sy, 28, -Math.PI * 0.45, Math.PI * 0.45 * Math.min(1, vt * 2.5));
      ctx.stroke();
      for (let s = 0; s < 5; s++) {
        const ang = -0.8 + s * 0.4;
        const dist = 12 + vt * 32;
        ctx.fillStyle = '#fde047';
        ctx.beginPath();
        ctx.arc(p1.sx + Math.cos(ang) * dist, p1.sy + Math.sin(ang) * dist, 2.5 * (1 - vt), 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (v.kind === 'bite') {
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      for (let k = -1; k <= 1; k++) {
        ctx.beginPath();
        ctx.moveTo(p1.sx - 16 + k * 6, p1.sy - 16);
        ctx.lineTo(p1.sx - 16 + k * 6 + 32 * Math.min(1, vt * 2), p1.sy - 16 + 32 * Math.min(1, vt * 2));
        ctx.stroke();
      }
  } else if (v.kind === 'shot') {
      const p2 = hexToScreen(v.tx, v.ty);
      const ang = Math.atan2(p2.sy - p1.sy, p2.sx - p1.sx);
      if (v.t < 0.45) {
        const pull = (v.t / 0.45) * 14;
        ctx.translate(p1.sx + Math.cos(ang) * 14, p1.sy + Math.sin(ang) * 14 - 4);
        ctx.rotate(ang);
        ctx.strokeStyle = '#d97706';
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.arc(-4, 0, 18, -Math.PI * 0.42, Math.PI * 0.42);
        ctx.stroke();
        ctx.strokeStyle = '#fef3c7';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(0, -17);
        ctx.lineTo(-pull, 0);
        ctx.lineTo(0, 17);
        ctx.stroke();
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(-pull, 0);
        ctx.lineTo(18 - pull * 0.4, 0);
        ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.moveTo(22 - pull * 0.4, 0);
        ctx.lineTo(15 - pull * 0.4, -3.5);
        ctx.lineTo(15 - pull * 0.4, 3.5);
        ctx.fill();
      } else {
        const ft = (v.t - 0.45) / 0.55;
        const ax = p1.sx + (p2.sx - p1.sx) * ft;
        const ay = p1.sy + (p2.sy - p1.sy) * ft - Math.sin(ft * Math.PI) * 20;
        ctx.translate(ax, ay);
        ctx.rotate(ang);
        const trail = ctx.createLinearGradient(-28, 0, 10, 0);
        trail.addColorStop(0, 'rgba(253, 224, 71, 0)');
        trail.addColorStop(1, 'rgba(254, 240, 138, 0.95)');
        ctx.strokeStyle = trail;
        ctx.lineWidth = 3.5;
        ctx.beginPath(); ctx.moveTo(-28, 0); ctx.lineTo(10, 0); ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.moveTo(15, 0); ctx.lineTo(8, -4); ctx.lineTo(8, 4); ctx.fill();
      }
    }
 });
 ctx.restore();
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
  triggerUnitAnim(cur, 'shield', cur.gx, cur.gy);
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
              if (isHexBlocked(r, c) || battleState.units.some(u => u.gx === c && u.gy === r && u.hp > 0)) continue;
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
        triggerUnitAnim(cur, atkRange > 1 ? 'shot' : 'strike', target.gx, target.gy);
        if (roll === 20) triggerScreenShake(9, 0.35);  
        const atkRes = calcAttackDamage(cur, atkRange > 1, roll === 20);
        const dmg = activeSkill ? ((activeSkill.dmg || 4) * (roll === 20 ? 2 : 1)) : atkRes.total;
        target.hp = Math.max(0, target.hp - dmg);
        addFloatingText(target.gx, target.gy, (roll === 20 ? 'КРИТ -' : '-') + dmg, roll === 20 ? '#f0c850' : '#ff5555');
        let msg = '⚔️ ' + cur.name + (activeSkill ? ' [' + activeSkill.name + ']' : '') + ' → «' + target.name + '»: -' + dmg + ' HP' + (activeSkill ? '!' : ' (' + atkRes.breakdown + ')!');       
        if (target.hp === 0) {
          msg += ' 💀 Повержен!';
          battleState.killsThisRun++;
          addBattleCorpse(target);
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
      const clickedCell = battleState.terrain[gy][gx];
    if (clickedUnitIdx === -1 && (clickedCell === 7 || clickedCell === 8 || clickedCell === 4)) {
      if (dist > atkRange) return addExpLog('sys', 'Подойдите ближе, чтобы разбить преграду!');
      const isLog = (clickedCell === 7 || clickedCell === 8);
      const key = isLog ? 'log' : 'chest';
      const atkRes = calcAttackDamage(cur, atkRange > 1, false);
      const dmg = activeSkill ? (activeSkill.dmg || 4) : atkRes.total;
      cur.ap--;
      battleState.selectedSkillIdx = -1;
      if (!battleState.terrainHp) battleState.terrainHp = { log: 12, chest: 8 };
      battleState.terrainHp[key] = Math.max(0, (battleState.terrainHp[key] || 10) - dmg);
      triggerUnitAnim(cur, atkRange > 1 ? 'shot' : 'strike', gx, gy);
      triggerScreenShake(5, 0.25);
      addFloatingText(gx, gy, '-' + dmg + ' HP', '#f59e0b');
      if (battleState.terrainHp[key] <= 0) {
        for (let r = 0; r < HEX_ROWS; r++) {
          for (let c = 0; c < HEX_COLS; c++) {
            const v = battleState.terrain[r][c];
            if (isLog && (v === 7 || v === 8)) battleState.terrain[r][c] = 0;
            if (!isLog && v === 4) battleState.terrain[r][c] = 0;
          }
        }
        if (isLog) {
          addExpLog('gm', '🪓 ' + cur.name + ' разбивает поваленное дерево в щепки! Проход открыт!');
        } else {
          const lootGold = 3 + Math.floor(Math.random() * 4);
          hero.gold += lootGold;
          addExpLog('gm', '💥 ' + cur.name + ' разбивает старый сундук! Внутри найдено +' + lootGold + ' з.!');
        }
      } else {
        addExpLog('gm', '🪓 ' + cur.name + ' бьёт по ' + (isLog ? 'бревну' : 'сундуку') + ' (-' + dmg + ' HP, осталось ' + battleState.terrainHp[key] + ' HP).');
      }
      if (cur.ap <= 0) switchToNextAlly();
      else { renderBattleHud(); drawIsoArena(); saveAll(); }
      return;
    }
      if (dist > 0 && dist <= cur.ap && !isHexBlocked(gy, gx) && clickedUnitIdx === -1) {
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
            if (isHexBlocked(r, c) || battleState.units.some(u => u.gx === c && u.gy === r && u.hp > 0)) continue;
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
            if (isHexBlocked(r, c) || battleState.units.some(u => u.gx === c && u.gy === r && u.hp > 0)) continue;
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
        triggerUnitAnim(en, usedPounce ? 'pounce' : 'bite', target.gx, target.gy);
      if (usedPounce) triggerScreenShake(6, 0.25);
        const enAtk = calcAttackDamage(en, (en.range || 1) > 1, rawRoll === 20);
      const rawDmg = enAtk.total + (usedPounce ? 1 : 0);
      const dmg = Math.max(1, rawDmg - absorb);
      target.hp = Math.max(0, target.hp - dmg);
      if (target.isHero) hero.hp = target.hp;
      else if (target.allyRef) target.allyRef.hp = target.hp;
      addFloatingText(target.gx, target.gy, '-' + dmg, '#ff4444');
      let extraTxt = (packAlly ? ' [Тактика стаи!]' : '') + ' (' + enAtk.breakdown + ')';        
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
  const cur = battleState.units[battleState.activeUnitIdx];
  if (!cur || cur.side !== 'ally') return;
  const list = battleState.corpses || [];
  const nearIdx = list.findIndex(c => hexDist(cur.gx, cur.gy, c.gx, c.gy) <= 1 && (!c.looted || !c.skinned));
  if (nearIdx === -1) {
    return addExpLog('sys', 'Рядом нет нетронутых трупов (подойдите вплотную к павшему врагу).');
  }
  const c = list[nearIdx];
  if (!c.looted) {
    c.looted = true;
    if (c.gold > 0) hero.gold += c.gold;
    const ex = hero.bag.find(x => x.name === c.lootName);
    if (ex) ex.count = (ex.count || 1) + 1;
    else hero.bag.push({ name: c.lootName, type: 'trophy', count: 1, cost: 3 });
    addExpLog('sys', '🔍 ' + cur.name + ' обыскивает тело (' + c.name + '): получено «' + c.lootName + '»' + (c.gold ? (' и +' + c.gold + ' з.') : '') + '!');
    renderBattleHud(); saveAll();
    if (typeof drawIsoArena === 'function') drawIsoArena();
    return;
  }

  if (!c.skinned) {
    c.skinned = true;
    const skinLvl = getPassiveLevel('skinning');
    const qty = (skinLvl >= 3 && Math.random() < 0.4) ? 2 : 1;
    const ex = hero.bag.find(x => x.name === c.lootName);
    if (ex) ex.count = (ex.count || 1) + qty;
    else hero.bag.push({ name: c.lootName, type: 'trophy', count: qty, cost: c.isAlpha ? 8 : 4 });

    const meatEx = hero.bag.find(x => x.name === 'Сырое мясо (1 шт.)');
    if (meatEx) meatEx.count = (meatEx.count || 1) + 1;
    else hero.bag.push({ name: 'Сырое мясо (1 шт.)', type: 'food', val: 35, count: 1, cost: 2 });

    gainPassiveXp('skinning', 1);
    addExpLog('sys', '🔪 ' + cur.name + ' разделывает тушу (' + c.name + '): в сумку добавлены «' + c.lootName + '» (x' + qty + ') и Сырое мясо!');
    renderBattleHud(); saveAll();
    if (typeof drawIsoArena === 'function') drawIsoArena();
  }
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

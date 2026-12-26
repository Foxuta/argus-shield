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
      for (let i = 0; i < d.length; i += 4) {
        const r = d[i], g = d[i + 1], b = d[i + 2];
        if (r > 235 && g > 235 && b > 235) d[i + 3] = 0;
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
    if (occ.sprite) return occ.sprite;
    if (/марод.*луч/i.test(occ.name)) return 'marauder_archer';
    if (/марод.*маг/i.test(occ.name)) return 'marauder_mage';
    if (/марод/i.test(occ.name)) return 'marauder';
    if (/гоблин.*луч|стрел/i.test(occ.name)) return 'goblin_archer';
    if (/гоблин.*шам/i.test(occ.name)) return 'goblin_shaman';
    if (/гоблин.*воин/i.test(occ.name)) return 'goblin';
    if (/хобгоблин/i.test(occ.name)) return 'hobgoblin';
    if (/гоблин/i.test(occ.name)) return 'goblin';
    if (occ.isAlpha) return 'wolf_alpha';
    if (/волк/i.test(occ.name)) return 'wolf';
    if (/тролл/i.test(occ.name)) return 'troll';
    if (/утопл|гул|упыр/i.test(occ.name)) return 'ghoul';
    if (/скелет/i.test(occ.name)) return 'skeleton';
    if (/совомед/i.test(occ.name)) return 'owlbear';
    if (/медвед/i.test(occ.name)) return 'bear';
    if (/паук/i.test(occ.name)) return 'spider';
    if (/аллигатор/i.test(occ.name)) return 'alligator';
    if (/доспех/i.test(occ.name)) return 'animated_armor';
    if (/крыс/i.test(occ.name)) return 'giant_rat';
    if (/мыш|нетопыр/i.test(occ.name)) return 'giant_bat';
    if (/фанатик/i.test(occ.name)) return 'cultist_fanatic';
    if (/культист/i.test(occ.name)) return 'cultist';
    if (/некромант/i.test(occ.name)) return 'necromancer';
    if (/орк/i.test(occ.name)) return 'orc';
    if (/пиявк/i.test(occ.name)) return 'giant_leech';
    return null;
  }
  const cls = occ.isHero ? hero.cls : (occ.allyRef ? occ.allyRef.cls : (occ.cls || 'Воин'));
  if (cls === 'Разведчик' || cls === 'Следопыт' || occ.clsId === 'scout') return 'ranger';
  if (cls === 'Ремесленник' || occ.clsId === 'artisan') return 'warrior';
  if (cls === 'Маг' || cls === 'Жрец' || occ.clsId === 'mage') return 'mage';
  const hasShield = occ.isHero
    ? !!(hero.equipped && hero.equipped.offHand && /щит/i.test(hero.equipped.offHand.name))
    : true;
  return hasShield ? 'warrior_shield' : 'warrior';
}

function rollDice(sides, count = 1) {
  let sum = 0;
  for (let i = 0; i < count; i++) sum += 1 + Math.floor(Math.random() * sides);
  return sum;
}

function getMonsterSaveDc(mob, statKey = 'strMod') {
  const pb = mob.pb || 2;
  const mod = mob[statKey] != null ? mob[statKey] : (mob.strMod || 0);
  return 8 + pb + mod;
}

function calcAttackDamage(attacker, isRanged, isCrit) {
  let diceSides = 6;
  let diceCount = 1;
  let sharpBonus = 0;
  let buffBonus = attacker.dmgBuff || 0;
  let statMod = 0;
  let passBonus = 0;
  if (attacker.isHero) {
    const wpn = hero.equipped && hero.equipped.mainHand;
    if (wpn) {
      diceSides = wpn.dice || (/двуруч|секир|длинн|арбалет|молот/i.test(wpn.name) ? 8 : /кинжал/i.test(wpn.name) ? 4 : 6);
      diceCount = wpn.diceCount || 1;
      if (wpn.twoHandDice && !(hero.equipped && hero.equipped.offHand)) {
        diceSides = wpn.twoHandDice;
      }
      sharpBonus = wpn.sharp || 0;
    } else {
      diceSides = 2;
    }
    let accBonus = 0;
    new Array('necklace', 'cloak', 'gloves', 'belt', 'strap', 'ring1', 'ring2').forEach(sl => {
      const it = hero.equipped && hero.equipped[sl];
      if (it && it.bonusDmg) accBonus += it.bonusDmg;
    });
    if (wpn && wpn.isOldFriend && wpn.hitStreak > 0) {
      if (typeof getDmgBuffRemainingSec === 'function' && getDmgBuffRemainingSec() > 0 && attacker.side === 'ally') {
      const baseEst = diceCount * Math.ceil(diceSides / 2) + statMod + buffBonus;
      buffBonus += Math.max(1, Math.round(baseEst * 0.1));
    }
       buffBonus += wpn.hitStreak;
    }
    passBonus = isRanged
      ? Math.floor(getPassiveLevel('bow') / 3)
      : Math.floor(getPassiveLevel(attacker.wpnType || 'oneHand') / 3);
  } else if (attacker.side === 'ally') {
    statMod = isRanged ? (attacker.dex || 2) : (attacker.str || 2);
  } else {
    diceSides = attacker.dice || 6;
    diceCount = attacker.diceCount || 1;
    statMod = isRanged ? (attacker.dexMod != null ? attacker.dexMod : 2) : (attacker.strMod != null ? attacker.strMod : 2);
    if (attacker.auraDmgBonus) buffBonus += attacker.auraDmgBonus;
  }
  const totalDice = diceCount * (isCrit ? 2 : 1);
  const diceTotal = rollDice(diceSides, totalDice);
  const extra = sharpBonus + buffBonus + passBonus;
  const total = Math.max(1, diceTotal + statMod + extra);
  const statName = isRanged ? 'Лов' : 'Сил';
  let breakdown = totalDice + 'к' + diceSides + '[' + diceTotal + ']';
  if (statMod !== 0) breakdown += (statMod > 0 ? ' + ' : ' - ') + statName + '[' + Math.abs(statMod) + ']';
  if (extra > 0) breakdown += ' + Бафф[' + extra + ']';
  return { total, breakdown };
}

function generateEnemyDrops(u) {
  const rnd = (min, max) => min + Math.floor(Math.random() * (max - min + 1));
  const chance = p => Math.random() < p;
  const pick = arr => arr.at(Math.floor(Math.random() * arr.length));
  const id = u.tplId || '';
  let gold = 0;
  const items = new Array();
  const addIt = it => items.push(Object.assign({ count: 1 }, it));

  if (id === 'marauder') {
    gold = rnd(10, 20);
    addIt(pick(new Array(
      { name: 'Ржавый меч мародёра', slot: 'mainHand', dice: 6, dmg: 3, wpnType: 'oneHand', cost: 6 },
      { name: 'Топор разбойника', slot: 'mainHand', dice: 6, dmg: 3, wpnType: 'oneHand', cost: 6 },
      { name: 'Окованная дубина', slot: 'mainHand', dice: 6, dmg: 3, wpnType: 'oneHand', cost: 5 }
    )));
    addIt({ name: 'Стёганая куртка мародёра (КД 11 + Лов)', slot: 'chest', baseAc: 11, maxDex: null, cost: 6 });
    if (u.hasShield || chance(0.4)) addIt({ name: 'Деревянный щит (+2 КД)', slot: 'offHand', shieldAc: 2, cost: 5 });
    addIt({ name: 'Вещмешок мародёра', type: 'material', cost: 6 });
    if (chance(0.3)) addIt({ name: 'Склянка с жиром', type: 'grease', cost: 4 });
    if (chance(0.3)) addIt({ name: 'Дымовая шашка (3 клетки)', type: 'smoke', cost: 5 });
    addIt(pick(new Array(
      { name: 'Бинты (1 шт.)', type: 'bandage', cost: 2 },
      { name: 'Факел (1 шт.)', type: 'torch', cost: 1 },
      { name: 'Дорожный паёк (1 шт.)', type: 'food', val: 40, cost: 2 }
    )));
  } else if (id === 'marauder_archer') {
    gold = rnd(10, 18);
    addIt({ name: 'Охотничий лук мародёра', slot: 'mainHand', dice: 6, dmg: 3, range: 4, wpnType: 'bow', cost: 8 });
    if (chance(0.4)) addIt({ name: 'Стёганый камзол разведчика (КД 11 + Лов)', slot: 'chest', baseAc: 11, maxDex: null, cost: 7 });
    addIt({ name: 'Вещмешок мародёра', type: 'material', cost: 6 });
    if (chance(0.6)) addIt({ name: 'Колчан утяжелённых стрел', type: 'material', cost: 4 });
    if (chance(0.5)) addIt(pick(new Array({ name: 'Бинты (1 шт.)', type: 'bandage', cost: 2 }, { name: 'Охотничий капкан', type: 'trap', cost: 4 })));
  } else if (id === 'marauder_mage') {
    gold = rnd(15, 28);
    addIt({ name: 'Посох отступника', slot: 'mainHand', dice: 6, dmg: 4, range: 3, wpnType: 'staff', cost: 12 });
    if (chance(0.45)) addIt({ name: 'Потрёпанная мантия мага (КД 10 + Лов)', slot: 'chest', baseAc: 10, maxDex: null, cost: 9 });
    addIt({ name: 'Вещмешок мародёра', type: 'material', cost: 6 });
    if (chance(0.4)) addIt({ name: 'Кристалл маны', type: 'material', cost: 9 });
    if (chance(0.6)) addIt({ name: 'Зелье лечения (+6 HP)', type: 'potion', cost: 6 });
  } else if (id === 'goblin_scout') {
    gold = rnd(2, 6);
    addIt(pick(new Array(
      { name: 'Ржавый кинжал гоблина', slot: 'mainHand', dice: 4, dmg: 2, wpnType: 'oneHand', cost: 3 },
      { name: 'Кривой тесак гоблина', slot: 'mainHand', dice: 6, dmg: 3, wpnType: 'oneHand', cost: 4 }
    )));
    if (chance(0.3)) addIt({ name: 'Деревянный щиток (+2 КД)', slot: 'offHand', shieldAc: 2, cost: 4 });
    addIt({ name: 'Гоблинский ушной трофей', type: 'material', count: rnd(1, 2), cost: 2 });
    if (chance(0.4)) addIt(pick(new Array({ name: 'Факел (1 шт.)', type: 'torch', cost: 1 }, { name: 'Бинты (1 шт.)', type: 'bandage', cost: 2 })));
  } else if (id === 'goblin_archer') {
    gold = rnd(3, 8);
    addIt({ name: 'Короткий лук гоблинов', slot: 'mainHand', dice: 6, dmg: 3, range: 4, wpnType: 'bow', cost: 5 });
    if (chance(0.6)) addIt({ name: 'Отравленные наконечники', type: 'material', cost: 3 });
    addIt({ name: 'Гоблинский ушной трофей', type: 'material', count: rnd(1, 2), cost: 2 });
  } else if (id === 'goblin_warrior') {
    gold = rnd(5, 12);
    addIt({ name: 'Зазубренный клинок гоблина', slot: 'mainHand', dice: 6, dmg: 3, wpnType: 'oneHand', cost: 5 });
    if (chance(0.4)) addIt({ name: 'Клёпаная кожанка гоблинов (КД 12 + Лов)', slot: 'chest', baseAc: 12, maxDex: null, cost: 7 });
    if (u.hasShield || chance(0.5)) addIt({ name: 'Окованный щит гоблинов (+2 КД)', slot: 'offHand', shieldAc: 2, cost: 6 });
    addIt({ name: 'Гоблинский ушной трофей', type: 'material', count: rnd(1, 2), cost: 2 });
    if (chance(0.3)) addIt({ name: 'Склянка с жиром', type: 'grease', cost: 4 });
    if (chance(0.25)) addIt({ name: 'Вонючая бомба', type: 'stink', cost: 5 });
  } else if (id === 'goblin_shaman') {
    gold = rnd(8, 16);
    addIt({ name: 'Посох-тотем гоблинов', type: 'material', cost: 8 });
    addIt({ name: 'Гоблинский ушной трофей', type: 'material', count: rnd(1, 2), cost: 2 });
    if (chance(0.4)) addIt({ name: 'Амулет из черепков (+1 КД)', slot: 'acc', bonusAc: 1, cost: 7 });
    if (chance(0.6)) addIt({ name: 'Зелье лечения (+6 HP)', type: 'potion', cost: 6 });
  } else if (id === 'hobgoblin') {
    gold = rnd(12, 25);
    addIt({ name: 'Меч «Ржавый друг»', slot: 'mainHand', dice: 8, dmg: 5, wpnType: 'oneHand', isRustyFriend: true, cost: 22, desc: 'При атаке накладывает на владельца кровотечение, но вводит в Ярость (любой физ. урон делится пополам).' });
    addIt({ name: 'Броня хобгоблина (КД 14 + Лов макс.2)', slot: 'chest', baseAc: 14, maxDex: 2, cost: 16 });
    if (u.hasShield || chance(0.4)) addIt({ name: 'Укреплённый железный щит (+2 КД)', slot: 'offHand', shieldAc: 2, cost: 10 });
    addIt({ name: 'Клык хобгоблина', type: 'material', count: rnd(1, 2), cost: 6 });
    if (chance(0.3)) addIt({ name: 'Жетон военачальника', type: 'material', cost: 8 });
  } else if (id === 'dire_wolf') {
    addIt({ name: 'Волчья шкура', type: 'material', cost: 4 });
    addIt({ name: 'Волчий жир', type: 'material', cost: 3 });
    addIt({ name: 'Сырое мясо (1 шт.)', type: 'food', val: 35, count: rnd(1, 2), cost: 2 });
    if (chance(0.4)) addIt({ name: 'Волчий клык', type: 'material', cost: 3 });
  } else if (id === 'alpha_wolf') {
    addIt({ name: 'Шкура Матёрого вожака', type: 'material', cost: 10 });
    addIt({ name: 'Клык вожака', type: 'material', count: rnd(1, 2), cost: 5 });
    addIt({ name: 'Волчий жир', type: 'material', cost: 3 });
    addIt({ name: 'Сырое мясо (1 шт.)', type: 'food', val: 35, count: rnd(2, 3), cost: 2 });
  } else if (id === 'troll') {
    gold = rnd(15, 30);
    addIt({ name: 'Огромная дубина тролля', slot: 'mainHand', dice: 8, dmg: 5, wpnType: 'twoHand', cost: 14 });
    addIt({ name: 'Кровь и шкура тролля', type: 'material', cost: 16 });
    if (chance(0.5)) gold += rnd(10, 25);
    } else if (id === 'ghoul') {
    gold = rnd(1, 5);
    addIt({ name: 'Коготь упыря', type: 'material', count: rnd(1, 2), cost: 5 });
    addIt({ name: 'Гнилая плоть', type: 'material', cost: 2 });
  } else if (id === 'skeleton') {
    gold = rnd(3, 10);
    addIt({ name: 'Древний ржавый меч', slot: 'mainHand', dice: 6, dmg: 3, wpnType: 'oneHand', cost: 5 });
    if (chance(0.45)) addIt({ name: 'Треснувший башенный щит (+2 КД)', slot: 'offHand', shieldAc: 2, cost: 7 });
    addIt({ name: 'Древний костяной амулет', type: 'material', cost: 4 });
  } else if (id === 'bear') {
    addIt({ name: 'Медвежья шкура', type: 'material', cost: 10 });
    addIt({ name: 'Медвежий жир', type: 'material', count: rnd(1, 2), cost: 4 });
    addIt({ name: 'Медвежьи когти', type: 'material', count: rnd(1, 2), cost: 4 });
    addIt({ name: 'Сырое мясо (1 шт.)', type: 'food', val: 35, count: rnd(3, 4), cost: 2 });
  } else if (id === 'spider') {
    addIt({ name: 'Паучья железа', type: 'material', cost: 8 });
    addIt({ name: 'Прочная паутина', type: 'material', count: rnd(1, 2), cost: 3 });
    addIt({ name: 'Хитиновый панцирь', type: 'material', cost: 6 });
  } else if (id === 'alligator') {
    addIt({ name: 'Толстая шкура аллигатора', type: 'material', cost: 12 });
    addIt({ name: 'Зубы аллигатора', type: 'material', count: rnd(1, 2), cost: 4 });
    addIt({ name: 'Сырое мясо (1 шт.)', type: 'food', val: 35, count: rnd(2, 3), cost: 2 });
  } else if (id === 'animated_armor') {
    gold = rnd(5, 15);
    addIt({ name: 'Двуручный меч стража', slot: 'mainHand', dice: 10, dmg: 5, wpnType: 'twoHand', cost: 18 });
    if (chance(0.35)) addIt({ name: 'Пластинчатый нагрудник руин (КД 16, тяж.)', slot: 'chest', baseAc: 16, maxDex: 0, cost: 20 });
    addIt({ name: 'Пластины закалённой стали', type: 'material', count: rnd(1, 2), cost: 14 });
    if (chance(0.4)) addIt({ name: 'Осколок рунного ядра', type: 'material', cost: 15 });
  } else if (id === 'giant_rat') {
    addIt({ name: 'Крысиный хвост', type: 'material', cost: 1 });
    addIt({ name: 'Гнилая плоть', type: 'material', cost: 1 });
  } else if (id === 'giant_bat') {
    addIt({ name: 'Крыло нетопыря', type: 'material', count: rnd(1, 2), cost: 3 });
    addIt({ name: 'Клыки летучей мыши', type: 'material', cost: 3 });
  } else if (id === 'cultist') {
    gold = rnd(8, 18);
    addIt({ name: 'Ритуальный кривой кинжал', slot: 'mainHand', dice: 4, dmg: 3, wpnType: 'oneHand', cost: 7 });
    addIt({ name: 'Медальон Тёмного Культа', type: 'material', cost: 8 });
    if (chance(0.5)) addIt({ name: 'Зелье лечения (+6 HP)', type: 'potion', cost: 6 });
  } else if (id === 'orc') {
    gold = rnd(10, 22);
    addIt({ name: 'Орочья секира', slot: 'mainHand', dice: 12, dmg: 5, wpnType: 'twoHand', cost: 15 });
    addIt({ name: 'Шкурный доспех орка (КД 12 + Лов макс.2)', slot: 'chest', baseAc: 12, maxDex: 2, cost: 10 });
    addIt({ name: 'Орочьи клыки', type: 'material', count: rnd(1, 2), cost: 5 });
  } else if (id === 'necromancer') {
    gold = rnd(18, 35);
    addIt({ name: 'Костяной жезл некроманта', slot: 'mainHand', dice: 6, dmg: 5, range: 3, wpnType: 'staff', cost: 22 });
    addIt({ name: 'Череп с рунами', type: 'material', cost: 15 });
    addIt({ name: 'Зелье лечения (+6 HP)', type: 'potion', cost: 6 });
  } else if (id === 'giant_leech') {
    addIt({ name: 'Железа пиявки', type: 'material', count: rnd(1, 2), cost: 4 });
  } else if (id === 'owlbear') {
    addIt({ name: 'Шкура и перья Совомеда', type: 'material', cost: 18 });
    addIt({ name: 'Клюв Совомеда', type: 'material', cost: 8 });
    addIt({ name: 'Когти Совомеда', type: 'material', count: 2, cost: 5 });
    addIt({ name: 'Сырое мясо (1 шт.)', type: 'food', val: 35, count: rnd(4, 5), cost: 2 });
  } else if (id === 'cultist_fanatic') {
    gold = rnd(15, 30);
    addIt({ name: 'Зачарованный ритуальный клинок', slot: 'mainHand', dice: 6, dmg: 5, wpnType: 'oneHand', cost: 18 });
    addIt({ name: 'Печать Верховного Культа', type: 'material', cost: 14 });
    addIt({ name: 'Зелье лечения (+6 HP)', type: 'potion', cost: 6 });
  } else {
    gold = u.isHumanoid ? rnd(2, 6) : 0;
    if (u.loot) addIt(Object.assign({}, u.loot));
  }
  return { gold, items };
}

function addBattleCorpse(u) {
  if (!u || !battleState.corpses) return;
  const isBeast = !u.isHumanoid && !u.isUndead && !u.isConstruct;
  const drops = generateEnemyDrops(u);
  const firstItem = drops.items.length > 0 ? drops.items.at(0) : null;
  battleState.corpses.push({
    gx: u.gx,
    gy: u.gy,
    name: u.name,
    icon: u.icon || '💀',
    isBeast,
    isAlpha: !!u.isAlpha,
    looted: isBeast,
    skinned: !isBeast,
    gold: drops.gold,
    dropItems: drops.items,
    lootName: firstItem ? firstItem.name : (u.loot ? u.loot.name : 'Трофей')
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
  if (arenaPropCache[name] !== undefined) return arenaPropCache[name];
  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.src = 'images/prop_' + name + '.png';
  img.onload = () => {
    try {
      const c = document.createElement('canvas');
      c.width = img.width;
      c.height = img.height;
      const x = c.getContext('2d');
      x.drawImage(img, 0, 0);
      const id = x.getImageData(0, 0, c.width, c.height);
      const d = id.data;
      const w = c.width, h = c.height;
      const vis = new Uint8Array(w * h);
      const st = [0, w - 1, (h - 1) * w, h * w - 1];
      const bgR = d[0], bgG = d[1], bgB = d[2];
      const isCornerDark = Math.max(bgR, bgG, bgB) < 110;
      const isCornerLight = Math.min(bgR, bgG, bgB) > 190;

      while (st.length) {
        const p = stackPop(st);
        if (p < 0 || p >= w * h || vis[p]) continue;
        vis[p] = 1;
        const i = p * 4;
       
        const r = d[i], g = d[i + 1], b = d[i + 2];
        const min = Math.min(r, g, b), max = Math.max(r, g, b);
        const diff = Math.abs(r - bgR) + Math.abs(g - bgG) + Math.abs(b - bgB);
        const matchBg = diff < 85 || (isCornerDark && max < 95) || (isCornerLight && min > 200 && max - min < 30);
        if (d[i + 3] < 20 || matchBg) {
          d[i + 3] = 0;
          const px = p % w, py = (p / w) | 0;
          if (px > 0) st.push(p - 1);
          if (px < w - 1) st.push(p + 1);
          if (py > 0) st.push(p - w);
          if (py < h - 1) st.push(p + w);
        }
      }
      x.putImageData(id, 0, 0);
      const out = document.createElement('canvas');
      out.width = w;
      out.height = h;
      const ox = out.getContext('2d');
      ox.filter = 'brightness(1.25) saturate(1.15)';
      ox.drawImage(c, 0, 0);
      arenaPropCache[name] = out;
    } catch (e) {
      arenaPropCache[name] = null;
    }
    if (battleState.active) drawIsoArena();
  };
  arenaPropCache[name] = img;
  return img;
}

function stackPop(st) { return st.pop(); }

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
  const cvs = document.getElementById('isoArena');
  const W = cvs ? cvs.width : 720;
  const H = cvs ? cvs.height : 460;
  const dx = HEX_R * 1.65;
  const dy = HEX_R * 1.18;
  const gridW = (HEX_COLS - 0.5) * dx;
  const gridH = (HEX_ROWS - 1) * dy;
  const ox = Math.max(54, (W - gridW) * 0.5);
  const oy = Math.max(85, (H - gridH) * 0.52);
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
  const dex = hero.stats['Ловкость'] || 0;
  let baseAc = 10;
  let maxDex = null;
  let shieldBonus = 0;
  let extraItemAc = 0;
  const chest = hero.equipped && hero.equipped.chest;
  if (chest) {
    if (typeof chest.baseAc === 'number') {
      baseAc = chest.baseAc;
      maxDex = chest.maxDex !== undefined ? chest.maxDex : null;
    } else if (chest.absorb) {
      baseAc = 10 + chest.absorb;
    }
  }
  const off = hero.equipped && hero.equipped.offHand;
  if (off) {
    shieldBonus = off.shieldAc || (/щит/i.test(off.name) ? 2 : 0);
  }
    new Array('head', 'necklace', 'cloak', 'pants', 'boots', 'gloves', 'belt', 'strap', 'ring1', 'ring2').forEach(sl => {  
    const it = hero.equipped && hero.equipped[sl];
    if (it) extraItemAc += (it.bonusAc || it.absorb || 0);
  });
  const appliedDex = (maxDex === null) ? dex : Math.min(maxDex, dex);
  const isLightOrNone = !chest || maxDex === null;
  const dodgeBonus = isLightOrNone ? Math.floor(getPassiveLevel('dodge') / 2) : 0;
  return { total: baseAc + appliedDex + shieldBonus + extraItemAc + (hero.acMod || 0) + dodgeBonus + extraBonus };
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
  const clsMap = { 'Воин': 'warrior', 'Разведчик': 'scout', 'Следопыт': 'scout', 'Маг': 'mage', 'Ремесленник': 'artisan' };
  const wpn = hero.equipped && hero.equipped.mainHand ? hero.equipped.mainHand : { dmg: 3, range: 1 };
  const legInfected = hero.infection && hero.infection.part === 'ногу';
  const heroMaxAp = legInfected ? 1 : 2;
  units.push({
    id: 'hero', isHero: true, name: hero.name, side: 'ally',
    cls: hero.cls, clsId: hero.clsId || clsMap[hero.cls] || 'warrior',
    gx: 1, gy: 2,
    hp: hero.hp, maxHp: hero.maxHp, ap: heroMaxAp, maxAp: heroMaxAp, ac: getHeroAc().total,
    prone: false, debuffs: {}, dmg: wpn.dmg || 3, range: wpn.range || 1, wpnType: wpn.wpnType || '',
    icon: hero.clsIcon || '🛡️', skills: hero.skills || []
  });
  (hero.party || []).forEach((p, idx) => {
    if (p.hp > 0 && !p.captured) {
      const effRange = (p.cls === 'Разведчик' || p.cls === 'Следопыт' || p.cls === 'Маг') ? Math.max(4, p.range || 4) : (p.range || 1);
      units.push({
        id: p.id, isHero: false, allyRef: p, name: p.name, side: 'ally',
        cls: p.cls, clsId: p.clsId || clsMap[p.cls] || 'warrior',
        gx: 0, gy: idx === 0 ? 1 : (idx === 1 ? 3 : 4),
        hp: p.hp, maxHp: p.maxHp, ap: 2, maxAp: 2, ac: 12, defBonus: 0, prone: false, debuffs: {},
        dmg: p.dmg || 4, range: effRange,
        icon: p.icon || '⚔️',
        skills: [{ name: p.skill, desc: p.skillDesc, range: effRange, dmg: p.dmg || 4, heal: p.heal || 0, cdMax: p.cdMax || 2, cd: 0, lvl: p.skillLvl || 1, xp: p.skillXp || 0 }]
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
  applyCustomHudLayout();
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
    ctx.fillStyle = 'rgba(10, 12, 16, 0.10)';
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
      const cellZone = (battleState.zones || new Array()).find(z => z.gx === c && z.gy === r);
      if (cellZone) {
        if (cellZone.type === 'ice') drawHexPoly(ctx, sx, sy, HEX_R - 4, 'rgba(56, 189, 248, 0.45)', '#7dd3fc', 2);
        else if (cellZone.type === 'smoke') drawHexPoly(ctx, sx, sy, HEX_R - 3, 'rgba(148, 163, 184, 0.65)', '#cbd5e1', 2);
        else if (cellZone.type === 'stink') drawHexPoly(ctx, sx, sy, HEX_R - 3, 'rgba(132, 204, 22, 0.45)', '#a3e635', 2);
      }
       if (cell === 1) {
        const pImg = getArenaPropImg('rock');
          if (pImg && pImg instanceof HTMLCanvasElement) {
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
        if (pImg instanceof HTMLCanvasElement) {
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
        if (pImg instanceof HTMLCanvasElement) {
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
        if (pImg instanceof HTMLCanvasElement) {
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
        if (pImg instanceof HTMLCanvasElement) {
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
        if (pImg instanceof HTMLCanvasElement) {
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
        ctx.save();
        if (!battleState.light && occ.side === 'enemy') {
          ctx.filter = 'grayscale(100%) brightness(0.28)';
        } else if (!battleState.light && occ.side === 'ally') {
          ctx.filter = 'drop-shadow(0 0 8px rgba(255, 225, 130, 0.7))';
        }
        const spKey = getUnitSpriteKey(occ);
        const sp = spKey ? getCleanUnitSprite(spKey) : null;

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
        } else {
          ctx.fillStyle = '#ffffff';
          ctx.font = (occ.isAlpha ? '28px' : '24px') + ' "Segoe UI Emoji", "Apple Color Emoji", sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(occ.icon || '⚔️', drawX, drawY + 2);
        }
        ctx.restore();
        ctx.filter = 'none';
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

  if (!battleState.light) { ctx.fillStyle = 'rgba(6, 9, 18, 0.08)'; ctx.fillRect(0, 0, W, H); }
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
  const topRes = document.getElementById('topResources');
const timeStr = (typeof TIMES_OF_DAY !== 'undefined' && worldState) ? TIMES_OF_DAY[worldState.timeSlot || 0] : 'День';
const infShort = hero.infection ? (' | 🤢 Инф: ' + hero.infection.daysLeft + 'д.') : '';
if (topRes) topRes.innerText = 'День ' + (hero.day || 1) + ' (' + timeStr + ') | HP: ' + hero.hp + '/' + hero.maxHp + ' | ' + hero.gold + ' з.' + infShort;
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
const actBox = document.getElementById('battleActions') || document.getElementById('battleSkills');
  const curAlly = battleState.units[battleState.activeUnitIdx];
  if (actBox && curAlly && curAlly.side === 'ally' && curAlly.hp < curAlly.maxHp * 0.5 && !battleState.secondWindUsed) {
    const adBtn = document.createElement('button');
    adBtn.className = 'btn btn-gold';
    adBtn.innerText = '❤️ Второе дыхание +4 HP [🎬]';
    adBtn.onclick = useBattleSecondWindAd;
    actBox.appendChild(adBtn);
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
    if (battleState.enemyTurnActive) return;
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
      const isPointBlankRanged = atkRange > 1 && dist === 1;
const roll = (hasArmInf || isPointBlankRanged) ? Math.min(r1, r2) : r1;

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
        if (activeSkill.slotCost && cur.isHero) {
        if ((hero.spellSlots || 0) < activeSkill.slotCost) {
          cur.ap++; activeSkill.cd = 0;
          return addExpLog('sys', '🔮 Недостаточно ячеек магии! Отдохните в таверне или расширьте источник у Наставника.');
        }
        hero.spellSlots -= activeSkill.slotCost;
      }
      if (activeSkill.elem === 'fire') {
        spawnElementalGround(target.gx, target.gy, 'fire', 2);
        addExpLog('sys', '🔥 Земля вокруг цели вспыхивает пламенем на 2 хода!');
      } else if (activeSkill.elem === 'ice') {
        spawnElementalGround(target.gx, target.gy, 'ice', 3);
        addExpLog('sys', '❄️ Земля вокруг цели покрывается льдом на 3 хода!');
      }
      if (activeSkill.aoeDice) {
        const dcSave = 10 + ((hero.stats && hero.stats['Интеллект']) || 0);
        battleState.units.filter(nb => nb.side === 'enemy' && nb.hp > 0 && nb !== target && hexDist(nb.gx, nb.gy, target.gx, target.gy) <= 1).forEach(nb => {
          const dexSave = 1 + Math.floor(Math.random() * 20) + ((nb.stats && nb.stats['Ловкость']) || 0);
          let splash = 1 + Math.floor(Math.random() * activeSkill.aoeDice);
          if (dexSave >= dcSave) splash = Math.floor(splash / 2);
          nb.hp = Math.max(0, nb.hp - splash);
          addExpLog('sys', '💥 Осколки задевают ' + nb.name + ' (спас Лов ' + dexSave + ' vs ' + dcSave + '): -' + splash + ' HP!');
        });
      }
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
        const skStatMod = (activeSkill && activeSkill.stat && cur.isHero && hero.stats) ? (hero.stats[activeSkill.stat] || 0) : 0;
      const skDiceRoll = (activeSkill && activeSkill.dice) ? (1 + Math.floor(Math.random() * activeSkill.dice) + skStatMod) : (activeSkill ? (activeSkill.dmg || 4) : 0);
      const rawPlayerDmg = activeSkill ? (Math.max(1, skDiceRoll) * (roll === 20 ? 2 : 1)) : atkRes.total;
        if (!activeSkill && cur.isHero) triggerRustyFriendOnAttack(cur);
        const dmg = modifyIncomingDamageDnd(target, rawPlayerDmg, activeSkill ? 'magic' : 'phys', atkRange > 1 && cur.wpnType === 'bow');
        if (typeof playSfx === 'function') playSfx(activeSkill ? 'magic' : (atkRange > 1 ? 'bow' : 'hit'));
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


const battleSleep = ms => new Promise(r => setTimeout(r, ms));

async function endBattleRound() {
  if (!battleState.active || battleState.enemyTurnActive) return;
  battleState.enemyTurnActive = true;
  try {
    battleState.round++;
    document.getElementById('fighterSkillPopup').style.display = 'none';
    processStartOfRoundZonesAndAuras();
    const enemies = battleState.units.filter(u => u.side === 'enemy' && u.hp > 0);
    for (const en of enemies) {
      if (!battleState.active || en.hp <= 0) continue;
      en.ap = en.maxAp || 2;
      if (en.lungeCd > 0) en.lungeCd--;
      if (en.trait === 'regen' && en.hp < en.maxHp) {
        if (en.regenBlocked > 0) {
          en.regenBlocked--;
          addExpLog('sys', '🔥 Ожог мешает ' + en.name + ' регенерировать в этом раунде!');
        } else {
          en.hp = Math.min(en.maxHp, en.hp + 3);
          addExpLog('sys', en.name + ' регенерирует +3 HP!');
        }
      }
      if (en.aggressiveRush && en.ap > 0) {
        const aliveAllies = battleState.units.filter(u => u.side === 'ally' && u.hp > 0);
        if (aliveAllies.length) {
          let nearA = aliveAllies[0], minD = 99;
          aliveAllies.forEach(a => { const d = hexDist(en.gx, en.gy, a.gx, a.gy); if (d < minD) { minD = d; nearA = a; } });
          if (minD > 1) {
            for (let r = 0; r < HEX_ROWS; r++) {
              for (let c = 0; c < HEX_COLS; c++) {
                if (!isHexBlocked(r, c) && !battleState.units.some(u => u.gx === c && u.gy === r && u.hp > 0) && hexDist(en.gx, en.gy, c, r) === 1 && hexDist(c, r, nearA.gx, nearA.gy) < minD) {
                  en.gx = c; en.gy = r;
                  addExpLog('sys', '⚡ ' + en.name + ' совершает Агрессивный рывок вперёд!');
                  drawIsoArena();
                  await battleSleep(420);
                  r = HEX_ROWS; break;
                }
              }
            }
          }
        }
      }
      while (en.ap > 0 && battleState.active) {
        const aliveAllies = battleState.units.filter(u => u.side === 'ally' && u.hp > 0);
        if (!aliveAllies.length) break;
        let target = aliveAllies[0], bestD = 99;
        aliveAllies.forEach(a => {
          const d = hexDist(en.gx, en.gy, a.gx, a.gy);
          if (d < bestD) { bestD = d; target = a; }
        });
        if (executeSpecialEnemyAbility(en, target)) {
          en.ap = 0;
          renderBattleHud(); drawIsoArena();
          await battleSleep(800);
          break;
        }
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
            drawIsoArena();
            await battleSleep(380);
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
          if (bestHex) {
            en.gx = bestHex.c; en.gy = bestHex.r; en.ap--;
            drawIsoArena(); await battleSleep(420);
            continue;
          } else break;
        }
        en.ap = 0;
        const packAlly = en.isWolf && battleState.units.some(u => u !== en && u.isWolf && u.hp > 0 && hexDist(u.gx, u.gy, target.gx, target.gy) <= 1);
        const inSmoke = (battleState.zones || new Array()).some(z => z.type === 'smoke' && ((z.gx === target.gx && z.gy === target.gy) || (z.gx === en.gx && z.gy === en.gy)));
        const smokePen = inSmoke ? ((en.range || 1) > 1 ? -4 : -2) : 0;
        const hasAdv = packAlly || target.prone || target.grappled;
        const r1 = Math.floor(Math.random() * 20) + 1;
        const r2 = Math.floor(Math.random() * 20) + 1;
        const rawRoll = hasAdv ? Math.max(r1, r2) : r1;
        const hitBonus = (en.pb || 2) + (en.strMod != null ? en.strMod : 2) + (en.auraHitBonus || 0) + (usedPounce ? 1 : 0) + smokePen - (en.stinkDebuff ? 2 : 0);
        const roll = rawRoll + hitBonus;
        if (!target.debuffs) target.debuffs = {};
        const effAc = (target.isHero ? getHeroAc().total : target.ac) + (target.defBonus || 0);
        if (roll >= effAc) {
          triggerRustyFriendOnAttack(en);
          triggerUnitAnim(en, usedPounce ? 'pounce' : ((en.range || 1) > 1 ? 'shot' : 'bite'), target.gx, target.gy);
          if (usedPounce) triggerScreenShake(6, 0.25);
          const enAtk = calcAttackDamage(en, (en.range || 1) > 1, rawRoll === 20);
          const rawDmg = enAtk.total + (usedPounce ? 1 : 0);
          const dmg = modifyIncomingDamageDnd(target, rawDmg, 'phys', (en.range || 1) > 1);
          if (typeof playSfx === 'function') playSfx((en.range || 1) > 1 ? 'bow' : 'hit');
          target.hp = Math.max(0, target.hp - dmg);
          if (target.isHero) hero.hp = target.hp;
          else if (target.allyRef) target.allyRef.hp = target.hp;
          addFloatingText(target.gx, target.gy, '-' + dmg, '#ff4444');
          let extraTxt = (packAlly ? ' [Тактика стаи!]' : '') + ' (' + enAtk.breakdown + ')';
          if (en.isLeech && !en.leechTargetId) {
            en.leechTargetId = target.id;
            target.grappled = true;
            extraTxt += ' 🩸 Пиявка намертво присосалась!';
          }
          if ((usedPounce || en.isGator) && !target.grappled) {
            const athlSave = rollDice(20, 1) + (target.isHero ? ((hero.stats['Сила'] || 0) + getPassiveLevel('athletics')) : (target.str || 1));
            const dcGrab = getMonsterSaveDc(en, 'strMod');
            if (athlSave < dcGrab) {
              if (usedPounce) target.prone = true;
              target.grappled = true;
              en.grabbedTargetId = target.id;
              extraTxt += ' 💥 Схвачен (на следующий ход потащит)!';
            } else if (target.isHero) gainPassiveXp('athletics', 1);
          }
          if (en.isWolf || en.isUndead) {
            if (en.isWolf && Math.random() < 0.35 && !target.debuffs.bleed) { target.debuffs.bleed = 3; extraTxt += ' 🩸 Кровотечение!'; }
            const infChance = en.isAlpha ? 0.20 : (en.isUndead ? 0.15 : 0.10);
            if (Math.random() < infChance && target.isHero && !hero.infection) {
              const part = Math.random() < 0.5 ? 'руку' : 'ногу';
              hero.infection = { part, daysLeft: 3 };
              extraTxt += ' 🤢 Инфекция (поражена ' + part + ', 3 дн. — срочно в Храм)!';
            }
          }
          addExpLog('gm', '⚠️ ' + en.name + ' атакует ' + target.name + ' (-' + dmg + ' HP)!' + extraTxt);
        } else {
          if (target.isHero) {
            if (hero.equipped && hero.equipped.offHand) gainPassiveXp('shield', 1);
            else gainPassiveXp('dodge', 1);
          }
          addFloatingText(target.gx, target.gy, 'Блок!', '#60a5fa');
          if (typeof playSfx === 'function') playSfx('block');
          addExpLog('gm', en.name + ' атакует ' + target.name + ', но защита держит удар (' + roll + ' vs КД ' + effAc + ')!');
        }
        renderBattleHud(); drawIsoArena();
        await battleSleep(800);
      }
    }
    battleState.units.forEach(u => {
      if (u.side === 'ally' && u.hp > 0) {
        if (!u.debuffs) u.debuffs = {};
        u.ap = u.maxAp; u.defBonus = 0; u.stinkDebuff = 0;
        if (u.fracture) u.ap = Math.max(1, u.ap - 1);
        if (u.debuffs.burn > 0) {
          u.hp = Math.max(0, u.hp - 2);
          if (u.isHero) hero.hp = u.hp; else if (u.allyRef) u.allyRef.hp = u.hp;
          u.debuffs.burn--;
          addFloatingText(u.gx, u.gy, '-2 (Огонь)', '#f97316');
          addExpLog('sys', '🔥 ' + u.name + ' горит и теряет 2 HP!');
        }
        if (u.debuffs.poison > 0) {
          u.hp = Math.max(0, u.hp - 1);
          if (u.isHero) hero.hp = u.hp; else if (u.allyRef) u.allyRef.hp = u.hp;
          u.debuffs.poison--;
          addFloatingText(u.gx, u.gy, '-1 (Яд)', '#84cc16');
          addExpLog('sys', '🧪 ' + u.name + ' страдает от яда (-1 HP)!');
        }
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
        (u.skills || new Array()).forEach(sk => { if (sk.cd > 0) sk.cd--; });
      }
    });
    const firstAlive = battleState.units.findIndex(u => u.side === 'ally' && u.hp > 0);
    battleState.activeUnitIdx = firstAlive !== -1 ? firstAlive : 0;
    if (handleAllyDeathAndSwitch()) return;
    addExpLog('sys', '--- Раунд ' + battleState.round + '. Ход вашего отряда ---');  
    renderBattleHud(); drawIsoArena(); saveAll();
  } finally {
    battleState.enemyTurnActive = false;
  }
}
         
function retreatFromBattle() {
  if (hero.hp <= 0) hero.hp = 1;
  battleState.active = false;
  saveAll(); enterOpenWorld();
}

function getHeroAc(extraBonus = 0) {
  const dex = hero.stats['Ловкость'] || 0;
  let baseAc = 10;
  let maxDex = null;
  let shieldBonus = 0;
  let extraItemAc = 0;
  const chest = hero.equipped && hero.equipped.chest;
  if (chest) {
    if (typeof chest.baseAc === 'number') {
      baseAc = chest.baseAc;
      maxDex = chest.maxDex !== undefined ? chest.maxDex : null;
    } else if (chest.absorb) {
      baseAc = 10 + chest.absorb;
    }
  }
  const off = hero.equipped && hero.equipped.offHand;
  if (off) {
    shieldBonus = off.shieldAc || (/щит/i.test(off.name) ? 2 : 0);
  }
  new Array('head', 'legs', 'acc').forEach(sl => {
    const it = hero.equipped && hero.equipped[sl];
    if (it) extraItemAc += (it.bonusAc || it.absorb || 0);
  });
  const appliedDex = (maxDex === null) ? dex : Math.min(maxDex, dex);
  const isLightOrNone = !chest || maxDex === null;
  const dodgeBonus = isLightOrNone ? Math.floor(getPassiveLevel('dodge') / 2) : 0;
  return { total: baseAc + appliedDex + shieldBonus + extraItemAc + (hero.acMod || 0) + dodgeBonus + extraBonus };
}

function giveDropItemsToBag(items) {
  const names = new Array();
  (items || new Array()).forEach(it => {
    const cnt = it.count || 1;
    names.push(it.name + (cnt > 1 ? ' (x' + cnt + ')' : ''));
    if (it.slot) {
      for (let k = 0; k < cnt; k++) {
        const copy = Object.assign({}, it);
        delete copy.count;
        hero.bag.push(copy);
      }
    } else {
      const ex = hero.bag.find(x => x.name === it.name && !x.slot);
      if (ex) ex.count = (ex.count || 1) + cnt;
      else hero.bag.push(Object.assign({}, it, { count: cnt }));
    }
  });
  return names;
}

function skinAndLootEnemies() {
  const cur = battleState.units.at(battleState.activeUnitIdx);
  if (!cur || cur.side !== 'ally') return;
  const list = battleState.corpses || new Array();
  const nearIdx = list.findIndex(c => hexDist(cur.gx, cur.gy, c.gx, c.gy) <= 1 && (!c.looted || !c.skinned));
  if (nearIdx === -1) {
    return addExpLog('sys', 'Рядом нет нетронутых трупов (подойдите вплотную к павшему врагу).');
  }
  const c = list.at(nearIdx);
  if (!c.looted) {
    c.looted = true;
    if (c.gold > 0) hero.gold += c.gold;
    const gotNames = giveDropItemsToBag(c.dropItems);
    const itemsStr = gotNames.length ? gotNames.join(', ') : 'пусто';
    addExpLog('sys', '🔍 ' + cur.name + ' обыскивает тело (' + c.name + '): ' + itemsStr + (c.gold ? (' и +' + c.gold + ' з.') : '') + '!');
    renderBattleHud(); saveAll();
    if (typeof drawIsoArena === 'function') drawIsoArena();
    return;
  }
  if (!c.skinned) {
    c.skinned = true;
    const skinLvl = getPassiveLevel('skinning');
    if (skinLvl >= 3 && Math.random() < 0.4 && c.dropItems && c.dropItems.length > 0) {
      c.dropItems.at(0).count = (c.dropItems.at(0).count || 1) + 1;
    }
    const gotNames = giveDropItemsToBag(c.dropItems);
    gainPassiveXp('skinning', 1);
    addExpLog('sys', '🔪 ' + cur.name + ' разделывает тушу (' + c.name + '): получено ' + (gotNames.join(', ') || 'трофеи') + '!');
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
  const v = inp.value.trim();
  if (!v) return;
  inp.value = '';
  if (/^(\/)?(убить всех|kill\s*all)$/i.test(v)) {
    if (!battleState || !battleState.active) {
      return addExpLog('sys', 'Команда работает только во время боя.');
    }
    const enemies = (battleState.units || []).filter(u => u.side === 'enemy' && u.hp > 0);
    if (!enemies.length) {
      return addExpLog('sys', 'На поле боя уже не осталось живых врагов.');
    }
    enemies.forEach(en => {
      en.hp = 0;
      battleState.killsThisRun = (battleState.killsThisRun || 0) + 1;
      addBattleCorpse(en);
      addFloatingText(en.gx, en.gy, '💀 Убит', '#ef4444');
      if (typeof activeQuest !== 'undefined' && activeQuest && (en.tplId === activeQuest.mobId || (activeQuest.mobId === 'dire_wolf' && en.isWolf))) {
        activeQuest.currentKills = Math.min(activeQuest.targetKills, activeQuest.currentKills + 1);
      }
    });
    addExpLog('sys', '⚡ Команда «убить всех»: повержено врагов — ' + enemies.length + '!');
    checkBattleVictory();
    renderBattleHud();
    drawIsoArena();
    saveAll();
    return;
  }
  sendCustomBattleAction(v);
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
/* === НАСТРАИВАЕМАЯ РАСКЛАДКА КНОПОК БОЯ (PUBG MOBILE STYLE) === */
let hudEditActive = false;
let hudSelectedId = null;
let hudDraftLayout = {};

function getHudOrientationKey() {
  return window.innerWidth > window.innerHeight ? 'landscape' : 'portrait';
}

function loadHudLayoutData() {
  try {
    return JSON.parse(localStorage.getItem('argus_battle_hud_v1') || '{}');
  } catch (e) {
    return {};
  }
}

function applyCustomHudLayout(customMap = null) {
  const allData = loadHudLayoutData();
  const map = customMap || allData[getHudOrientationKey()] || {};
  document.querySelectorAll('#screenExpedition [data-hud-id]').forEach(btn => {
    const id = btn.getAttribute('data-hud-id');
    const cfg = map[id];
    if (cfg && typeof cfg.x === 'number' && typeof cfg.y === 'number') {
      btn.classList.add('hud-custom-placed');
      btn.style.left = Math.max(0, Math.min(window.innerWidth - 40, cfg.x)) + 'px';
      btn.style.top = Math.max(0, Math.min(window.innerHeight - 36, cfg.y)) + 'px';
      if (cfg.w) btn.style.width = cfg.w + 'px';
      if (cfg.h) btn.style.height = cfg.h + 'px';
      btn.style.transform = 'scale(' + ((cfg.scale || 100) / 100) + ')';
      btn.style.opacity = ((cfg.alpha || 100) / 100).toFixed(2);
    } else {
      btn.classList.remove('hud-custom-placed');
      btn.style.left = '';
      btn.style.top = '';
      btn.style.width = '';
      btn.style.height = '';
      btn.style.transform = (cfg && cfg.scale && cfg.scale !== 100) ? ('scale(' + (cfg.scale / 100) + ')') : '';
      btn.style.opacity = (cfg && cfg.alpha && cfg.alpha !== 100) ? ((cfg.alpha / 100).toFixed(2)) : '';
    }
  });
}

function selectHudElement(id) {
  hudSelectedId = id;
  document.querySelectorAll('#screenExpedition [data-hud-id]').forEach(el => {
    el.classList.toggle('hud-selected', el.getAttribute('data-hud-id') === id);
  });
  const cfg = hudDraftLayout[id] || { scale: 100, alpha: 100 };
  const names = { bag: '🎒 Рюкзак', loot: '🔪 Трофеи', skills: '⚔️ Приёмы', defend: '🛡️ Оборона', wait: '⏳ Ждать', round: '🏁 Раунд', torch: '🔥 Свет' };
  const lbl = document.getElementById('hudSelectedLabel');
  if (lbl) lbl.innerText = 'Выбрано: ' + (names[id] || id);
  const sc = document.getElementById('hudScaleRange');
  const al = document.getElementById('hudAlphaRange');
  if (sc) { sc.value = cfg.scale || 100; document.getElementById('hudScaleVal').innerText = sc.value; }
  if (al) { al.value = cfg.alpha || 100; document.getElementById('hudAlphaVal').innerText = al.value; }
}

function updateSelectedHudProp(prop, val) {
  const num = parseInt(val, 10);
  if (prop === 'scale') document.getElementById('hudScaleVal').innerText = num;
  if (prop === 'alpha') document.getElementById('hudAlphaVal').innerText = num;
  if (!hudSelectedId) return;
  if (!hudDraftLayout[hudSelectedId]) hudDraftLayout[hudSelectedId] = { scale: 100, alpha: 100 };
  hudDraftLayout[hudSelectedId][prop] = num;
  applyCustomHudLayout(hudDraftLayout);
}

function toggleHudEditor(enable) {
  hudEditActive = enable;
  const scr = document.getElementById('screenExpedition');
  const bar = document.getElementById('hudEditorBar');
  if (!scr || !bar) return;
  scr.classList.toggle('hud-editing', enable);
  bar.style.display = enable ? 'block' : 'none';
  if (enable) {
    const allData = loadHudLayoutData();
    hudDraftLayout = JSON.parse(JSON.stringify(allData[getHudOrientationKey()] || {}));
    selectHudElement('skills');
  } else {
    applyCustomHudLayout();
  }
}

function saveCustomHudLayout() {
  const allData = loadHudLayoutData();
  allData[getHudOrientationKey()] = hudDraftLayout;
  localStorage.setItem('argus_battle_hud_v1', JSON.stringify(allData));
  toggleHudEditor(false);
  addExpLog('sys', '✅ Раскладка кнопок боя сохранена!');
}

function resetCustomHudLayout() {
  const allData = loadHudLayoutData();
  delete allData[getHudOrientationKey()];
  localStorage.setItem('argus_battle_hud_v1', JSON.stringify(allData));
  hudDraftLayout = {};
  applyCustomHudLayout({});
  addExpLog('sys', '🔄 Раскладка кнопок сброшена к стандартной.');
}

document.addEventListener('DOMContentLoaded', () => {
  applyCustomHudLayout();
  window.addEventListener('resize', () => { if (!hudEditActive) applyCustomHudLayout(); });

  let dragBtn = null, startX = 0, startY = 0, origLeft = 0, origTop = 0;

  document.querySelectorAll('#screenExpedition [data-hud-id]').forEach(btn => {
    btn.addEventListener('click', e => {
      if (hudEditActive) {
        e.preventDefault();
        e.stopImmediatePropagation();
        selectHudElement(btn.getAttribute('data-hud-id'));
      }
    }, true);

    btn.addEventListener('pointerdown', e => {
      if (!hudEditActive) return;
      e.preventDefault();
      e.stopPropagation();
      const id = btn.getAttribute('data-hud-id');
      selectHudElement(id);
      const rect = btn.getBoundingClientRect();
      dragBtn = btn;
      startX = e.clientX;
      startY = e.clientY;
      origLeft = rect.left;
      origTop = rect.top;
      if (!hudDraftLayout[id]) hudDraftLayout[id] = { scale: 100, alpha: 100 };
      hudDraftLayout[id].w = Math.round(rect.width);
      hudDraftLayout[id].h = Math.round(rect.height);
      btn.setPointerCapture(e.pointerId);
    });

    btn.addEventListener('pointermove', e => {
      if (!hudEditActive || dragBtn !== btn) return;
      const id = btn.getAttribute('data-hud-id');
      const nx = Math.max(0, Math.min(window.innerWidth - 36, origLeft + (e.clientX - startX)));
      const ny = Math.max(0, Math.min(window.innerHeight - 32, origTop + (e.clientY - startY)));
      hudDraftLayout[id].x = Math.round(nx);
      hudDraftLayout[id].y = Math.round(ny);
      applyCustomHudLayout(hudDraftLayout);
    });

    btn.addEventListener('pointerup', e => {
      if (dragBtn === btn) {
        dragBtn = null;
        try { btn.releasePointerCapture(e.pointerId); } catch (err) {}
      }
    });
  });
});
/* === БОЕВЫЕ ПРИЁМЫ ВСЕХ 25 ВРАГОВ, «РЖАВЫЙ ДРУГ» И ТАКТИЧЕСКИЕ ЗОНЫ (D&D 5e) === */
function ensureBattleZones() {
  if (!battleState.zones) battleState.zones = new Array();
  return battleState.zones;
}

function addBattleZone(type, cells, turns, dc) {
  const zones = ensureBattleZones();
  cells.forEach(c => {
    zones.push({ type, gx: c.gx, gy: c.gy, turns, dc: dc || 12 });
  });
}

function getAdjacentHexes(gx, gy) {
  const res = new Array();
  for (let x = 0; x < 9; x++) {
    for (let y = 0; y < 6; y++) {
      if (hexDist(gx, gy, x, y) === 1) res.push({ gx: x, gy: y });
    }
  }
  return res;
}

function isRustyFriendActive(u) {
  if (!u) return false;
  if (u.hasRustyFriend) return true;
  if (u.isHero && hero.equipped && hero.equipped.mainHand) {
    return !!(hero.equipped.mainHand.isRustyFriend || /ржавый друг/i.test(hero.equipped.mainHand.name));
  }
  return false;
}

function triggerRustyFriendOnAttack(u) {
  if (!isRustyFriendActive(u)) return;
  if (!u.debuffs) u.debuffs = {};
  u.debuffs.bleed = Math.max(u.debuffs.bleed || 0, 2);
  u.rustyRage = 1;
  addExpLog('sys', '🩸 Клинок «Ржавый друг» режет ладонь ' + u.name + ' (кровотечение), но вводит в ЯРОСТЬ (весь физ. урон делится пополам)!');
}

function modifyIncomingDamageDnd(target, rawDmg, dmgType = 'phys', isArrow = false) {
  let dmg = Math.max(1, rawDmg);
  if (dmg > 0 && dmgType === 'phys' && hasUnitPassive(target, 'iron_skin')) {
    const blockRoll = 1 + Math.floor(Math.random() * 6);
    dmg = Math.max(0, dmg - blockRoll);
    addExpLog('sys', '🛡️ Железная кожа (' + target.name + ') поглощает ' + blockRoll + ' физ. урона!');
  }
  if (dmgType === 'phys') {
    if (target.rustyRage > 0) {
      dmg = Math.max(1, Math.floor(dmg / 2));
      addExpLog('sys', '💢 Ярость «Ржавого друга» делит физический урон пополам (' + dmg + ')!');
    }
    if ((target.isUndead || target.isConstruct) && isArrow) {
      dmg = Math.max(1, Math.floor(dmg / 2));
    }
  }
  if (dmgType === 'fire' && target.trait === 'regen') {
    target.regenBlocked = 1;
    addExpLog('sys', '🔥 Огонь обжигает ' + target.name + ' — регенерация остановлена на 1 ход!');
  }
  return dmg;
}

function processStartOfRoundZonesAndAuras() {
  if (!battleState || !battleState.units) return;
  const zones = ensureBattleZones();
  for (let i = zones.length - 1; i >= 0; i--) {
    zones.at(i).turns -= 1;
    if (zones.at(i).turns <= 0) zones.splice(i, 1);
  }
  const shamanAlive = battleState.units.some(u => u.hp > 0 && u.auraBlood);
  const commanderAlive = battleState.units.some(u => u.hp > 0 && u.auraCommander);

  battleState.units.forEach(u => {
    if (u.hp <= 0) return;
    if (u.rustyRage > 0) u.rustyRage -= 1;

    if (u.side === 'enemy') {
      u.auraHitBonus = shamanAlive ? 2 : 0;
      u.auraDmgBonus = commanderAlive ? 1 : 0;
    }

    if (u.magicRegen && u.hp < u.maxHp) {
      const heal = rollDice(4, 1);
      u.hp = Math.min(u.maxHp, u.hp + heal);
      addExpLog('sys', '✨ Волшебная регенерация стягивает руны ' + u.name + ' (+' + heal + ' HP).');
    }

    if (u.leechTargetId) {
      const victim = battleState.units.find(x => x.id === u.leechTargetId && x.hp > 0);
      if (victim && hexDist(u.gx, u.gy, victim.gx, victim.gy) <= 1) {
        const drain = rollDice(4, 1);
        victim.hp = Math.max(0, victim.hp - drain);
        u.hp = Math.min(u.maxHp, u.hp + drain);
        addExpLog('sys', '🩸 ' + u.name + ' высасывает кровь из ' + victim.name + ' (-' + drain + ' HP, лечит себя)!');
      } else {
        u.leechTargetId = null;
      }
    }

    const cellZones = zones.filter(z => z.gx === u.gx && z.gy === u.gy);
    cellZones.forEach(z => {
      if (z.type === 'stink' && !u.isUndead && !u.isConstruct) {
        const conSave = rollDice(20, 1) + (u.isHero ? (hero.stats['Выносливость'] || 0) : (u.conMod || 0));
        if (conSave < z.dc) {
          u.ap = Math.max(0, (u.ap || 2) - 1);
          u.stinkDebuff = 1;
          addExpLog('sys', '🤢 ' + u.name + ' задыхается в тошнотворном облаке (спас Вын ' + conSave + ' < ' + z.dc + ': -1 ОД и -2 к атаке)!');
        }
      } else if (z.type === 'ice') {
        const dexSave = rollDice(20, 1) + (u.isHero ? (hero.stats['Ловкость'] || 0) : (u.dexMod || 0));
        if (dexSave < z.dc) {
          u.prone = true;
          addExpLog('sys', '❄️ ' + u.name + ' поскользнулся на льду (спас Лов ' + dexSave + ' < ' + z.dc + ') и упал!');
        }
      }
    });
  });
}
function executeSpecialEnemyAbility(enemy, target) {
  if (!enemy || !target || enemy.hp <= 0 || target.hp <= 0) return false;
  const id = enemy.tplId || '';
  const dist = hexDist(enemy.gx, enemy.gy, target.gx, target.gy);
  const dcStr = getMonsterSaveDc(enemy, 'strMod');
  const dcCon = getMonsterSaveDc(enemy, 'conMod');
  const dcInt = getMonsterSaveDc(enemy, 'intMod');
  const dcWis = getMonsterSaveDc(enemy, 'wisMod');

  if (enemy.selfDestructHp && enemy.hp <= enemy.selfDestructHp) {
    if (!enemy.primingBlast) {
      enemy.primingBlast = true;
      addExpLog('sys', '💥 ' + enemy.name + ' начинает читать запретный заговор самоподрыва! Убейте его или отбегите до следующего хода!');
      return true;
    } else {
      addExpLog('sys', '💥 ВЗРЫВ! ' + enemy.name + ' подрывает себя, накрывая всех вокруг!');
      const diceSides = id === 'cultist_fanatic' ? 8 : 6;
      battleState.units.forEach(u => {
        if (u.hp > 0 && u !== enemy && hexDist(enemy.gx, enemy.gy, u.gx, u.gy) <= 1) {
          const dexSave = rollDice(20, 1) + (u.isHero ? (hero.stats['Ловкость'] || 0) : (u.dexMod || 0));
          let dmg = rollDice(diceSides, 2);
          if (dexSave >= dcWis) dmg = Math.max(1, Math.floor(dmg / 2));
          u.hp = Math.max(0, u.hp - dmg);
          addExpLog('sys', '🔥 Взрыв задевает ' + u.name + ' на -' + dmg + ' HP (спас Лов ' + dexSave + ' vs КС ' + dcWis + ').');
        }
      });
      enemy.hp = 0;
      addBattleCorpse(enemy);
      return true;
    }
  }

  if (enemy.canRaiseDead && !enemy.usedRaise && battleState.corpses && battleState.corpses.length > 0) {
    const cIdx = battleState.corpses.findIndex(c => !c.isBeast && hexDist(enemy.gx, enemy.gy, c.gx, c.gy) <= 3);
    if (cIdx !== -1) {
      const corpse = battleState.corpses.splice(cIdx, 1).at(0);
      enemy.usedRaise = true;
      battleState.units.push({
        id: 'sk_' + Date.now(), tplId: 'skeleton', sprite: 'skeleton', side: 'enemy',
        name: 'Поднятый скелет', icon: '💀', gx: corpse.gx, gy: corpse.gy,
        hp: 10, maxHp: 10, ac: 13, pb: 2, strMod: 2, dexMod: 2, conMod: 2, dice: 6, range: 1, ap: 0, isUndead: true
      });
      addExpLog('sys', '💀 ' + enemy.name + ' поднимает труп (' + corpse.name + ') как Скелета-воина!');
      return true;
    }
  }

  if (enemy.grabbedTargetId) {
    const victim = battleState.units.find(u => u.id === enemy.grabbedTargetId && u.hp > 0);
    if (victim && hexDist(enemy.gx, enemy.gy, victim.gx, victim.gy) <= 1) {
      const resist = rollDice(20, 1) + (victim.isHero ? ((hero.stats['Сила'] || 0) + getPassiveLevel('athletics')) : (victim.str || 1));
      if (resist >= dcStr) {
        enemy.grabbedTargetId = null;
        victim.grappled = false;
        addExpLog('sys', '💪 ' + victim.name + ' упирается и вырывается из хватки ' + enemy.name + ' (' + resist + ' >= КС ' + dcStr + ')!');
      } else if (enemy.isGator) {
        victim.suffocating = true;
        const drownDmg = rollDice(6, 1);
        victim.hp = Math.max(0, victim.hp - drownDmg);
        addExpLog('sys', '🐊 ' + enemy.name + ' утаскивает ' + victim.name + ' под воду! Жертва задыхается (-' + drownDmg + ' HP)!');
      } else {
        addExpLog('sys', '🐺 ' + enemy.name + ' тащит схваченного ' + victim.name + ' в сторону логова! Срочно отбейте союзника!');
      }
      return true;
    } else {
      enemy.grabbedTargetId = null;
    }
  }

  if (id === 'marauder' && !enemy.usedSmoke && enemy.hp <= enemy.maxHp * 0.5 && dist <= 3) {
    enemy.usedSmoke = true;
    const adj = getAdjacentHexes(enemy.gx, enemy.gy).slice(0, 2);
    addBattleZone('smoke', new Array({ gx: enemy.gx, gy: enemy.gy }).concat(adj), 2, 12);
    addExpLog('sys', '💨 ' + enemy.name + ' бросает дымовую шашку — 3 клетки заволакивает густым дымом на 2 хода!');
    return true;
  }

  if ((id === 'goblin_warrior' || id === 'marauder') && !enemy.usedBomb && dist <= 3) {
    if (battleState.light && Math.random() < 0.45) {
      enemy.usedBomb = true;
      if (!target.debuffs) target.debuffs = {};
      target.debuffs.burn = 2;
      addExpLog('sys', '🔥 ' + enemy.name + ' кидает Склянку с жиром в свет факела — ' + target.name + ' вспыхивает на 2 хода (-2 HP/ход)!');
      return true;
    } else if (id === 'goblin_warrior' && Math.random() < 0.35) {
      enemy.usedBomb = true;
      addBattleZone('stink', new Array({ gx: target.gx, gy: target.gy }), 3, dcCon);
      addExpLog('sys', '🤢 ' + enemy.name + ' швыряет Вонючую бомбу под ноги ' + target.name + ' — ядовитое облако на 3 хода (КС ' + dcCon + ')!');
      return true;
    }
  }

  if (id === 'marauder_mage' && !enemy.usedIceArrow && dist <= 3) {
    enemy.usedIceArrow = true;
    const atk = rollDice(20, 1) + (enemy.intMod || 3);
    const ac = target.isHero ? getHeroAc().total : (target.ac || 12);
    if (atk >= ac) {
      const mainDmg = rollDice(10, 1);
      target.hp = Math.max(0, target.hp - mainDmg);
      addExpLog('sys', '❄️ ' + enemy.name + ' выпускает Стрелу льда в ' + target.name + ' (-' + mainDmg + ' HP)!');
    } else {
      addExpLog('sys', '❄️ Стрела льда ' + enemy.name + ' разбивается о землю рядом с ' + target.name + '!');
    }
    const blastCells = new Array({ gx: target.gx, gy: target.gy }).concat(getAdjacentHexes(target.gx, target.gy).slice(0, 2));
    addBattleZone('ice', blastCells, 3, dcInt);
    battleState.units.forEach(u => {
      if (u.hp > 0 && blastCells.some(c => c.gx === u.gx && c.gy === u.gy)) {
        const dexSave = rollDice(20, 1) + (u.isHero ? (hero.stats['Ловкость'] || 0) : (u.dexMod || 0));
        if (dexSave < dcInt) {
          const splash = rollDice(4, 1);
          u.hp = Math.max(0, u.hp - splash);
          addExpLog('sys', '🧊 Осколки льда ранят ' + u.name + ' на -' + splash + ' HP (спас Лов ' + dexSave + ' < КС ' + dcInt + ')!');
        }
      }
    });
    return true;
  }

  if (id === 'marauder_archer' && !enemy.usedKnockdown && dist >= 2 && dist <= 4) {
    enemy.usedKnockdown = true;
    const atk = rollDice(20, 1) + (enemy.dexMod || 3);
    const ac = target.isHero ? getHeroAc().total : (target.ac || 12);
    if (atk >= ac) {
      const dmg = rollDice(6, 1) + (enemy.dexMod || 3);
      target.hp = Math.max(0, target.hp - dmg);
      const strSave = rollDice(20, 1) + (target.isHero ? (hero.stats['Сила'] || 0) : (target.str || 1));
      if (strSave < getMonsterSaveDc(enemy, 'dexMod')) {
        target.prone = true;
        addExpLog('sys', '🏹 Опрокидывающий снаряд ' + enemy.name + ' сбивает ' + target.name + ' с ног (-' + dmg + ' HP)!');
      } else {
        addExpLog('sys', '🏹 Утяжелённая стрела ' + enemy.name + ' ранит ' + target.name + ' (-' + dmg + ' HP), но боец устоял!');
      }
    } else {
      addExpLog('sys', '🏹 Опрокидывающий снаряд ' + enemy.name + ' пролетает мимо!');
    }
    return true;
  }

  if (id === 'goblin_scout' && !enemy.usedDagger && dist >= 2 && dist <= 3) {
    enemy.usedDagger = true;
    const atk = rollDice(20, 1) + (enemy.dexMod || 2);
    const ac = target.isHero ? getHeroAc().total : (target.ac || 12);
    if (atk >= ac) {
      const dmg = rollDice(4, 1) + (enemy.dexMod || 2);
      target.hp = Math.max(0, target.hp - dmg);
      const conSave = rollDice(20, 1) + (target.isHero ? (hero.stats['Выносливость'] || 0) : (target.conMod || 0));
      if (conSave < getMonsterSaveDc(enemy, 'dexMod')) {
        if (!target.debuffs) target.debuffs = {};
        target.debuffs.poison = 2;
        addExpLog('sys', '🗡️ ' + enemy.name + ' метает отравленный кинжал в ' + target.name + ' (-' + dmg + ' HP + Яд на 2 хода)!');
      } else {
        addExpLog('sys', '🗡️ Отравленный кинжал ' + enemy.name + ' ранит ' + target.name + ' (-' + dmg + ' HP), но яд не подействовал.');
      }
    } else {
      addExpLog('sys', '🗡️ Метательный кинжал ' + enemy.name + ' уходит мимо!');
    }
    return true;
  }

  if (id === 'hobgoblin' && !enemy.usedStone && dist >= 2 && dist <= 4) {
    enemy.usedStone = true;
    const atk = rollDice(20, 1) + (enemy.strMod || 3);
    const ac = target.isHero ? getHeroAc().total : (target.ac || 12);
    if (atk >= ac) {
      const dmg = rollDice(6, 1) + (enemy.strMod || 3);
      target.hp = Math.max(0, target.hp - dmg);
      addExpLog('sys', '🪨 ' + enemy.name + ' швыряет тяжёлый булыжник в ' + target.name + ' (-' + dmg + ' HP)!');
    } else {
      addExpLog('sys', '🪨 Камень ' + enemy.name + ' со свистом пролетает мимо!');
    }
    return true;
  }

  if (id === 'goblin_warrior' && dist === 1 && Math.random() < 0.4) {
    const strSave = rollDice(20, 1) + (target.isHero ? (hero.stats['Сила'] || 0) : (target.str || 1));
    if (strSave < dcStr) {
      target.prone = true;
      addExpLog('sys', '🦵 ' + enemy.name + ' делает подножку и сбивает ' + target.name + ' с ног!');
    } else {
      addExpLog('sys', '🛡️ ' + enemy.name + ' бьёт щитом, но ' + target.name + ' удерживает стойку!');
    }
    return true;
  }

  if (enemy.heavyBlow && dist === 1 && Math.random() < 0.45) {
    const dmg = rollDice(enemy.dice || 6, 2) + (enemy.strMod || 4);
    target.hp = Math.max(0, target.hp - dmg);
    const conSave = rollDice(20, 1) + (target.isHero ? (hero.stats['Выносливость'] || 0) : (target.conMod || 1));
    if (conSave < dcStr) {
      target.fracture = true;
      addExpLog('sys', '🐻 Мощный удар ' + enemy.name + ' наносит -' + dmg + ' HP и ломает кости ' + target.name + ' (ТРАВМА/ПЕРЕЛОМ, спас Тела ' + conSave + ' < КС ' + dcStr + ')!');
    } else {
      addExpLog('sys', '🐻 Мощный удар ' + enemy.name + ' наносит -' + dmg + ' HP, но ' + target.name + ' выдерживает без перелома!');
    }
    return true;
  }

  return false;
}
function handleAllyDeathAndSwitch() {
  if (!battleState || !battleState.units) return false;
  const aliveAllies = battleState.units.filter(u => u.side === 'ally' && u.hp > 0);

  // 1. Погиб весь отряд — окончательный конец игры (удаление сохранения)
  if (aliveAllies.length === 0) {
    battleState.active = false;
    addExpLog('sys', '💀 Весь отряд пал в бою... Летопись обрывается.');
    setTimeout(() => {
      alert('💀 Весь ваш отряд погиб! Игра окончена.');
      if (typeof deleteHeroNoConfirm === 'function') deleteHeroNoConfirm();
      else {
        localStorage.removeItem('argus_hero_save');
        location.reload();
      }
    }, 400);
    return true;
  }

  // 2. Погиб главный герой, но в команде есть выживший наёмник — переключаемся на него!
  const heroUnit = battleState.units.find(u => u.isHero);
  if (heroUnit && heroUnit.hp <= 0) {
    const survivor = aliveAllies[0];
    addExpLog('sys', '🕯️ ' + hero.name + ' пал смертью храбрых! Командование отрядом принимает ' + survivor.name + '!');
    hero.name = survivor.name;
    hero.cls = survivor.cls || hero.cls;
    hero.clsIcon = survivor.icon || hero.clsIcon;
    hero.school = survivor.school || '';
    hero.hp = survivor.hp;
    hero.maxHp = survivor.maxHp;
    if (survivor.skill) {
      hero.skills = [{
        name: survivor.skill,
        desc: survivor.skillDesc || 'Боевой приём наёмника',
        range: survivor.range || 1,
        dmg: survivor.dmg || 4,
        heal: survivor.heal || 0,
        cdMax: survivor.cdMax || 2,
        cd: survivor.cd || 0,
        lvl: survivor.skillLvl || 1,
        xp: 0
      }];
    }
    hero.party = (hero.party || []).filter(p => p.name !== survivor.name && p.hp > 0);
    survivor.isHero = true;
    survivor.allyRef = null;
    const deadIdx = battleState.units.indexOf(heroUnit);
    if (deadIdx !== -1) battleState.units.splice(deadIdx, 1);
    saveAll();
  }

  // 3. Убираем погибших наёмников из списка отряда и переключаем ход на живого бойца
  if (hero && Array.isArray(hero.party)) {
    hero.party = hero.party.filter(p => p.hp > 0);
  }
  const cur = battleState.units[battleState.activeUnitIdx];
  if (!cur || cur.side !== 'ally' || cur.hp <= 0) {
    const nextIdx = battleState.units.findIndex(u => u.side === 'ally' && u.hp > 0);
    if (nextIdx !== -1) {
      battleState.activeUnitIdx = nextIdx;
      addExpLog('sys', '⚔️ Управление переключено на: ' + battleState.units[nextIdx].name + '.');
    }
  }
  return false;
}
function useBattleSecondWindAd() {
  if (!battleState || !battleState.active) return;
  if (battleState.secondWindUsed) return alert('Второе дыхание уже использовано в этом бою!');
  const u = battleState.units[battleState.activeUnitIdx];
  if (!u || u.side !== 'ally') return;
  showRewardedBonus('second_wind', () => {
    battleState.secondWindUsed = true;
    u.hp = Math.min(u.maxHp, u.hp + 4);
    if (u.isHero) hero.hp = u.hp;
    else if (u.allyRef) u.allyRef.hp = u.hp;
    if (typeof playSfx === 'function') playSfx('heal');
    addExpLog('sys', '❤️ Второе дыхание! ' + u.name + ' восстанавливает +4 HP без траты ОД!');
    renderBattleHud(); drawIsoArena();
  });
}
/* === НОВАЯ БОЕВАЯ МЕХАНИКА: ЯЧЕЙКИ МАГИИ, СТИХИЙНАЯ ЗЕМЛЯ, ЖЕЛЕЗНАЯ КОЖА И CR === */
function hasUnitPassive(u, passiveId) {
  if (!u) return false;
  if (u.isHero && hero && Array.isArray(hero.passives)) {
    return hero.passives.some(p => p.id === passiveId);
  }
  return Array.isArray(u.passives) && u.passives.some(p => p.id === passiveId);
}

function getMonsterCR(mob) {
  if (mob.cr !== undefined) return mob.cr;
  const r = mob.rank || 0;
  if (r === 0) return mob.maxHp <= 7 ? 0.25 : 0.5;
  if (r === 1) return 1;
  if (r === 2) return 2;
  return r + 1;
}

function buildBalancedEncounter(biome, baseRank) {
  const partySize = 1 + (hero.party ? hero.party.filter(p => p.hp > 0).length : 0);
  const heroPower = 1 + Math.floor((hero.rep || 0) / 60) + (hero.lvl || 1) * 0.5;
  let crBudget = Math.max(0.75, (heroPower * 0.65) + (partySize - 1) * 0.65 + baseRank * 0.5);

  const pool = MONSTERS_DB.filter(m => m.biomes.includes(biome) && m.rank <= baseRank + 1);
  const candidates = pool.length ? pool : MONSTERS_DB.slice(0, 6);
  const spawned = [];
  let guard = 0;

  while (crBudget > 0.15 && spawned.length < 6 && guard < 25) {
    guard++;
    const affordable = candidates.filter(m => getMonsterCR(m) <= crBudget + 0.25);
    const pick = affordable.length
      ? affordable[Math.floor(Math.random() * affordable.length)]
      : candidates[0];
    const cr = getMonsterCR(pick);
    spawned.push(Object.assign({}, pick, { cr }));
    crBudget -= cr;
  }
  return spawned.length ? spawned : [candidates[0]];
}

function spawnElementalGround(centerX, centerY, type, turns) {
  if (!battleState) return;
  const zones = ensureBattleZones();
  const dirs = [[0,0],[1,0],[-1,0],[0,1],[0,-1],[1,-1],[-1,1]];
  dirs.forEach(([dx, dy]) => {
    const gx = centerX + dx, gy = centerY + dy;
    if (gx >= 0 && gx < HEX_COLS && gy >= 0 && gy < HEX_ROWS) {
      for (let i = zones.length - 1; i >= 0; i--) {
        if (zones[i].gx === gx && zones[i].gy === gy) zones.splice(i, 1);
      }
      zones.push({ gx: gx, gy: gy, type: type, turns: turns });
    }
  });
}

function checkUnitHazardStepOrTurn(u) {
  if (!u || u.hp <= 0 || !battleState) return;
  const zones = ensureBattleZones();
  const z = zones.find(zone => zone.gx === u.gx && zone.gy === u.gy && (zone.type === 'fire' || zone.type === 'ice'));
  if (!z) return;
  const dexMod = (u.stats && u.stats['Ловкость']) || 0;
  const saveRoll = 1 + Math.floor(Math.random() * 20) + dexMod;
  if (z.type === 'fire') {
    if (saveRoll < 12) {
      const dmg = 1 + Math.floor(Math.random() * 4);
      u.hp = Math.max(0, u.hp - dmg);
      if (u.isHero && hero) hero.hp = u.hp;
      else if (u.allyRef) u.allyRef.hp = u.hp;
      addExpLog('sys', '🔥 ' + u.name + ' обжигается в горящей земле (спас Лов ' + saveRoll + ' < 12): -' + dmg + ' HP!');
    } else {
      addExpLog('sys', '🔥 ' + u.name + ' уклоняется от языков пламени на земле (спас Лов ' + saveRoll + ' >= 12).');
    }
  } else if (z.type === 'ice') {
    if (saveRoll < 12) {
      u.prone = 1;
      addExpLog('sys', '❄️ ' + u.name + ' поскальзывается на льду и падает с ног (спас Лов ' + saveRoll + ' < 12)!');
    } else {
      addExpLog('sys', '❄️ ' + u.name + ' удерживает равновесие на льду (спас Лов ' + saveRoll + ' >= 12).');
    }
  }
}
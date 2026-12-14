const CONTACTS = { email: 'lipuhine@gmail.com', vk: 'https://vk.ru/club243776117' };

const GUILD_RANKS = [
  { name: 'Фарфор', minRep: 0 },
  { name: 'Обсидиан', minRep: 30 },
  { name: 'Сталь', minRep: 75 },
  { name: 'Сапфир', minRep: 140 },
  { name: 'Изумруд', minRep: 220 },
  { name: 'Рубин', minRep: 320 },
  { name: 'Бронза', minRep: 450 },
  { name: 'Серебро', minRep: 600 },
  { name: 'Золото', minRep: 800 },
  { name: 'Платина', minRep: 1000 }
];

const RACES = [
  { id: 'Человек', icon: '🧑', desc: '+1 Восприятие, +5 з. Быстрее качает навыки.', hpMod: 0, goldMod: 5, darkVision: false, statsMod: { Восприятие: 1 },
    trait: { text: 'Адаптивность (Человек): +15% опыта навыков от практики', type: 'buff' } },
  { id: 'Высший Эльф', icon: '🧝', desc: '+2 Ловкость, +1 Восприятие, -1 Выносл. Видит в сумерках.', hpMod: -2, goldMod: 0, darkVision: true, statsMod: { Ловкость: 2, Восприятие: 1, Выносливость: -1 },
    trait: { text: 'Острый взор Эльфа: штраф темноты -1 вместо -3, +1 к лукам', type: 'buff' } },
  { id: 'Дварф', icon: '🧔', desc: '+2 Выносливость, +1 Сила, -1 Ловкость. Ночное зрение.', hpMod: 3, goldMod: 0, darkVision: true, statsMod: { Выносливость: 2, Сила: 1, Ловкость: -1 },
    trait: { text: 'Подземное чутьё Дварфа: видит в темноте без факела, +2 против ядов', type: 'buff' } },
  { id: 'Ящеролюд', icon: '🦎', desc: '+2 Сила, +1 Выносливость, -1 Интеллект. Чешуя (+1 КД).', hpMod: 2, goldMod: 0, darkVision: false, acMod: 1, statsMod: { Сила: 2, Выносливость: 1, Интеллект: -1 },
    trait: { text: 'Чешуя и когти Ящеролюда: +1 к КД, нет штрафа в воде и болотах', type: 'buff' } },
  { id: 'Рея', icon: '👣', desc: '+2 Ловкость, +1 Восприятие, -1 Сила. Скрытность и уворот.', hpMod: -2, goldMod: 2, darkVision: false, statsMod: { Ловкость: 2, Восприятие: 1, Сила: -1 },
    trait: { text: 'Ловкость Реи: +2 к скрытности, нет штрафа за низкий потолок пещер', type: 'buff' } }
];

const CLASSES = [
  {
    id: 'warrior', name: 'Воин', icon: '🛡️', hpBonus: 4, startGold: 12,
    startSlots: 0, hasSchools: true,
    desc: 'Мастер оружия и тактики. Выберите 1 из 4 воинских школ и 3 из 5 приёмов. Сосуд магии закрыт (0 ячеек) — можно развить у Учителя.',
    startEquip: {
      mainHand: { name: 'Длинный меч 1к8 (1к10)', slot: 'mainHand', dice: 8, twoHandDice: 10, wpnType: 'oneHand', cost: 15 },
      chest: { name: 'Кольчужная рубаха (КД 13 + Лов макс.2)', slot: 'chest', baseAc: 13, maxDex: 2, cost: 16 },
      offHand: { name: 'Деревянный щит (+2 КД)', slot: 'offHand', shieldAc: 2, cost: 8 }
    },
    startBag: [{ name: 'Зелье лечения (+6 HP)', type: 'potion', count: 1, cost: 6 }]
  },
  {
    id: 'scout', name: 'Разведчик', icon: '🏹', hpBonus: 2, startGold: 14,
    startSlots: 0, hasSchools: false,
    desc: 'Мастер лука, кинжалов, скрытности и ловушек. Выберите 3 из 5 навыков следопыта. Сосуд магии закрыт (0 ячеек).',
    startEquip: {
      mainHand: { name: 'Охотничий лук (1к8)', slot: 'mainHand', dice: 8, range: 5, wpnType: 'bow', cost: 12 },
      chest: { name: 'Кожаная куртка (КД 11 + Лов)', slot: 'chest', baseAc: 11, maxDex: null, cost: 8 }
    },
    startBag: [
      { name: 'Короткий кинжал (1к6)', slot: 'mainHand', dice: 6, wpnType: 'oneHand', cost: 6 },
      { name: 'Бинты (2 шт.)', type: 'bandage', count: 2, cost: 3 },
      { name: 'Охотничий капкан (1 шт.)', type: 'trap', count: 1, cost: 3 }
    ],
    poolSkills: [
      { id: 'aim_shot', name: 'Меткий выстрел', desc: 'Выстрел из лука (дист. 5, 1к8 + Лов), игнорирующий укрытия.', range: 5, dice: 8, stat: 'Ловкость', ignoreCover: true, cdMax: 2 },
      { id: 'backstab', name: 'Удар в спину из тени', desc: 'Удар клинком с преимуществом (+1к6 урона, если цель рядом с союзником).', range: 1, dice: 6, bonusDice: 6, stat: 'Ловкость', cdMax: 2 },
      { id: 'set_trap', name: 'Постановка капкана', desc: 'Устанавливает охотничий капкан на соседний гекс без расхода предметов.', range: 1, isTrapSkill: true, cdMax: 3 },
      { id: 'smoke_veil', name: 'Дымовая завеса', desc: 'Создаёт облако дыма на 2 раунда вокруг отряда (укрытие от стрелков).', range: 3, isSmokeSkill: true, cdMax: 3 },
      { id: 'scout_sense', name: 'Чутьё следопыта (Пассивка)', desc: 'Пассивно: +2 к Восприятию и Скрытности, увеличенный обзор на карте мира.', isPassive: true, passiveId: 'scout_sense' }
    ]
  },
  {
    id: 'mage', name: 'Маг', icon: '🔮', hpBonus: 0, startGold: 15,
    startSlots: 2, hasSchools: true,
    desc: 'Повелитель тайных сил. На старте 2 ячейки магии 1-го уровня в день (расширяются у Учителя). Выберите школу и 3 из 5 заклинаний.',
    startEquip: {
      mainHand: { name: 'Дубовый посох (1к6)', slot: 'mainHand', dice: 6, range: 4, wpnType: 'staff', cost: 8 },
      chest: { name: 'Мантия ученика (КД 11 + Лов)', slot: 'chest', baseAc: 11, maxDex: null, cost: 6 }
    },
    startBag: [
      { name: 'Зелье лечения (+6 HP)', type: 'potion', count: 1, cost: 6 },
      { name: 'Дымовая шашка (3 клетки)', type: 'smoke', count: 1, cost: 5 }
    ]
  },
  {
    id: 'artisan', name: 'Ремесленник', icon: '🛠️', hpBonus: 2, startGold: 20,
    startSlots: 0, hasSchools: false,
    desc: 'Полевой инженер, алхимик и мастер кузни. Выберите 3 из 5 тактических приёмов. Сосуд магии закрыт (0 ячеек).',
    startEquip: {
      mainHand: { name: 'Короткий топор (1к6)', slot: 'mainHand', dice: 6, wpnType: 'oneHand', cost: 8 },
      chest: { name: 'Кожаная куртка (КД 11 + Лов)', slot: 'chest', baseAc: 11, maxDex: null, cost: 8 }
    },
    startBag: [
      { name: 'Склянка с жиром', type: 'grease', count: 1, cost: 4 },
      { name: 'Бинты (2 шт.)', type: 'bandage', count: 2, cost: 3 },
      { name: 'Факел (2 шт.)', type: 'torch', count: 2, cost: 2 }
    ],
    poolSkills: [
      { id: 'flash_bomb', name: 'Ослепляющая вспышка', desc: 'Ослепляет врага на дист. 3 гекса (помеха на атаки на 2 раунда).', range: 3, blind: 2, cdMax: 2 },
      { id: 'alch_bomb', name: 'Алхимическая бомба', desc: 'Бросок зажигательной склянки (дист. 3, 1к6 урона + поджог цели).', range: 3, dice: 6, burn: 2, stat: 'Интеллект', cdMax: 3 },
      { id: 'field_repair', name: 'Полевая закалка брони', desc: 'Укрепляет доспехи союзника вблизи: +2 КД на 2 раунда.', range: 1, acBuff: 2, cdMax: 3 },
      { id: 'field_medic', name: 'Полевой лекарь', desc: 'Перевязывает союзника вплотную на 1к6 + Инт HP и снимает кровотечение.', range: 1, healDice: 6, stat: 'Интеллект', cdMax: 2 },
      { id: 'master_crafter', name: 'Секрет мастера (Пассивка)', desc: 'Пассивно: скидка 20% в кузне и +2 HP к эффективности всех зелий и бинтов.', isPassive: true, passiveId: 'master_crafter' }
    ]
  }
];
const CLASS_SCHOOLS = {
  warrior: [
    {
      id: 'tank', name: '🛡️ Школа Танка (Бастион)',
      desc: 'Несокрушимый щит отряда: удержание строя, защита союзников и поглощение физического урона.',
      skills: [
        { id: 'shield_bash', name: 'Удар щитом', desc: 'Бьёт щитом (1к4 + Сила) и сбивает врага с ног при провале спасброска Силы.', range: 1, dice: 4, knockDown: true, stat: 'Сила', cdMax: 2 },
        { id: 'iron_wall', name: 'Глухая стена', desc: 'Даёт +2 КД до следующего хода и прикрывает соседних союзников.', range: 0, acBuff: 2, cdMax: 3 },
        { id: 'taunt', name: 'Провокация', desc: 'Заставляет врага в радиусе 2 гексов атаковать только Воина.', range: 2, taunt: 1, cdMax: 2 },
        { id: 'intercept', name: 'Перехват удара (Пассивка)', desc: 'Пассивно: снижает урон по союзнику в соседнем гексе на 2 HP раз за раунд.', isPassive: true, passiveId: 'intercept' },
        { id: 'iron_skin', name: 'Железная кожа (Пассивка)', desc: 'Пассивно: любая физическая атака по Воину автоматически блокирует 1к6 урона.', isPassive: true, passiveId: 'iron_skin' }
      ]
    },
    {
      id: 'fighter', name: '⚔️ Школа Бойца (Мастер клинка)',
      desc: 'Мастер фехтования и универсального хвата (1к8 / 1к10), серии ударов и контратаки.',
      skills: [
        { id: 'cleave', name: 'Рассекающий выпад', desc: 'Удар по цели (1к8 + Сила) и задевает соседнего врага на 3 HP.', range: 1, dice: 8, cleaveDmg: 3, stat: 'Сила', cdMax: 2 },
        { id: 'parry_stance', name: 'Стойка парирования', desc: '+2 КД до следующего хода; промах врага вблизи вызывает ответный удар.', range: 0, acBuff: 2, counter: true, cdMax: 2 },
        { id: 'pierce_thrust', name: 'Точный укол в брешь', desc: 'Атака с преимуществом (2d20), игнорирующая бонус щита врага.', range: 1, dice: 8, adv: true, ignoreShield: true, stat: 'Сила', cdMax: 3 },
        { id: 'second_wind', name: 'Второе дыхание', desc: 'Восстанавливает себе 1к6 + Выносливость HP прямо в бою.', range: 0, healDice: 6, stat: 'Выносливость', cdMax: 4 },
        { id: 'steel_whirl', name: 'Вихрь стали', desc: 'Круговой удар (1к6 + Сила) по всем врагам в соседних гексах.', range: 1, dice: 6, aoeSelf: true, stat: 'Сила', cdMax: 3 }
      ]
    },
    {
      id: 'skirmisher', name: '🗡️ Школа Разведчика-застрельщика',
      desc: 'Подвижный боец авангарда: владеет коротким луком и кинжалами, бьёт из флангов.',
      skills: [
        { id: 'vanguard_dash', name: 'Рывок авангарда', desc: 'Даёт +2 ОД и уклонение от провоцированных атак в этом ходу.', range: 0, apBuff: 2, cdMax: 3 },
        { id: 'flank_strike', name: 'Удар в слабую точку', desc: '+1к6 дополнительного урона, если враг рядом с союзником или сбит с ног.', range: 1, dice: 6, bonusDice: 6, stat: 'Ловкость', cdMax: 2 },
        { id: 'leg_sweep', name: 'Подсечка', desc: 'Удар с шансом сбить врага с ног (спасбросок Ловкости).', range: 1, dice: 4, knockDown: true, stat: 'Ловкость', cdMax: 2 },
        { id: 'bow_shot', name: 'Выстрел из лука', desc: 'Быстрый выстрел из лука (дист. 5 гексов, 1к8 + Ловкость).', range: 5, dice: 8, stat: 'Ловкость', cdMax: 1 },
        { id: 'evade_step', name: 'Уклонение из тени', desc: 'Враги атакуют Воина с помехой до начала его следующего хода.', range: 0, dodgeBuff: 1, cdMax: 3 }
      ]
    },
    {
      id: 'crusher', name: '🪓 Школа Сокрушителя',
      desc: 'Мастер двуручных мечей и секир (2к6 / 1к12): сокрушает броню и оглушает врагов.',
      skills: [
        { id: 'heavy_smash', name: 'Сокрушительный размах', desc: 'Тяжёлый удар двумя руками (+3 к урону), пробивающий блок.', range: 1, dice: 10, flatBonus: 3, stat: 'Сила', cdMax: 2 },
        { id: 'pommel_stun', name: 'Оглушающий удар обухом', desc: 'Наносит 1к6 + Сила и лишает врага 1 ОД в его следующий ход.', range: 1, dice: 6, stunAp: 1, stat: 'Сила', cdMax: 3 },
        { id: 'war_cry', name: 'Боевой клич', desc: 'Враги в радиусе 2 гексов проходят спасбросок Мудрости или бьют с помехой.', range: 2, fearAoe: true, cdMax: 3 },


{ id: 'bloodlust', name: 'Жажда битвы (Пассивка)', desc: 'Пассивно: при убийстве врага в ближнем бою Воин получает +1 ОД (раз за ход).', isPassive: true, passiveId: 'bloodlust' },
        { id: 'armor_rend', name: 'Раскол брони', desc: 'Снижает КД цели на 2 до конца боя (1к6 + Сила).', range: 1, dice: 6, rendAc: 2, stat: 'Сила', cdMax: 3 }
      ]
    }
  ],
  mage: [
    {
      id: 'elemental', name: '🔥 Элементальная магия',
      desc: 'Стихии огня, льда, молний и ветра. Тратит 1 ячейку магии за заклинание.',
      skills: [
        { id: 'fireball', name: 'Огненный шар', desc: '1 ячейка • Дист. 4: 1к8 + Инт по цели + 1к4 по соседям (спасбросок Ловкости), земля горит 2 хода.', range: 4, dice: 8, aoeDice: 4, aoeSave: 'Ловкость', elem: 'fire', burn: 2, slotCost: 1, stat: 'Интеллект' },
        { id: 'ice_lance', name: 'Ледяное копьё', desc: '1 ячейка • Дист. 4: 1к8 + Инт по цели + 1к4 по соседям (спасбросок Ловкости), земля замерзает на 3 хода.', range: 4, dice: 8, aoeDice: 4, aoeSave: 'Ловкость', elem: 'ice', freeze: 3, slotCost: 1, stat: 'Интеллект' },
        { id: 'lightning_bolt', name: 'Разряд молнии', desc: '1 ячейка • Дист. 4: 1к10 + Инт (преимущество по целям в металле или воде).', range: 4, dice: 10, elem: 'lightning', slotCost: 1, stat: 'Интеллект' },
        { id: 'mage_shield', name: 'Магический щит', desc: '1 ячейка • Окружает Мага силовым барьером (+3 КД до следующего хода).', range: 0, acBuff: 3, slotCost: 1 },
        { id: 'wind_gust', name: 'Поток ветра', desc: '1 ячейка • Отталкивает всех врагов вокруг Мага на 2 гекса (спасбросок Силы) и наносит 1к4 урона.', range: 1, dice: 4, pushDist: 2, aoeSelf: true, elem: 'wind', slotCost: 1, stat: 'Интеллект' }
      ]
    },
    {
      id: 'dark', name: '🌑 Чёрная магия',
      desc: 'Тёмные проклятия, вытягивание жизни и ужас бездны. Тратит 1 ячейку магии за заклинание.',
      skills: [
        { id: 'life_drain', name: 'Похищение жизни', desc: '1 ячейка • Дист. 3: 1к8 + Инт урона, восстанавливает Магу половину нанесённого урона.', range: 3, dice: 8, drain: true, slotCost: 1, stat: 'Интеллект' },
        { id: 'curse_weakness', name: 'Проклятие слабости', desc: '1 ячейка • Дист. 4: цель бьёт с помехой и получает +2 к входящему урону на 2 раунда.', range: 4, curse: 2, slotCost: 1 },
        { id: 'abyss_fear', name: 'Ужас бездны', desc: '1 ячейка • Дист. 3: спасбросок Мудрости или враг в панике пропускает атаку.', range: 3, fearTarget: true, slotCost: 1 },
        { id: 'bone_armor', name: 'Костяной панцирь', desc: '1 ячейка • +2 КД и возврат 2 HP врагу при атаке в ближнем бою.', range: 0, acBuff: 2, thorns: 2, slotCost: 1 },
        { id: 'dark_bolt', name: 'Тёмная стрела', desc: '1 ячейка • Дист. 5: 1к10 + Инт тёмной энергией, блокирует лечение цели на 2 раунда.', range: 5, dice: 10, antiHeal: 2, slotCost: 1, stat: 'Интеллект' }
      ]
    }
  ]
};
const PASSIVE_SKILLS_DB = [
  { id: 'oneHand', name: 'Владение одноручным клинком', desc: '+1 к попаданию (каждые 2 ур.) при атаке мечом/молотом' },
  { id: 'twoHand', name: 'Владение двуручным оружием', desc: '+1 к урону (каждые 2 ур.) тяжёлым оружием' },
  { id: 'polearm', name: 'Владение древковым оружием', desc: 'Удар на упреждение по напрыгивающему врагу' },
  { id: 'bow', name: 'Стрельба из лука и арбалета', desc: 'Снижает штраф стрельбы по укрытым целям' },
  { id: 'shield', name: 'Владение щитом', desc: '+1 КД при обороне (Ур. 2+) и ударе щитом' },
  { id: 'parry', name: 'Парирование', desc: 'Шанс контратаки при промахе врага в ближнем бою' },
  { id: 'dodge', name: 'Уклонение', desc: '+1 КД в лёгкой броне (Ур. 2+) и при увороте от наскока' },
  { id: 'packTactics', name: 'Тактика стаи / Фланговый бой', desc: '+1 к атаке и урону, если рядом с врагом союзник' },
  { id: 'athletics', name: 'Атлетика и равновесие', desc: 'Бонус против сбивания с ног и утаскивания' },
  { id: 'fortitude', name: 'Твёрдость духа (Стойкость)', desc: 'Сопротивление кровотечению, переломам и заразе' },
  { id: 'scouting', name: 'Следопытство и разведка', desc: 'Шире обзор на карте и точнее осмотр следов' },
  { id: 'nightVision', name: 'Ночное зрение / Бой во тьме', desc: 'Уменьшает штраф сражения в темноте без факела' },
  { id: 'stealth', name: 'Скрытность и засада', desc: 'Снижает шанс внезапной засады в пути' },
  { id: 'firstAid', name: 'Первая помощь', desc: '+1 HP к эффективности бинтов за уровень' },
  { id: 'herbalism', name: 'Травничество и алхимия', desc: 'Поиск целебных трав при осмотре местности' },
  { id: 'skinning', name: 'Свежевание и трофеи', desc: 'Выше шанс добычи редких шкур и клыков' },
  { id: 'smithing', name: 'Кузнечное дело и кожевня', desc: 'Скидка и скорость заказов в Городской кузне' }
];

const MONSTERS_DB = [
  { id: 'marauder', name: 'Мародёр', sprite: 'marauder', icon: '🗡️', rank: 0, hp: 14, ac: 12, pb: 2, strMod: 2, dexMod: 1, conMod: 1, dice: 6, range: 1, isHumanoid: true, biomes: ['road', 'forest'], loot: { name: 'Вещмешок мародёра', cost: 6, type: 'material' } },
  { id: 'marauder_archer', name: 'Мародёр-лучник', sprite: 'marauder_archer', icon: '🏹', rank: 0, hp: 11, ac: 14, pb: 2, strMod: 0, dexMod: 3, conMod: 1, dice: 6, range: 4, isHumanoid: true, biomes: ['road', 'forest'], loot: { name: 'Вещмешок мародёра', cost: 6, type: 'material' } },
  { id: 'marauder_mage', name: 'Мародёр-маг', sprite: 'marauder_mage', icon: '🔮', rank: 1, hp: 12, ac: 11, pb: 2, strMod: 0, dexMod: 1, intMod: 3, conMod: 1, dice: 8, range: 3, isHumanoid: true, biomes: ['road', 'ruins'], loot: { name: 'Кристалл маны', cost: 9, type: 'material' } },
  { id: 'goblin_scout', name: 'Гоблин', sprite: 'goblin', icon: '🗡️', rank: 0, hp: 8, ac: 13, pb: 2, strMod: 0, dexMod: 2, conMod: 0, dice: 4, range: 1, isGoblin: true, isHumanoid: true, biomes: ['cave', 'forest', 'ruins'], loot: { name: 'Гоблинский ушной трофей', cost: 2, type: 'material' } },
  { id: 'goblin_archer', name: 'Гоблин-лучник', sprite: 'goblin_archer', icon: '🏹', rank: 0, hp: 8, ac: 13, pb: 2, strMod: 0, dexMod: 2, conMod: 0, dice: 6, range: 4, isGoblin: true, isHumanoid: true, biomes: ['cave', 'forest', 'ruins'], loot: { name: 'Отравленные наконечники', cost: 3, type: 'material' } },
  { id: 'goblin_warrior', name: 'Гоблин-воин', sprite: 'goblin_warrior', icon: '🛡️', rank: 0, hp: 13, ac: 15, pb: 2, strMod: 2, dexMod: 2, conMod: 1, dice: 6, range: 1, isGoblin: true, isHumanoid: true, hasShield: true, biomes: ['cave', 'forest', 'road'], loot: { name: 'Гоблинский ушной трофей', cost: 2, type: 'material' } },
  { id: 'goblin_shaman', name: 'Гоблин-шаман', sprite: 'goblin_shaman', icon: '🔮', rank: 1, hp: 11, ac: 12, pb: 2, strMod: -1, dexMod: 2, intMod: 3, conMod: 0, dice: 4, range: 3, isGoblin: true, isHumanoid: true, auraBlood: true, biomes: ['cave', 'ruins', 'swamp'], loot: { name: 'Посох-тотем гоблинов', cost: 8, type: 'material' } },
  { id: 'hobgoblin', name: 'Хобгоблин', sprite: 'hobgoblin', icon: '🪓', rank: 1, hp: 24, ac: 15, pb: 2, strMod: 3, dexMod: 1, conMod: 2, dice: 8, range: 1, isGoblin: true, isHumanoid: true, hasRustyFriend: true, auraCommander: true, biomes: ['cave', 'ruins', 'mountain'], loot: { name: 'Клык хобгоблина', cost: 6, type: 'material' } },
  { id: 'dire_wolf', name: 'Пограничный волк', sprite: 'wolf', icon: '🐺', rank: 0, hp: 11, ac: 13, pb: 2, strMod: 2, dexMod: 2, conMod: 1, dice: 4, diceCount: 2, range: 1, isWolf: true, biomes: ['forest', 'road'], loot: { name: 'Волчья шкура', cost: 4, type: 'material' } },
  { id: 'alpha_wolf', name: 'Матёрый вожак', sprite: 'wolf_alpha', icon: '🐺', rank: 1, hp: 26, ac: 14, pb: 2, strMod: 3, dexMod: 2, conMod: 2, dice: 6, diceCount: 2, range: 1, isWolf: true, isAlpha: true, biomes: ['lair_wolf'], loot: { name: 'Шкура Матёрого вожака', cost: 10, type: 'material' } },
  { id: 'troll', name: 'Болотный тролль', sprite: 'troll', icon: '👹', rank: 2, hp: 34, ac: 15, pb: 2, strMod: 4, dexMod: 1, conMod: 5, dice: 8, range: 1, trait: 'regen', biomes: ['mountain', 'cave', 'swamp'], loot: { name: 'Кровь и шкура тролля', cost: 16, type: 'material' } },
  { id: 'ghoul', name: 'Топкий утопленник', sprite: 'ghoul', icon: '🧟', rank: 1, hp: 13, ac: 12, pb: 2, strMod: 2, dexMod: 2, conMod: 1, dice: 4, diceCount: 2, range: 1, isUndead: true, biomes: ['ruins', 'flooded', 'swamp'], loot: { name: 'Коготь упыря', cost: 5, type: 'material' } },
  { id: 'skeleton', name: 'Скелет-воин', sprite: 'skeleton', icon: '💀', rank: 0, hp: 14, ac: 13, pb: 2, strMod: 2, dexMod: 2, conMod: 2, dice: 6, range: 1, isUndead: true, biomes: ['ruins', 'flooded', 'mountain'], loot: { name: 'Древний костяной амулет', cost: 4, type: 'material' } },
  { id: 'bear', name: 'Лесной медведь', sprite: 'bear', icon: '🐻', rank: 1, hp: 34, ac: 11, pb: 2, strMod: 4, dexMod: 0, conMod: 3, dice: 6, diceCount: 2, range: 1, heavyBlow: true, biomes: ['forest', 'mountain'], loot: { name: 'Медвежья шкура', cost: 10, type: 'material' } },
  { id: 'spider', name: 'Гигантский паук', sprite: 'spider', icon: '🕷️', rank: 1, hp: 26, ac: 14, pb: 2, strMod: 2, dexMod: 3, conMod: 1, dice: 8, range: 1, biomes: ['forest', 'cave'], loot: { name: 'Паучья железа', cost: 8, type: 'material' } },
  { id: 'alligator', name: 'Болотный аллигатор', sprite: 'alligator', icon: '🐊', rank: 1, hp: 19, ac: 12, pb: 2, strMod: 2, dexMod: 0, conMod: 1, dice: 10, range: 1, isGator: true, biomes: ['swamp', 'flooded'], loot: { name: 'Толстая шкура аллигатора', cost: 12, type: 'material' } },
  { id: 'animated_armor', name: 'Живой доспех', sprite: 'animated_armor', icon: '🛡️', rank: 2, hp: 24, ac: 18, pb: 2, strMod: 2, dexMod: 0, conMod: 1, dice: 6, diceCount: 2, range: 1, isConstruct: true, magicRegen: true, biomes: ['ruins', 'mountain'], loot: { name: 'Пластины закалённой стали', cost: 14, type: 'material' } },
  { id: 'giant_rat', name: 'Гигантская крыса', sprite: 'giant_rat', icon: '🐀', rank: 0, hp: 7, ac: 12, pb: 2, strMod: -2, dexMod: 2, conMod: 0, dice: 4, range: 1, biomes: ['cave', 'flooded', 'ruins'], loot: { name: 'Крысиный хвост', cost: 1, type: 'material' } },
  { id: 'giant_bat', name: 'Гигантская летучая мышь', sprite: 'giant_bat', icon: '🦇', rank: 0, hp: 22, ac: 13, pb: 2, strMod: 2, dexMod: 3, conMod: 0, dice: 6, range: 1, biomes: ['cave', 'mountain', 'forest'], loot: { name: 'Крыло нетопыря', cost: 3, type: 'material' } },
  { id: 'cultist', name: 'Культист Тьмы', sprite: 'cultist', icon: '🕯️', rank: 1, hp: 16, ac: 12, pb: 2, strMod: 0, dexMod: 1, wisMod: 2, conMod: 1, dice: 4, range: 1, isHumanoid: true, selfDestructHp: 3, biomes: ['ruins', 'mountain'], loot: { name: 'Медальон Тёмного Культа', cost: 8, type: 'material' } },
  { id: 'orc', name: 'Орк', sprite: 'orc', icon: '🪓', rank: 1, hp: 15, ac: 13, pb: 2, strMod: 3, dexMod: 1, conMod: 3, dice: 12, range: 1, isHumanoid: true, aggressiveRush: true, biomes: ['road', 'forest', 'mountain'], loot: { name: 'Орочьи клыки', cost: 5, type: 'material' } },
  { id: 'necromancer', name: 'Некромант', sprite: 'necromancer', icon: '💀', rank: 2, hp: 22, ac: 12, pb: 2, strMod: 0, dexMod: 2, intMod: 4, conMod: 1, dice: 6, diceCount: 2, range: 3, isHumanoid: true, canRaiseDead: true, biomes: ['ruins', 'swamp'], loot: { name: 'Череп с рунами', cost: 15, type: 'material' } },
  { id: 'giant_leech', name: 'Гигантская пиявка', sprite: 'giant_leech', icon: '🪱', rank: 0, hp: 14, ac: 11, pb: 2, strMod: 2, dexMod: 1, conMod: 2, dice: 6, range: 1, isLeech: true, biomes: ['swamp', 'flooded'], loot: { name: 'Железа пиявки', cost: 4, type: 'material' } },
  { id: 'owlbear', name: 'Совомед', sprite: 'owlbear', icon: '🦉', rank: 2, hp: 42, ac: 13, pb: 2, strMod: 5, dexMod: 1, conMod: 3, dice: 8, diceCount: 2, range: 1, heavyBlow: true, biomes: ['forest', 'mountain'], loot: { name: 'Шкура и перья Совомеда', cost: 18, type: 'material' } },
  { id: 'cultist_fanatic', name: 'Культист-фанатик', sprite: 'cultist_fanatic', icon: '🔥', rank: 2, hp: 24, ac: 13, pb: 2, strMod: 1, dexMod: 2, wisMod: 2, conMod: 1, dice: 6, range: 1, isHumanoid: true, selfDestructHp: 4, biomes: ['ruins', 'mountain'], loot: { name: 'Печать Верховного Культа', cost: 14, type: 'material' } }
];
const CRAFT_RECIPES = [
  { id: 'wolf_cloak', name: 'Плащ из волчьей шкуры', needMat: 'Волчья шкура', needCount: 2, goldCost: 4, days: 1, unlocks: 'alpha_mantle',
    result: { name: 'Волчий плащ следопыта', slot: 'cloak', coldResist: true, stealthBonus: 1, desc: 'Защищает от ночного холода и даёт +1 к скрытности.' } },
  { id: 'wolf_pants', name: 'Походные штаны из волчьей шкуры', needMat: 'Волчья шкура', needCount: 2, goldCost: 4, days: 1,
    result: { name: 'Штаны из волчьей шкуры', slot: 'pants', coldResist: true, stealthBonus: 1, desc: 'Тёплые и бесшумные штаны (+1 к скрытности).' } },
  { id: 'alpha_mantle', name: 'Накидка Матёрого вожака', needMat: 'Шкура Матёрого вожака', needCount: 1, goldCost: 7, days: 2, hiddenByDefault: true,
    result: { name: 'Накидка Альфы', slot: 'cloak', packLeader: true, desc: 'Внушает страх обычным волкам (атакуют с помехой).' } },
  { id: 'fang_blade', name: 'Клыкастый тесак (1к8)', needMat: 'Клык хобгоблина', needCount: 1, goldCost: 5, days: 1,
    result: { name: 'Клыкастый тесак (1к8)', slot: 'mainHand', dice: 8, sharp: 1, wpnType: 'oneHand' } },
  { id: 'fang_necklace', name: 'Ожерелье из клыков зверя', needMat: 'Волчий клык', needCount: 2, goldCost: 5, days: 1,
    result: { name: 'Ожерелье из клыков зверя', slot: 'necklace', hitBonus: 1, desc: 'Охотничий талисман: +1 к броскам атаки.' } },
  { id: 'gator_armor', name: 'Панцирь аллигатора (КД 14 + Лов макс.2)', needMat: 'Толстая шкура аллигатора', needCount: 1, goldCost: 8, days: 2,
    result: { name: 'Панцирь аллигатора (КД 14 + Лов макс.2)', slot: 'chest', baseAc: 14, maxDex: 2 } },
  { id: 'gator_belt', name: 'Пояс из кожи аллигатора', needMat: 'Толстая шкура аллигатора', needCount: 1, goldCost: 6, days: 1,
    result: { name: 'Пояс из кожи аллигатора', slot: 'belt', healBonus: 2, desc: 'Укреплённый пояс с подсумками: +2 HP при лечении зельями и бинтами.' } },
  { id: 'gator_ring', name: 'Кольцо из зуба аллигатора', needMat: 'Зубы аллигатора', needCount: 2, goldCost: 6, days: 1,
    result: { name: 'Кольцо из зуба аллигатора', slot: 'ring', strSaveBonus: 1, desc: 'Даёт +1 к спасброскам Силы и сопротивлению захвату.' } },
  { id: 'bear_armor', name: 'Медвежья броня пустошей (КД 14 + Лов макс.2)', needMat: 'Медвежья шкура', needCount: 1, goldCost: 8, days: 2,
    result: { name: 'Медвежья броня пустошей (КД 14 + Лов макс.2)', slot: 'chest', baseAc: 14, maxDex: 2 } },
  { id: 'bear_gloves', name: 'Медвежьи рукавицы пустошей', needMat: 'Медвежьи когти', needCount: 2, goldCost: 7, days: 1,
    result: { name: 'Медвежьи рукавицы пустошей', slot: 'gloves', bonusDmg: 1, desc: 'Тяжёлые когтистые рукавицы: +1 к урону оружием.' } },
  { id: 'chitin_shield', name: 'Хитиновый башенный щит (+2 КД)', needMat: 'Паучья железа', needCount: 1, goldCost: 8, days: 2,
    result: { name: 'Хитиновый башенный щит (+2 КД)', slot: 'offHand', shieldAc: 2 } },
  { id: 'web_strap', name: 'Перевязь из прочной паутины', needMat: 'Прочная паутина', needCount: 2, goldCost: 5, days: 1,
    result: { name: 'Перевязь из прочной паутины', slot: 'strap', hitBonus: 1, desc: 'Лёгкая и прочная перевязь: +1 к броскам атаки.' } },
  { id: 'rat_boots', name: 'Крысиные сапоги тихого шага', needMat: 'Крысиный хвост', needCount: 3, goldCost: 3, days: 1,
    result: { name: 'Крысиные сапоги тихого шага', slot: 'boots', stealthBonus: 1, desc: 'Мягкая подошва заглушает шаги (+1 к скрытности).' } },
  { id: 'goblin_dagger', name: 'Гоблинский зазубренный кинжал (1к6)', needMat: 'Гоблинский ушной трофей', needCount: 2, goldCost: 4, days: 1,
    result: { name: 'Гоблинский зазубренный кинжал (1к6)', slot: 'mainHand', dice: 6, wpnType: 'oneHand' } },
  { id: 'poison_quiver', name: 'Перевязь охотника на тварей', needMat: 'Отравленные наконечники', needCount: 2, goldCost: 5, days: 1,
    result: { name: 'Перевязь охотника на тварей', slot: 'strap', bonusDmg: 1, desc: 'Удобная плечевая перевязь: +1 к урону оружием.' } },
  { id: 'bone_charm', name: 'Костяное ожерелье древних', needMat:


'Древний костяной амулет', needCount: 2, goldCost: 6, days: 1,
    result: { name: 'Костяное ожерелье древних', slot: 'necklace', necroticResist: true, desc: 'Оберегает владельца от страха и некротической магии.' } },
  { id: 'ghoul_claws', name: 'Перчатки с когтями упыря', needMat: 'Коготь упыря', needCount: 2, goldCost: 7, days: 2,
    result: { name: 'Перчатки с когтями упыря', slot: 'gloves', bonusDmg: 1, desc: 'Усиливают хватку в ближнем бою (+1 к урону).' } },
  { id: 'rune_ring', name: 'Рунический перстень стража', needMat: 'Осколок рунного ядра', needCount: 1, goldCost: 12, days: 2,
    result: { name: 'Рунический перстень стража', slot: 'ring', magicResist: true, desc: 'Древняя руна даёт +1 к спасброскам против магии и ловушек.' } },
  { id: 'totem_staff', name: 'Обережный посох тотема (1к8)', needMat: 'Посох-тотем гоблинов', needCount: 1, goldCost: 8, days: 2,
    result: { name: 'Обережный посох тотема (1к8)', slot: 'mainHand', dice: 8, range: 3, wpnType: 'staff' } },
  { id: 'troll_plate', name: 'Троллий панцирь (КД 16, тяж.)', needMat: 'Кровь и шкура тролля', needCount: 1, goldCost: 14, days: 3,
    result: { name: 'Троллий панцирь (КД 16, тяж.)', slot: 'chest', baseAc: 16, maxDex: 0 } },
  { id: 'rune_plate', name: 'Рунный нагрудник стража (КД 17, тяж.)', needMat: 'Пластины закалённой стали', needCount: 2, goldCost: 16, days: 3,
    result: { name: 'Рунный нагрудник стража (КД 17, тяж.)', slot: 'chest', baseAc: 17, maxDex: 0 } }
];
const MERC_NAMES = {
  'Воин': ['Борис', 'Гаррик', 'Рогнар', 'Торн'],
  'Следопыт': ['Кира', 'Финн', 'Лира', 'Вен'],
  'Маг': ['Алдар', 'Элена', 'Мира', 'Сорин'],
  'Ремесленник': ['Томас', 'Марта', 'Бром', 'Грета']
};
const SHOP_ITEMS = [
  { name: 'Дорожный паёк (2 шт.)', type: 'food', val: 45, count: 2, cost: 3, desc: 'Сухари и вяленое мясо. Утоляет голод в походе.' },
  { name: 'Бурдюк с водой (2 шт.)', type: 'water', val: 55, count: 2, cost: 2, desc: 'Чистая вода. Спасает от жажды в диких землях.' },
  { name: 'Зелье лечения (+6 HP)', type: 'potion', cost: 6, count: 1 },
  { name: 'Большой эликсир жизни (+10 HP)', type: 'potion', cost: 12, count: 1 },
  { name: 'Святая вода', type: 'holy_water', cost: 8, count: 1, desc: 'Освящённая вода Храма. Снимает злую ауру с проклятого оружия и жжёт нежить.' },
  { name: 'Бинты (2 шт.)', type: 'bandage', cost: 3, count: 2 },
  { name: 'Факел (2 шт.)', type: 'torch', cost: 2, count: 2 },
  { name: 'Дымовая шашка (3 клетки)', type: 'smoke', cost: 5, count: 1 },
  { name: 'Склянка с жиром', type: 'grease', cost: 4, count: 1 },
  { name: 'Вонючая бомба', type: 'stink', cost: 5, count: 1 },
  { name: 'Охотничий капкан (2 шт.)', type: 'trap', cost: 5, count: 2 },
  { name: 'Повязка разведчика', slot: 'head', stealthBonus: 1, cost: 8, desc: 'Теперь ваши волосы не лезут в лицо. Даёт +1 к скрытности.' },
  { name: 'Железный шлем стража', slot: 'head', setId: 'guard_set', socialBonus: 1, cost: 14, desc: 'Часть сета «Броня стражи». +1 к общению со стражей.' },
  { name: 'Укреплённые сапоги стража', slot: 'boots', setId: 'guard_set', cost: 9, desc: 'Часть сета «Броня стражи». Надёжная опора в строю.' },
  { name: 'Кольчуга стражи (КД 16, тяж.)', slot: 'chest', baseAc: 16, maxDex: 0, setId: 'guard_set', socialBonus: 1, cost: 24, desc: 'Часть сета «Броня стражи». +1 к общению в городе. Полный сет: Аура стража — гоблины и волки атакуют с помехой.' },
  { name: 'Укреплённый щит (+2 КД)', slot: 'offHand', shieldAc: 2, cost: 12 },
  { name: 'Кольчужная рубаха (КД 13 + Лов макс.2)', slot: 'chest', baseAc: 13, maxDex: 2, cost: 16 },
  { name: 'Штаны следопыта', slot: 'pants', stealthBonus: 1, cost: 7, desc: 'Прочные походные штаны из мягкой кожи (+1 к скрытности).' },
  { name: 'Кожаные перчатки лучника', slot: 'gloves', hitBonus: 1, cost: 9, desc: 'Твёрдый хват рукояти и тетивы (+1 к броскам атаки).' },
  { name: 'Наручи фехтовальщика', slot: 'gloves', bonusDmg: 1, cost: 13, desc: 'Укреплённые кожаные наручи (+1 к урону оружием).' },
  { name: 'Широкий пояс наёмника', slot: 'belt', healBonus: 1, cost: 8, desc: 'Пояс с подсумками для зелий (+1 HP к лечению бинтами и зельями).' },
  { name: 'Плечевой ремень-перевязь', slot: 'strap', bonusDmg: 1, cost: 10, desc: 'Удобная перевязь для ножен и быстрой смены хвата (+1 к урону).' },
  { name: 'Дорожный плащ путника', slot: 'cloak', coldResist: true, cost: 7, desc: 'Защищает от дождя и холодного ветра в пути.' },
  { name: 'Ожерелье путника с ладанкой', slot: 'necklace', poisonResist: true, cost: 12, desc: 'Травяной оберег: снижает риск заражения и отравления.' },
  { name: 'Медный перстень стойкости', slot: 'ring', poisonResist: true, cost: 11, desc: 'Даёт +1 к спасброскам Выносливости против ядов и болезней.' },
  { name: 'Серебряное кольцо ясности', slot: 'ring', perceptionBonus: 1, cost: 14, desc: 'Обостряет чувства (+1 к проверкам Восприятия в пути и руинах).' },
  { name: 'Короткий меч (1к6)', slot: 'mainHand', dice: 6, sharp: 0, wpnType: 'oneHand', cost: 10, desc: 'Лёгкий одноручный клинок (держится только в одной руке).' },
  { name: 'Длинный меч 1к8 (1к10)', slot: 'mainHand', dice: 8, twoHandDice: 10, sharp: 0, wpnType: 'oneHand', cost: 15, desc: 'Универсальный клинок: 1к8 одной рукой (со щитом) или 1к10 двумя руками.' },
  { name: 'Боевой топор пограничника 1к8 (1к10)', slot: 'mainHand', dice: 8, twoHandDice: 10, sharp: 0, wpnType: 'oneHand', cost: 14, desc: 'Универсальный топор: 1к8 одной рукой или 1к10 двумя руками.' },
  { name: 'Длинный тисовый лук (1к8)', slot: 'mainHand', dice: 8, sharp: 0, range: 5, wpnType: 'bow', cost: 14 },
  { name: 'Рунический посох ученика (1к8)', slot: 'mainHand', dice: 8, sharp: 0, range: 4, wpnType: 'staff', cost: 15 },
  { name: 'Свиток: Огненный шар', type: 'scroll', skillId: 'fireball', cost: 16, desc: 'Заклинание Элементальной магии. Можно изучить навсегда (если открыт Сосуд магии).' },
  { name: 'Свиток: Ледяное копьё', type: 'scroll', skillId: 'ice_lance', cost: 16, desc: 'Заклинание Элементальной магии. Замораживает землю на 3 хода.' },
  { name: 'Свиток: Разряд молнии', type: 'scroll', skillId: 'lightning_bolt', cost: 15, desc: 'Заклинание Элементальной магии (1к10 + Инт).' },
  { name: 'Свиток: Похищение жизни', type: 'scroll', skillId: 'life_drain', cost: 18, desc: 'Заклинание Чёрной магии: урон 1к8 + Инт и лечение на половину урона.' }
];
const MAP_NODES = [
  { id: 'argus', name: 'Пограничный город (Южный)', x: 71, y: 76, biome: 'city', dist: 0, minRank: 0, desc: 'Гильдия «Щит Аргуса», таверна Гаррета, кузница и Храм Матери-Земли.' },
  { id: 'tract', name: 'Старый тракт', x: 64, y: 65, biome: 'road', dist: 1, minRank: 0, desc: 'Пыльная дорога у брода. Встречаются стаи пограничных волков.' },
  { id: 'forest', name: 'Ферма и Тёмный бор', x: 58, y: 55, biome: 'forest', dist: 1, minRank: 0, desc: 'Пастбища на опушке леса. Ночью сюда выходят волки и гоблины.' },
  { id: 'goblin_cave', name: 'Гоблинская нора', x: 53, y: 63, biome: 'cave', dist: 2, minRank: 0, desc: 'Узкие низкие тоннели в скалах.' },
  { id: 'water_ruins', name: 'Затопленные руины у реки', x: 79, y: 60, biome: 'flooded', dist: 2, minRank: 0, desc: 'Сырые катакомбы по пояс в воде.' },
  { id: 'swamp', name: 'Болото Ящеролюдов', x: 83, y: 31, biome: 'swamp', dist: 3, minRank: 1, desc: 'Ядовитые топи на востоке.' },
  { id: 'dwarf_mines', name: 'Шахты Дварфов', x: 51, y: 20, biome: 'mountain', dist: 3, minRank: 1, desc: 'Глубокие горные штольни.' }
];
const QUESTIONS = [
  { q: '1. Вы заметили дым на тракте и крики о помощи, но у вас мало припасов. Ваши действия?', a: [
    { t: 'Брошусь на выручку — людей нельзя бросать', trait: 'Самоотверженность', type: 'buff', desc: '+1 к проверкам защиты союзников' },
    { t: 'Сначала разведаю из укрытия, кто напал', trait: 'Осторожность', type: 'buff', desc: '+1 к Восприятию в засадах' },
    { t: 'Оценю, заплатят ли за спасение', trait: 'Расчётливость', type: 'buff', desc: '+10% к наградам за контракты' }
  ]},
  { q: '2. В таверне пьяный наёмник толкает вас плечом и требует извинений.', a: [
    { t: 'Схвачу за грудки и поставлю на место', trait: 'Вспыльчивость', type: 'debuff', desc: '-1 к скрытности в напряжённых сценах' },
    { t: 'Улыбнусь и уступлю дорогу — драка не оплачена', trait: 'Хладнокровие', type: 'buff', desc: '+1 к Воле против страха и провокаций' },
    { t: 'Незаметно подрежу ремень его кошеля', trait: 'Ловкие пальцы', type: 'buff', desc: '+1 к Ловкости при взломе и краже' }
  ]},
  { q: '3. Как вы относитесь к магии и древним запретным реликвиям?', a: [
    { t: 'Это инструмент: важно лишь, в чьих он руках', trait: 'Прагматизм', type: 'buff', desc: '+1 к Интеллекту при изучении артефактов' },
    { t: 'Держусь подальше — за всё платят кровью', trait: 'Суеверность', type: 'debuff', desc: '-1 против магических проклятий' },
    { t: 'Изучу даже ценой риска для себя', trait: 'Одержимость тайнами', type: 'buff', desc: '+1 к тайным знаниям, но риск проклятий' }
  ]},
  { q: '4. В пещере кончается масло в лампе, а впереди развилка.', a: [
    { t: 'Пойду на ощупь по стене, экономя свет для боя', trait: 'Выдержка', type: 'buff', desc: '+1 к Выносливости в долгих переходах' },
    { t: 'Зажгу факел сразу — лучше видеть врага', trait: 'Прямолинейность', type: 'debuff', desc: 'Враги раньше замечают вас в темноте' },
    { t: 'Прислушаюсь к сквозняку и запахам', trait: 'Чуткий слух', type: 'buff', desc: '+1 к Восприятию в подземельях' }
  ]},
  { q: '5. Наниматель занижает плату, ссылаясь на пустую казну.', a: [
    { t: 'Выторгую трофеи и припасы вместо золота', trait: 'Деловая хватка', type: 'buff', desc: 'Скидка 10% в лавке Гильдии' },
    { t: 'Соглашусь ради репутации в «Щите Аргуса»', trait: 'Честолюбие', type: 'buff', desc: 'Быстрее растёт доверие Гильдии' },
    { t: 'Запомню обиду и возьму своё позже', trait: 'Злопамятность', type: 'debuff', desc: 'Сложнее договариваться с властями' }
  ]},
  { q: '6. В бою враг ранен и просит пощады.', a: [
    { t: 'Свяжу и допрошу о засадах впереди', trait: 'Холодный расчёт', type: 'buff', desc: '+1 к допросам и тактике' },
    { t: 'Добью без колебаний — раненый ударит в спину', trait: 'Безжалостность', type: 'buff', desc: '+1 к урону по раненым врагам' },
    { t: 'Отпущу, забрав оружие', trait: 'Милосердие', type: 'debuff', desc: 'Враги могут предупредить своих' }
  ]},
  { q: '7. Что для вас важнее в снаряжении?', a: [
    { t: 'Надёжная броня, пусть и тяжёлая', trait: 'Основательность', type: 'buff', desc: '+1 к максимальному HP' },
    { t: 'Острый клинок и лёгкий шаг', trait: 'Стремительность', type: 'buff', desc: '+1 к инициативе и уклонению' },
    { t: 'Запас зелий, бинтов и ловушек', trait: 'Предусмотрительность', type: 'buff', desc: '+1 к эффективности перевязки' }
  ]},
  { q: '8. Вы нашли в склепе запечатанную урну с прахом и золотым кольцом.', a: [
    { t: 'Не трону — мёртвых лучше не будить', trait: 'Почтение', type: 'buff', desc: 'Благосклонность служителей Храма' },
    { t: 'Заберу кольцо — мёртвым золото ни к чему', trait: 'Алчность', type: 'debuff', desc: 'Риск навлечь проклятие склепа' },
    { t: 'Осмотрю руны на урне перед решением', trait: 'Внимательность', type: 'buff', desc: '+1 к поиску ловушек' }
  ]},
  { q: '9. Как вы ведёте себя в отряде?', a: [
    { t: 'Беру командование на себя', trait: 'Лидерство', type: 'buff', desc: '+1 к координации в бою' },
    { t: 'Держусь в тени и прикрываю фланги', trait: 'Одиночка', type: 'buff', desc: '+1 к скрытности' },
    { t: 'Слежу за ранеными и тылом', trait: 'Опора отряда', type: 'buff', desc: '+1 к проверкам первой помощи' }
  ]},
  { q: '10. Ночью у костра слышен волчий вой совсем рядом.', a: [
    { t: 'Подброшу веток и встану на стражу', trait: 'Бдительность', type: 'buff', desc: 'Сложнее застать врасплох ночью' },
    { t: 'Потушу костёр и спрячусь в темноте', trait: 'Скрытность', type: 'buff', desc: '+1 к маскировке на природе' },
    { t: 'Лягу спать, положив меч под руку', trait: 'Фатализм', type: 'debuff', desc: '-1 к реакции при ночной атаке' }
  ]},
  { q: '11. Стражник у ворот требует пошлину сверх закона.', a: [
    { t: 'Пригрожу жалобой командиру гарнизона', trait: 'Твёрдость', type: 'buff', desc: '+1 к запугиванию' },
    { t: 'Суну пару медяков, чтобы не терять время', trait: 'Гибкость', type: 'buff', desc: '+1 к подкупу и переговорам' },
    { t: 'Пройду через тайный пролом в стене', trait: 'Изворотливость', type: 'buff', desc: '+1 к акробатике и лазанию' }
  ]},
  { q: '12. Ваше главное слабое место в бою?', a: [
    { t: 'Иногда слишком увлекаюсь атакой', trait: 'Азарт боя', type: 'debuff', desc: '-1 к защите после промаха' },
    { t: 'Долго выжидаю идеальный момент', trait: 'Медлительность', type: 'debuff', desc: '-1 к первому броску в бою' },
    { t: 'Тяжело переношу яды и удушье', trait: 'Чувствительность', type: 'debuff', desc: '-1 против газов и споров' }
  ]},
  { q: '13. Зачем вы пришли в город Аргус?', a: [
    { t: 'Заработать имя и подняться до ранга Платины', trait: 'Амбициозность', type: 'buff', desc: '+1 к боевому духу против боссов' },
    { t: 'Накопить золото на собственное дело', trait: 'Бережливость', type: 'buff', desc: '+5 стартового золота' },
    { t: 'Искупить старую вину', trait: 'Стойкость духа', type: 'buff', desc: '+1 к спасброскам воли' }
  ]},
  { q: '14. Перед вами запертая обитая железом дверь в логове.', a: [
    { t: 'Выбью плечом или молотом', trait: 'Напор', type: 'buff', desc: '+1 к Силе при выбивании дверей' },
    { t: 'Попробую вскрыть отмычкой или ножом', trait: 'Терпение', type: 'buff', desc: '+1 к вскрытию замков' },
    { t: 'Поищу обходной лаз под потолком', trait: 'Смекалка', type: 'buff', desc: '+1 к поиску тайников' }
  ]},
  { q: '15. Какой девиз ближе всего вашему герою?', a: [
    { t: '«Щит держит удар, меч ставит точку»', trait: 'Закалённый', type: 'buff', desc: '+1 к стойкости в ближнем бою' },
    { t: '«Выживает не сильный, а хитрый»', trait: 'Тактик', type: 'buff', desc: '+1 к использованию окружения' },
    { t: '«Тьма боится тех, кто смотрит в неё прямо»', trait: 'Несгибаемый', type: 'buff', desc: '+1 против страха и тьмы' }
  ]}
];
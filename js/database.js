const CONTACTS = { email: 'argus.rpg.dev@gmail.com', vk: 'https://vk.com' };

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
  { id: 'Воин', icon: '🛡️', schoolTitle: '3. Школа клинка', desc: 'Тяжёлый боец. Высокое HP и броня.', hp: 16, stats: { Сила: 3, Ловкость: 1, Выносливость: 3, Интеллект: 0, Восприятие: 1 }, items: [
    { name: 'Железный меч', slot: 'mainHand', dice: 8, dmg: 3, sharp: 0, wpnType: 'oneHand' },
    { name: 'Деревянный щит', slot: 'offHand', shieldAc: 2 },
    { name: 'Проклёпанный кожаный доспех', slot: 'chest', baseAc: 12, maxDex: null },
    { name: 'Бинты (2 шт.)', type: 'bandage', count: 2 },
    { name: 'Факел (2 шт.)', type: 'torch', count: 2 }
  ]},
  { id: 'Следопыт', icon: '🏹', schoolTitle: '3. Путь охоты', desc: 'Лучник и разведчик. Ловкость и засады.', hp: 13, stats: { Сила: 1, Ловкость: 3, Выносливость: 1, Интеллект: 1, Восприятие: 3 }, items: [
    { name: 'Охотничий лук', slot: 'mainHand', dice: 6, dmg: 3, sharp: 0, range: 4, wpnType: 'bow' },
    { name: 'Кожаный доспех', slot: 'chest', baseAc: 11, maxDex: null },
    { name: 'Охотничий капкан', type: 'trap', count: 1 },
    { name: 'Бинты (2 шт.)', type: 'bandage', count: 2 },
    { name: 'Факел (2 шт.)', type: 'torch', count: 2 }
  ]},
  { id: 'Маг', icon: '🔮', schoolTitle: '3. Школа магии (1-й круг)', desc: 'Стихийные чары. Нет магии лечения на старте!', hp: 11, stats: { Сила: 0, Ловкость: 1, Выносливость: 1, Интеллект: 4, Восприятие: 2 }, items: [
    { name: 'Посох искр', slot: 'mainHand', dice: 6, dmg: 3, sharp: 0, range: 3, wpnType: 'staff' },
    { name: 'Мантия ученика', slot: 'chest', baseAc: 10, maxDex: null },
    { name: 'Зелье лечения (+6 HP)', type: 'potion', count: 1 },
    { name: 'Факел (2 шт.)', type: 'torch', count: 2 }
  ]},
  { id: 'Ремесленник', icon: '⚒️', schoolTitle: '3. Ремесленная ветвь', desc: 'Мастер ловушек, свежевания и бомб.', hp: 14, stats: { Сила: 2, Ловкость: 2, Выносливость: 2, Интеллект: 2, Восприятие: 1 }, items: [
    { name: 'Тяжёлый молот', slot: 'mainHand', dice: 8, dmg: 3, sharp: 0, wpnType: 'oneHand' },
    { name: 'Стёганый доспех мастера', slot: 'chest', baseAc: 11, maxDex: null },
    { name: 'Дымовая шашка', type: 'smoke', count: 1 },
    { name: 'Бинты (2 шт.)', type: 'bandage', count: 2 },
    { name: 'Факел (2 шт.)', type: 'torch', count: 2 }
  ]}
];
const SCHOOLS = {
  'Воин': [
    { id: 'Железная Стена', desc: 'Щит, строй и защита отряда.', skills: [
      { name: 'Удар щитом', cd: 2, range: 1, dmg: 3, desc: 'Оглушает и отталкивает врага' },
      { name: 'Глухая стена', cd: 3, range: 0, dmg: 0, desc: '+3 КД отряду на 1 раунд' },
      { name: 'Провокация', cd: 2, range: 2, dmg: 0, desc: 'Вынуждает врагов бить по Воину' }
    ]},
    { id: 'Алый Вихрь', desc: 'Тяжёлый клинок и сокрушающие удары.', skills: [
      { name: 'Сокрушающий удар', cd: 2, range: 1, dmg: 6, desc: 'Мощный удар (-2 КД цели на раунд)' },
      { name: 'Круговой выпад', cd: 3, range: 1, dmg: 4, desc: 'Задевает врагов вокруг' },
      { name: 'Кровавый натиск', cd: 2, range: 1, dmg: 7, desc: 'Мощный удар с риском для защиты' }
    ]},
    { id: 'Теневой Выпад', desc: 'Дуэлянт, парирование и подсечки.', skills: [
      { name: 'Укол в сочленение', cd: 2, range: 1, dmg: 5, desc: 'Точный удар в уязвимое место' },
      { name: 'Рипост', cd: 2, range: 1, dmg: 4, desc: 'Контратака в ближнем бою' },
      { name: 'Подсечка', cd: 2, range: 1, dmg: 3, desc: 'Сбивает врага с ног' }
    ]},
    { id: 'Волчья Схватка', desc: 'Тактик-командир и добивание раненых.', skills: [
      { name: 'Командный рывок', cd: 3, range: 2, dmg: 0, desc: 'Даёт союзнику +1 ОД' },
      { name: 'Добивающий удар', cd: 2, range: 1, dmg: 6, desc: 'Усиленный урон по раненым врагам' },
      { name: 'Боевой клич', cd: 3, range: 3, dmg: 0, desc: 'Снимает страх и пугает мелких тварей' }
    ]}
  ],
  'Следопыт': [
    { id: 'Меткий Стрелок', desc: 'Дальний бой и контроль дистанции.', skills: [
      { name: 'Калечащий выстрел', cd: 2, range: 4, dmg: 4, desc: 'Стрела в ногу: замедляет врага' },
      { name: 'Выстрел в уязвимость', cd: 3, range: 4, dmg: 7, desc: 'Прицельный выстрел с высокой точностью' },
      { name: 'Двойной залп', cd: 3, range: 4, dmg: 5, desc: 'Две стрелы подряд' }
    ]},
    { id: 'Ловчий', desc: 'Капканы, сети и дымовые завесы.', skills: [
      { name: 'Установка капкана', cd: 2, range: 1, dmg: 4, desc: 'Ставит капкан под ноги врагу' },
      { name: 'Дымовая завеса', cd: 3, range: 2, dmg: 0, desc: 'Скрывает отряд от вражеских стрелков' },
      { name: 'Подсекающая сеть', cd: 3, range: 3, dmg: 2, desc: 'Опутывает врага на 1 раунд' }
    ]},
    { id: 'Лесной Призрак', desc: 'Скрытность и бой в темноте.', skills: [
      { name: 'Удар из тени', cd: 2, range: 1, dmg: 6, desc: 'Удар из тени без штрафа темноты' },
      { name: 'Ослепляющий бросок', cd: 2, range: 2, dmg: 2, desc: 'Зола в глаза: срывает замах врага' },
      { name: 'Уход в тень', cd: 3, range: 0, dmg: 0, desc: 'Скрывает Следопыта от врагов' }
    ]},
    { id: 'Зверобой', desc: 'Яды, травы и знание повадок монстров.', skills: [
      { name: 'Отравленное лезвие', cd: 2, range: 1, dmg: 5, desc: 'Отравляет цель на 2 раунда' },
      { name: 'Знание повадок', cd: 3, range: 0, dmg: 0, desc: '+1 к точности отряда против тварей' },
      { name: 'Полевой отвар', cd: 3, range: 1, dmg: 0, heal: 3, desc: 'Лечит союзнику +3 HP и снимает яд' }
    ]}
  ],
  'Маг': [
    { id: 'Огонь', desc: '1-й круг: пламя, свет и вспышки.', skills: [
      { name: 'Огненная стрела', cd: 2, range: 4, dmg: 5, desc: 'Поджигает врага и троллей' },
      { name: 'Свет', cd: 3, range: 0, dmg: 0, desc: 'Парящий огонёк (не гаснет от ветра)' },
      { name: 'Вспышка', cd: 2, range: 3, dmg: 2, desc: 'Ослепляет врагов вблизи' }
    ]},
    { id: 'Вода и Лёд', desc: '1-й круг: ливни и обледенение.', skills: [
      { name: 'Дождь', cd: 3, range: 4, dmg: 1, desc: 'Тушит огонь, делает врагов мокрыми' },
      { name: 'Ледяной луч', cd: 2, range: 3, dmg: 4, desc: 'Замедляет или морозит цель' },
      { name: 'Доспех льда', cd: 3, range: 1, dmg: 0, desc: '+2 КД союзнику на 2 раунда' }
    ]},
    { id: 'Земля', desc: '1-й круг: трясина, камни и ягоды.', skills: [
      { name: 'Грязь', cd: 2, range: 3, dmg: 1, desc: 'Трясина: снижает скорость и уворот' },
      { name: 'Каменный снаряд', cd: 2, range: 3, dmg: 5, desc: 'Пробивает щиты и сбивает стойку' },
      { name: 'Волшебные ягоды', cd: 3, range: 0, dmg: 0, heal: 3, desc: 'Восстанавливает +3 HP в бою' }
    ]},
    { id: 'Воздух', desc: '1-й круг: ветер, левитация и толчки.', skills: [
      { name: 'Поток ветра', cd: 2, range: 3, dmg: 2, desc: 'Сдувает дым, газы и стрелы' },
      { name: 'Парение', cd: 3, range: 0, dmg: 0, desc: 'Позволяет игнорировать грязь и ловушки' },
      { name: 'Толчок', cd: 2, range: 2, dmg: 3, desc: 'Отбрасывает врага на 2 клетки' }
    ]}
  ],
  'Ремесленник': [
    { id: 'Оружейник и Бронник', desc: 'Правка стали и укрепление щитов.', skills: [
      { name: 'Экспресс-заточка', cd: 3, range: 1, dmg: 0, desc: '+1 урон оружию союзника' },
      { name: 'Укрепление щита', cd: 3, range: 1, dmg: 0, desc: '+2 КД союзнику на бой' },
      { name: 'Удар в заклёпки', cd: 2, range: 1, dmg: 4, desc: 'Ломает щит и снижает КД врага' }
    ]},
    { id: 'Алхимик', desc: 'Кислота, дымовые склянки и эликсиры.', skills: [
      { name: 'Кислотная склянка', cd: 3, range: 3, dmg: 5, desc: 'Разъедает защиту и жжёт троллей' },
      { name: 'Дымовая бомба', cd: 3, range: 2, dmg: 0, desc: 'Дымовая завеса (3 клетки)' },
      { name: 'Бодрящий эликсир', cd: 3, range: 1, dmg: 0, heal: 4, desc: 'Снимает оглушение и лечит +4 HP' }
    ]},
    { id: 'Механик', desc: 'Боевые капканы и растяжки.', skills: [
      { name: 'Боевой капкан', cd: 2, range: 1, dmg: 4, desc: 'Ставит капкан на пути врага' },
      { name: 'Сигнальная растяжка', cd: 3, range: 0, dmg: 0, desc: 'Защищает тыл от засады' },
      { name: 'Разрядка ловушек', cd: 2, range: 2, dmg: 4, desc: 'Обрушивает камни на врага' }
    ]},
    { id: 'Подрывник', desc: 'Горючее масло и направленные заряды.', skills: [


{ name: 'Масляная бутыль', cd: 2, range: 3, dmg: 3, desc: 'Разливает жир (вспыхивает от огня)' },
      { name: 'Шумовая петарда', cd: 3, range: 3, dmg: 2, desc: 'Оглушает гоблинов, волков и крыс' },
      { name: 'Направленный заряд', cd: 3, range: 2, dmg: 6, desc: 'Пробивает щиты и укрытия' }
    ]}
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
  { id: 'alpha_mantle', name: 'Накидка Матёрого вожака', needMat: 'Шкура Матёрого вожака', needCount: 1, goldCost: 7, days: 2, hiddenByDefault: true,
    result: { name: 'Накидка Альфы', slot: 'cloak', packLeader: true, desc: 'Внушает страх обычным волкам (атакуют с помехой).' } },
  { id: 'fang_blade', name: 'Клыкастый тесак (1к8)', needMat: 'Клык хобгоблина', needCount: 1, goldCost: 5, days: 1,
    result: { name: 'Клыкастый тесак (1к8)', slot: 'mainHand', dice: 8, sharp: 1, wpnType: 'oneHand' } },
  { id: 'gator_armor', name: 'Панцирь аллигатора (КД 14 + Лов макс.2)', needMat: 'Толстая шкура аллигатора', needCount: 1, goldCost: 8, days: 2,
    result: { name: 'Панцирь аллигатора (КД 14 + Лов макс.2)', slot: 'chest', baseAc: 14, maxDex: 2 } },
  { id: 'bear_armor', name: 'Медвежья броня пустошей (КД 14 + Лов макс.2)', needMat: 'Медвежья шкура', needCount: 1, goldCost: 8, days: 2,
    result: { name: 'Медвежья броня пустошей (КД 14 + Лов макс.2)', slot: 'chest', baseAc: 14, maxDex: 2 } },
  { id: 'chitin_shield', name: 'Хитиновый башенный щит (+2 КД)', needMat: 'Паучья железа', needCount: 1, goldCost: 8, days: 2,
    result: { name: 'Хитиновый башенный щит (+2 КД)', slot: 'offHand', shieldAc: 2 } },
  { id: 'rat_boots', name: 'Крысиные сапоги тихого шага', needMat: 'Крысиный хвост', needCount: 3, goldCost: 3, days: 1,
    result: { name: 'Крысиные сапоги тихого шага', slot: 'boots', stealthBonus: 1, desc: 'Мягкая подошва заглушает шаги (+1 к скрытности).' } },
  { id: 'goblin_dagger', name: 'Гоблинский зазубренный кинжал (1к6)', needMat: 'Гоблинский ушной трофей', needCount: 2, goldCost: 4, days: 1,
    result: { name: 'Гоблинский зазубренный кинжал (1к6)', slot: 'mainHand', dice: 6, wpnType: 'oneHand' } },
  { id: 'poison_quiver', name: 'Перевязь охотника на тварей', needMat: 'Отравленные наконечники', needCount: 2, goldCost: 5, days: 1,
    result: { name: 'Перевязь охотника на тварей', slot: 'strap', bonusDmg: 1, desc: 'Удобная плечевая перевязь: +1 к урону оружием.' } },
  { id: 'bone_charm', name: 'Костяное ожерелье древних', needMat: 'Древний костяной амулет', needCount: 2, goldCost: 6, days: 1,
    result: { name: 'Костяное ожерелье древних', slot: 'necklace', necroticResist: true, desc: 'Оберегает владельца от страха и некротической магии.' } },
  { id: 'ghoul_claws', name: 'Перчатки с когтями упыря', needMat: 'Коготь упыря', needCount: 2, goldCost: 7, days: 2,
    result: { name: 'Перчатки с когтями упыря', slot: 'gloves', bonusDmg: 1, desc: 'Усиливают хватку в ближнем бою (+1 к урону).' } },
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
  { name: 'Широкий пояс наёмника', slot: 'belt', carryBonus: 1, cost: 8, desc: 'Пояс с подсумками для зелий и снаряжения.' },
  { name: 'Плечевой ремень-перевязь', slot: 'strap', desc: 'Удобная перевязь для ножен и переброски оружия.' },
  { name: 'Дорожный плащ путника', slot: 'cloak', coldResist: true, cost: 7, desc: 'Защищает от дождя и холодного ветра в пути.' },
  { name: 'Медный перстень стойкости', slot: 'ring', poisonResist: true, cost: 11, desc: 'Даёт +1 к спасброскам Выносливости против ядов и болезней.' },
  { name: 'Короткий меч (1к6)', slot: 'mainHand', dice: 6, sharp: 0, wpnType: 'oneHand', cost: 10, desc: 'Лёгкий одноручный клинок (держится только в одной руке).' },
  { name: 'Длинный меч 1к8 (1к10)', slot: 'mainHand', dice: 8, twoHandDice: 10, sharp: 0, wpnType: 'oneHand', cost: 15, desc: 'Универсальный клинок: 1к8 одной рукой (со щитом) или 1к10 двумя руками.' },
  { name: 'Боевой топор пограничника 1к8 (1к10)', slot: 'mainHand', dice: 8, twoHandDice: 10, sharp: 0, wpnType: 'oneHand', cost: 14, desc: 'Универсальный топор: 1к8 одной рукой или 1к10 двумя руками.' },
  { name: 'Длинный тисовый лук (1к8)', slot: 'mainHand', dice: 8, sharp: 0, range: 5, wpnType: 'bow', cost: 14 },
  { name: 'Рунический посох ученика (1к8)', slot: 'mainHand', dice: 8, sharp: 0, range: 4, wpnType: 'staff', cost: 15 }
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
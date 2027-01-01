// 肌群圖：正面與背面的人體，標出主要和次要練到的肌群。
// 每塊只畫右半邊（x ≥ 50），左半邊用鏡射；畫布是 100 × 210，x = 50 是身體中線。

/** 肌群名稱；順序也是文字說明在組數相同時的順序 */
export const REGIONS = {
  chest: '胸', lats: '背闊肌', mid: '中背', quads: '股四頭', glutes: '臀', hams: '腿後側',
  front: '前三角', side: '中三角', rear: '後三角', triceps: '三頭', biceps: '二頭', forearm: '前臂',
  traps: '斜方肌', lower: '下背', abs: '腹肌', obliques: '腹斜肌', calves: '小腿'
};

// ---------- 動作練到哪些肌群 ----------
// 動作庫的「次要」欄位，胸、背寫的是協同肌群，腿和手臂寫的是真正主練的部位，所以依部位判斷哪些算主要。
const WORDS = [
  [/前三角/, 'front'], [/中三角|側三角/, 'side'], [/後三角/, 'rear'], [/三角肌/, 'front'], [/三頭/, 'triceps'], [/二頭/, 'biceps'], [/肱橈|前臂/, 'forearm'],
  [/背闊/, 'lats'], [/下背/, 'lower'], [/中背|上背|背/, 'mid'], [/斜方/, 'traps'], [/股四頭|大腿/, 'quads'], [/腿後/, 'hams'], [/臀/, 'glutes'], [/小腿/, 'calves'],
  [/腹斜|側腹/, 'obliques'], [/腹|核心/, 'abs'], [/胸/, 'chest'], [/肩/, 'front']
];
const PART = { // [這個部位自己的肌群, 沒寫細項時的預設]
  胸: [['chest'], ['chest']], 背: [['lats', 'mid', 'lower', 'traps'], ['lats', 'mid']], 肩: [['front', 'side', 'rear'], ['front']],
  腿: [['quads', 'hams', 'glutes', 'calves'], ['quads']], 手臂: [['biceps', 'triceps', 'forearm'], ['biceps']], 核心: [['abs', 'obliques'], ['abs']]
};
// 光看欄位會判斷錯的動作
const MAIN_FIX = { deadlift: ['lower'], upright_row: ['side'] };

/** 回傳 { main: [...], sub: [...] }；e 是動作庫或自訂動作 */
export function musclesOf(e) {
  const [own, base] = PART[e.part] || PART.核心;
  const named = [...new Set((e.secondary || '').split(/[・、,，/\s]+/).map((w) => WORDS.find(([re]) => re.test(w))?.[1]).filter(Boolean))];
  let main = named.filter((k) => own.includes(k));
  if (e.part === '腿' || e.part === '手臂') main = main.slice(0, 1); // 第一個是主練，後面是順便練到
  if (e.part === '背' && main.includes('mid')) main = ['mid', 'lats']; // 划船也練背闊肌
  if (!main.length) main = e.part === '手臂' && e.name.includes('三頭') ? ['triceps'] : base;
  main = MAIN_FIX[e.key] || main;
  return { main, sub: named.filter((k) => !main.includes(k)) };
}

/** 一份菜單的肌群，list 是 [動作, 組數]，依組數排序。
 *  直接練到的組數達到最多那塊的一半算主要；其餘直接練到或協同出力的算次要。 */
export function menuMuscles(list) {
  const direct = {}, all = {};
  for (const [e, sets] of list) {
    const m = musclesOf(e);
    for (const k of m.main) direct[k] = (direct[k] || 0) + sets;
    for (const k of [...m.main, ...m.sub]) all[k] = (all[k] || 0) + sets;
  }
  const half = Math.max(...Object.values(direct)) / 2;
  const order = Object.keys(REGIONS);
  const sorted = (o) => Object.keys(o).sort((a, b) => o[b] - o[a] || order.indexOf(a) - order.indexOf(b));
  const main = sorted(direct).filter((k) => direct[k] >= half);
  return { main, sub: sorted(all).filter((k) => !main.includes(k)) };
}

// ---------- 圖形 ----------
const BODY = 'M49.6 20H54.6L55 26C55 31 58 33 63 34.5C70 35.5 75 39 76.5 46C77.5 53 78.5 59 79.5 65C82 73 84.5 82 86.5 92C88 96 89.5 100 89 105C88 109.5 84.5 109 83.5 104.5C82.5 101 81.5 97 80.8 94C78 85 74.5 77 72.3 69C71 63 70 59 69 55C68.5 63 66.5 72 66 80C65.5 86 67.5 92 69 98C71 108 70.5 122 68 134C66.5 141 66.8 146 67.6 152C68.6 163 66.5 175 63.8 187L63.3 194C66 198 68 201 66 203.5H56.5C55.5 199 56.3 196 56.3 190C55.3 178 54 168 54.3 157C54.8 149 53.8 142 53 134C52 124 51 114 50.5 107H49.6Z';
const FOREARM = 'M74.3 72.5C76.5 74 78.6 73.2 80 71C82.3 78 84.3 85 85.4 91.8L81.6 93.2C79 86 76.2 79.5 74.3 72.5Z';
const FRONT = {
  chest: 'M50.8 41.5C55 39.3 60.5 39 64.3 41.3C67.3 44 68 49.5 66 53.5C62 58.3 55 58.5 50.8 55.5Z',
  front: 'M64.3 36.3C68.5 36.4 71.3 38.8 72 43C72.3 47.5 71.2 51.5 69 54.5C69 48.5 68 42.5 63 39.2C62.8 38 63.2 36.8 64.3 36.3Z',
  side: 'M72 38.6C75 41.3 76 46 76.8 52.5C75.6 55.6 72.6 56.3 70.6 54.6C73 50 73.8 44 72 38.6Z',
  biceps: 'M70.6 57C73 58.3 76 57.6 77.4 55.8C78.4 61 79 65 79 69C77.3 71.8 75 71.5 73.6 69C72 65 71.1 61 70.6 57Z',
  forearm: FOREARM,
  abs: 'M50.8 58.8C54 60.3 57.5 60.6 60.3 59.8C61 70 60.6 81 58.6 91C56.5 97.5 53.5 101.5 50.8 104Z',
  obliques: 'M61.8 59.2C64.2 58 66.3 56.5 67.4 54.8C67 63 64.8 72 64.5 80C64.3 86 65.3 90 66.6 94.5C64 95.2 61.8 96.2 60 97C62 85 62.6 72 61.8 59.2Z',
  quads: 'M52.6 108.5C56.5 104.5 62.5 100 67.6 98.8C69.6 110 68.9 123 66.4 134.5C63.8 139.3 58.3 139.3 56 136C54 128 52.4 118 52.6 108.5Z',
  calves: 'M64.8 146C67 155 66.2 168 63.6 180C62 171 62.6 156 64.8 146Z'
};
const BACK = {
  traps: 'M50.6 27H54.2C55.2 31.5 59 34.6 64.6 36.2C59.8 39.8 55.8 46.5 53.4 57L50.6 62Z',
  rear: 'M66.4 36.4C71.3 36.6 75 39.8 76 45.5C76.5 49 76.8 52 76.9 54.6C73.3 55 69.8 53.6 67.8 50.6C68 46 67.6 41 66.4 36.4Z',
  mid: 'M54.6 56.5C56.8 47.8 60.2 41.6 64.6 38.6C66.2 43.5 66.7 48.5 66.4 53C61.6 54 57 57.6 52.8 63.4C53.6 61.4 54.1 59 54.6 56.5Z',
  lats: 'M67.8 54.6C67.6 64 65.4 73 64.7 81.5C59.6 81.4 55 76.6 51.6 67.6C56 60.5 61.2 55.8 67.8 54.6Z',
  lower: 'M50.6 69.5C54 77.8 58.6 82.8 64.5 83.4C64.5 87.3 65.3 90.6 66.4 93.6C60.6 92.4 55.2 93.4 50.6 96.6Z',
  triceps: 'M70.2 55.6C72.6 57 75.4 57.2 77.5 56.4C78.5 61 79 65.4 79 69.4C77 71.4 75 71 73.5 68.8C71.8 64.5 70.8 60 70.2 55.6Z',
  forearm: FOREARM,
  glutes: 'M50.8 98.6C55 95.2 61.8 94.4 67 96C69.6 101 70.4 107 69.4 111.6C64.4 116.2 56 116 50.8 110.8Z',
  hams: 'M52.8 115C57.6 118.6 64.2 118.3 69.2 114.6C69 124 67.6 132.4 65.9 139.6C62.4 141.8 58 141.8 55.4 139.6C53.9 131.8 52.8 123.5 52.8 115Z',
  calves: 'M55.8 148C58.8 144.6 63.6 144.6 66.3 148C67.9 157 66.7 167.5 64 175.6C61.3 178 58.5 177.4 57 174.5C55.2 165 54.9 156 55.8 148Z'
};
const ABS_LINES = '<path class="mm-line" d="M41 70H59M41 80H59M42.5 90H57.5"/>';

function figure(shapes, level, extra, x) {
  const half = `<path class="mm-body" d="${BODY}"/>${Object.entries(shapes).map(([k, d]) => `<path class="mm-${level(k)}" d="${d}"/>`).join('')}`;
  return `<g transform="translate(${x})"><ellipse class="mm-body" cx="50" cy="14" rx="8.6" ry="10.8"/>${half}<g transform="matrix(-1 0 0 1 100 0)">${half}</g>${extra}</g>`;
}
/** m 是 menuMuscles() 或 musclesOf() 的結果 */
export function muscleSvg(m) {
  const level = (k) => (m.main.includes(k) ? 'main' : m.sub.includes(k) ? 'sub' : 'off');
  return `<svg class="mm" viewBox="8 0 184 208" aria-hidden="true">${figure(FRONT, level, ABS_LINES, 0)}${figure(BACK, level, '', 100)}</svg>`;
}

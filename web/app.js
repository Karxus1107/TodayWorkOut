// 今天練什麼（網頁版 PWA）
// 依 iOS SwiftUI 版的功能改寫。所有資料存在這支手機的瀏覽器（localStorage），不需要登入。
import { CATALOG, BUILTIN_PROGRAMS, PROGRAM_DAYS, EXTRA_MENUS } from './data.js';
import { poseSvg } from './poses.js';
import { REGIONS, menuMuscles, musclesOf, muscleSvg } from './muscles.js';

// 在 iOS App（ios/）裡執行時才有；網頁版是 undefined
const NATIVE = window.webkit?.messageHandlers?.native;
const APP_VERSION = `1.3.0（${NATIVE ? 'App' : '網頁版'}）`;
const STORE_KEY = 'todayWorkout.v1';

// ============================================================
// 常數
// ============================================================
const PARTS = ['胸', '背', '肩', '腿', '二頭', '三頭', '核心'];
const EQUIPS = ['繩索', '機械', '啞鈴', '槓鈴', '自體重']; // 動作清單也照這個順序分組
const GOALS = {
  muscle: ['增肌', '練大肌肉量'], cut: ['減脂', '保留肌肉、降體脂'],
  strength: ['增加力量', '大重量、低次數'], fit: ['維持體能', '規律運動就好']
};
const LEVELS = {
  beginner: ['新手（0–6 個月）', '新手'], intermediate: ['有經驗（6 個月–2 年）', '有經驗'], advanced: ['進階（2 年以上）', '進階']
};
const ACCESS = {
  gym: ['健身房器材', '槓鈴、啞鈴、機械、繩索都有', EQUIPS],
  dumbbell: ['只有啞鈴', '在家用啞鈴與自體重訓練', ['啞鈴', '自體重']],
  bodyweight: ['徒手', '不需要任何器材', ['自體重']]
};
const APPEARANCE = { dark: '深色', light: '淺色', system: '跟隨系統' };
const RUN_TYPES = { treadmill: '跑步機', outdoor: '戶外跑步' };
const MAX_KCAL = 10000; // 一次跑步最多幾大卡，擋掉打錯的數字
const FEELINGS = ['太輕鬆', '剛剛好', '太吃力'];
const WD = ['一', '二', '三', '四', '五', '六', '日'];
const LB_PER_KG = 2.20462;

const BUILTINS = CATALOG.map(([key, name, en, part, secondary, equipment, steps, mistakes], i) =>
  ({ id: key, key, name, en, part, secondary, equipment, steps, mistakes, custom: false, order: i }));
const BUILTIN_MAP = new Map(BUILTINS.map((e) => [e.id, e]));

// ============================================================
// 小工具
// ============================================================
const uid = () => (crypto.randomUUID ? crypto.randomUUID() : 'id-' + Date.now().toString(36) + Math.random().toString(36).slice(2));
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const $ = (sel) => document.querySelector(sel);
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

const startOfDay = (d) => { const x = new Date(d); x.setHours(0, 0, 0, 0); return x; };
const sameDay = (a, b) => startOfDay(a).getTime() === startOfDay(b).getTime();
const dayKey = (d = new Date()) => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
/** 週一 = 1 … 週日 = 7 */
const weekdayOf = (d) => { const w = new Date(d).getDay(); return w === 0 ? 7 : w; };
const startOfWeek = (d) => { const x = startOfDay(d); x.setDate(x.getDate() - (weekdayOf(x) - 1)); return x; };
const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };

const Fmt = {
  dayHeader: (d) => `${d.getMonth() + 1} 月 ${d.getDate()} 日 星期${WD[weekdayOf(d) - 1]}`,
  monthDay: (d) => `${d.getMonth() + 1} 月 ${d.getDate()} 日`,
  short: (d) => `${d.getMonth() + 1}/${d.getDate()}`,
  month: (d) => `${d.getFullYear()} 年 ${d.getMonth() + 1} 月`,
  clock(sec) {
    const s = Math.max(0, Math.floor(sec)); const p = (n) => String(n).padStart(2, '0');
    return s >= 3600 ? `${Math.floor(s / 3600)}:${p(Math.floor(s % 3600 / 60))}:${p(s % 60)}` : `${p(Math.floor(s / 60))}:${p(s % 60)}`;
  },
  minutes: (ms) => `${Math.max(1, Math.round(ms / 60000))} 分`,
  grouped: (v) => Math.round(v).toLocaleString('zh-TW')
};

// 重量：資料一律存公斤，畫面依設定顯示 kg 或 lb；個別動作可以有自己的單位（器材標示不同）
const unit = () => S.settings.unit;
const unitOf = (exId) => S.units[exId] || unit();
const disp = (kg, u = unit()) => (u === 'kg' ? kg : Math.round(kg * LB_PER_KG * 10) / 10);
const toKg = (v, u = unit()) => (u === 'kg' ? v : v / LB_PER_KG);
const num = (v) => (Math.abs(v - Math.round(v)) < 0.001 ? String(Math.round(v)) : v.toFixed(1));
const wText = (kg, u = unit()) => `${num(disp(kg, u))} ${u}`;

// ============================================================
// 資料
// ============================================================
function defaults() {
  return {
    v: 4,
    settings: {
      onboarded: false, goal: 'muscle', level: 'intermediate', days: 4, minutes: 60, equipment: 'gym',
      appearance: 'system', unit: 'kg', defaultRest: 90, sound: true, autoProgress: true, runGoal: 0, hideInstallTip: false, health: false
    },
    custom: [],       // 自訂動作
    favs: [],         // 收藏的動作 id
    hidden: [],       // 管理員模式刪掉的內建動作 id；資料還在，可以復原，舊紀錄也照常顯示
    units: {},        // 動作 id → 'kg' 或 'lb'；沒有就用設定的單位
    routines: [],     // 課表
    sessions: [],     // 訓練紀錄（新 → 舊）
    runs: [],         // 跑步紀錄（新 → 舊），和重訓分開存，沒重訓的日子也能記
    body: [],         // 身體數據（新 → 舊），一天一筆
    today: null,      // 只對今天有效的調整
    draft: null,      // 進行中的訓練（關掉 App 也會保留）
    healthAnchor: '', // Apple 健康的體重讀到哪裡，只有 App 會用
    healthSkip: [], // 刪掉的 Apple 健康跑步，不要再帶入
    lastBackup: 0,    // 上次成功匯出備份的時間
    backupSnooze: 0,  // 在這個時間之前不再提醒備份
    lastSummary: null
  };
}

let S;
function loadState() {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (raw) {
      const s = JSON.parse(raw); const d = defaults();
      return migrate({ ...d, v: s.v || 1, ...s, settings: { ...d.settings, ...(s.settings || {}) } });
    }
  } catch (e) { console.warn(e); }
  return null;
}
function save() {
  try { localStorage.setItem(STORE_KEY, JSON.stringify(S)); }
  catch (e) { toast('儲存失敗：手機空間不足？'); console.error(e); }
  syncNative();
}
/** 讓 iOS App 另存備份、更新主畫面小工具、顯示休息倒數與結束通知、訓練中保持螢幕常亮、套用深淺色 */
function syncNative() {
  NATIVE?.postMessage({
    type: 'sync', state: JSON.stringify(S), rest: S.draft?.restEnd || 0,
    restTotal: S.draft?.restTotal || 0, next: S.draft ? nextSetText(S.draft) : '',
    widget: JSON.stringify(widgetDays()), hasRecords: !!(S.sessions.length || S.runs.length || S.body.length),
    sound: S.settings.sound, awake: !!S.draft, theme: S.settings.appearance
  });
}

/** 鎖定畫面和靈動島上顯示的下一組 */
function nextSetText(d) {
  const ex = d.exercises[clamp(d.cur, 0, d.exercises.length - 1)];
  if (!ex) return '';
  const i = ex.sets.findIndex((s) => !s.done);
  return i < 0 ? `${ex.name} 已完成` : `${ex.name} 第 ${i + 1} 組`;
}

const isHidden = (id) => S.hidden.includes(id);
const allExercises = () => [...BUILTINS.filter((e) => !isHidden(e.id)), ...S.custom];
const exById = (id) => BUILTIN_MAP.get(id) || S.custom.find((e) => e.id === id) || null;
/** 清單順序：同器材排一起，器材內再依部位；自訂動作排在同組最後 */
const sortIndex = (e) => EQUIPS.indexOf(e.equipment) * 1e6 + PARTS.indexOf(e.part) * 1e4 + (e.custom ? 1000 : e.order);
const isFav = (id) => S.favs.includes(id);
/** 挑動作時收藏的排最前面，其餘順序不變 */
const favFirst = (list) => [...list.filter((e) => isFav(e.id)), ...list.filter((e) => !isFav(e.id))];
/** 三頭固定用這四個動作練，其餘的內建三頭動作標成備用 */
const MAIN_TRI = new Set(['triceps_pushdown', 'overhead_triceps_ext', 'single_arm_pushdown', 'cross_cable_pushdown']);
const isBackup = (e) => e.part === '三頭' && !e.custom && !MAIN_TRI.has(e.key);
const backupTag = (e) => (isBackup(e) ? ' <span class="badge">備用</span>' : '');
const pickName = (e) => `${esc(e.name)}${backupTag(e)}${isFav(e.id) ? ` <span class="fav" role="img" aria-label="已收藏">${ICON.starFill}</span>` : ''}`;
/** 二頭再分細部位；選了二頭才多出這幾個篩選 */
const SUBS = { 二頭: ['長頭', '短頭', '肱肌'] };
const partFilters = (f) => PARTS.flatMap((p) => [p, ...(f.split('・')[0] === p ? SUBS[p] || [] : []).map((x) => `${p}・${x}`)]);
const inPart = (e, f) => { const [p, sub] = f.split('・'); return e.part === p && (!sub || (e.secondary || '').includes(sub)); };
/** 剛選了有細部位的部位時，把它捲到左邊，細部位才看得到 */
const showSubs = (a, f) => { const b = SUBS[f] && document.querySelector(`[data-a="${a}"][data-v="${f}"]`); if (b) b.parentElement.scrollLeft = b.offsetLeft - b.parentElement.offsetLeft - 16; };
const tagLine = (e) => `${e.equipment}・${e.part}${e.secondary ? '、' + e.secondary : ''}`;
const partsLine = (e) => (e.secondary ? `${e.part}・${e.secondary}` : e.part);
function exIcon(e) {
  if (!e) return ICON.help;
  return { 槓鈴: ICON.barbell, 啞鈴: ICON.dumbbell, 機械: ICON.machine, 繩索: ICON.cable }[e.equipment] || ICON.body;
}

// ---------- 內建課表（一週 2–6 練）與推薦組合 ----------
const programOf = (n) => BUILTIN_PROGRAMS[clamp(n || 4, 2, 6)];
const shortDayName = (name) => name.replace(/\s+[A-Za-z]{2,}[A-Za-z +]*$/, '');
const programSummary = (n) => programOf(n).days.map((d) => shortDayName(d.name)).join('、');
const copyItems = (items) => items.map((it) => ({ id: uid(), ex: it.ex ?? it.key, sets: it.sets, min: it.min, max: it.max, rest: it.rest }));
const copyDay = (d, extra = {}) => ({ id: uid(), name: d.name, parts: d.parts || '', weekdays: [...(d.weekdays || [])], items: copyItems(d.items), ...extra });

/** 推薦組合：key 為 builtin（內建菜單）或 auto（依目標自動安排） */
function comboOf(key, n, prefs = S.settings) {
  n = clamp(+n || 4, 2, 6);
  if (key === 'auto') return autoCombo(n, prefs);
  const p = programOf(n);
  return {
    key: 'builtin', n, title: `內建菜單・${p.name}`, name: p.name, subtitle: p.subtitle,
    days: p.days.map((d) => ({ name: d.name, parts: d.parts, weekdays: [], items: d.items.filter((it) => !isHidden(it.key)) }))
  };
}
const combosFor = (n) => [comboOf('builtin', n), comboOf('auto', n)];
const comboSummary = (c) => c.days.map((d) => shortDayName(d.name)).join('、');
/** 把推薦組合放進課表（通常是我的課表）：每天的菜單換成這組，從第 1 天開始 */
function applyCombo(r, c) {
  Object.assign(r, { program: c.n, rec: c.key, name: c.name, subtitle: c.subtitle, days: c.days.map((d) => copyDay(d)), next: 0 });
  if (S.today) S.today.overrideDayId = null;
}
function applyProgram(r, n) { applyCombo(r, comboOf('builtin', n)); }

function mineRoutine() {
  let r = S.routines.find((x) => x.source === 'mine');
  if (!r) {
    r = { id: uid(), name: '我的課表', subtitle: '依順序輪替，練完自動換下一天', source: 'mine', active: false, next: 0, created: Date.now(), days: [] };
    S.routines.push(r);
  }
  return r;
}
const activateOnly = (r) => S.routines.forEach((x) => { x.active = x === r; });

// ---------- 菜單庫（單日菜單：預設＋自建） ----------
const MENU_TYPES = ['推', '拉', '腿', '上半身', '全身', '肩'];
function menuType(name, parts = '') {
  for (const s of [String(name || ''), String(parts || '')]) {
    if (s.includes('推')) return '推';
    if (s.includes('拉')) return '拉';
    if (s.includes('上半身')) return '上半身';
    if (s.includes('腿') || s.includes('下半身')) return '腿';
    if (s.includes('全身')) return '全身';
  }
  return String(name || '').includes('肩') ? '肩' : '';
}
/** 預設單日菜單：取自各天數的內建課表，同名只留一份，再加上不屬於任何課表的單日菜單 */
const ALL_PRESETS = (() => {
  const seen = new Map();
  for (const n of [4, 5, 6, 3, 2]) for (const d of BUILTIN_PROGRAMS[n].days) if (!seen.has(d.name)) seen.set(d.name, d); // 以一週 4 練為基底排前面
  return [...seen.values(), ...EXTRA_MENUS].map((d, i) => ({
    id: `preset-${i + 1}`, preset: true, name: d.name, parts: d.parts, weekdays: [], type: menuType(d.name),
    items: d.items.map((it, j) => ({ id: `preset-${i + 1}-${j}`, ex: it.key, sets: it.sets, min: it.min, max: it.max, rest: it.rest }))
  })).sort((a, b) => MENU_TYPES.indexOf(a.type) - MENU_TYPES.indexOf(b.type));
})();
const presetMenus = () => ALL_PRESETS.map((m) => ({ ...m, items: m.items.filter((it) => !isHidden(it.ex)) })).filter((m) => m.items.length);
/** 自建單日菜單存在一份 source 為 library 的課表裡（不會被拿來輪替） */
function libraryOf(state = S) {
  let r = state.routines.find((x) => x.source === 'library');
  if (!r) {
    r = { id: uid(), name: '菜單庫', subtitle: '自建單日菜單', source: 'library', active: false, next: 0, created: Date.now(), days: [] };
    state.routines.push(r);
  }
  return r;
}
const libraryMenus = () => S.routines.find((x) => x.source === 'library')?.days || [];
const menuById = (id) => presetMenus().find((m) => m.id === id) || libraryMenus().find((m) => m.id === id) || null;
function menusFiltered(f) {
  const ok = (m) => f === '全部' || menuType(m.name, m.parts) === f;
  return { mine: f === '預設' ? [] : libraryMenus().filter((m) => f === '自建' || ok(m)), preset: f === '自建' ? [] : presetMenus().filter((m) => f === '預設' || ok(m)) };
}
// ---------- 加一天：建議、排位置、名稱同步 ----------
const MUSCLES = { chest: '胸', back: '背', shoulders: '肩', triceps: '三頭', biceps: '二頭', quads: '股四頭', hams: '腿後側・臀', calves: '小腿', core: '腹部' };
/** 比 slotOf 細一點：肩膀分成肩推、側平舉、後三角 */
function muscleOf(e) {
  const slot = slotOf(e);
  if (slot !== 'shoulders') return MUSCLES[slot];
  if (e.name.includes('肩推') || e.key === 'pike_push_up') return '肩推';
  if (e.name.includes('側平舉')) return '側平舉';
  return (e.secondary || '').includes('後三角') ? '後三角' : '肩';
}
/** 一天裡每個部位幾組 */
function setsBy(day, keyOf) {
  const out = {};
  for (const it of day.items) { const e = exById(it.ex); if (e) { const k = keyOf(e); out[k] = (out[k] || 0) + it.sets; } }
  return out;
}
/** 兩天練到同部位的程度（重疊組數），用來避免相鄰兩天練一樣的 */
function overlap(a, b) {
  const x = setsBy(a, slotOf), y = setsBy(b, slotOf);
  return Object.keys(x).reduce((n, k) => n + Math.min(x[k], y[k] || 0), 0);
}
const usesWeekdays = (days) => days.some((d) => d.weekdays.length);
/** 照順序輪替時，插在哪裡跟前後兩天重疊最少（最後一天的下一天是第一天） */
function bestPos(days, day) {
  const n = days.length; let best = n, cost = Infinity;
  for (let i = 1; i <= n; i++) {
    const c = overlap(days[i - 1], day) + overlap(day, days[i % n]);
    if (c < cost) { cost = c; best = i; }
  }
  return best;
}
/** 有排星期時，挑一個跟前後一天重疊最少的空日子；7 天都排滿就回傳 null */
function bestWeekday(days, day) {
  const on = (w) => days.filter((d) => d.weekdays.includes(((w + 6) % 7) + 1));
  let best = null, cost = Infinity;
  for (let w = 1; w <= 7; w++) {
    if (on(w).length) continue;
    const c = [...on(w - 1), ...on(w + 1)].reduce((n, d) => n + overlap(d, day), 0);
    if (c < cost) { cost = c; best = w; }
  }
  return best;
}
/** 建議加哪一天：大部分組數都用在「一週練不到 2 天」的部位的菜單，每種類型只列一個 */
function suggestMenus(days) {
  const freq = {};
  for (const d of days) for (const k of Object.keys(setsBy(d, muscleOf))) freq[k] = (freq[k] || 0) + 1;
  const have = new Set(days.map((d) => shortDayName(d.name))); const types = new Set();
  return presetMenus().filter((m) => !have.has(shortDayName(m.name))).map((m) => {
    const by = setsBy(m, muscleOf);
    const gaps = Object.keys(by).filter((k) => (freq[k] || 0) < 2).sort((a, b) => by[b] - by[a]);
    return { m, gaps, score: gaps.reduce((n, k) => n + by[k], 0) / daySets(m) };
  }).filter((x) => x.score >= 0.5).sort((a, b) => b.score - a.score)
    .filter((x) => !types.has(x.m.type) && types.add(x.m.type)).slice(0, 3);
}
/** 天數或順序變了：更新「一週 n 練」和說明；使用者自己取的名稱不動 */
function syncRoutine(r) {
  if (r.source !== 'mine') return;
  r.name = r.name.replace(/一週 \d+ 練/, `一週 ${r.days.length} 練`);
  if (r.days.length && r.subtitle.includes('輪替')) r.subtitle = `${r.days.map((d) => shortDayName(d.name)).join('、')}輪替，練完自動換下一天`;
}
/** 改動每天的清單，但下一次要練的那天不變；那天被刪掉就輪到它後面那天 */
function setDays(r, days) {
  const nd = nextDay(r); const i = days.findIndex((d) => d.id === nd?.id);
  r.next = i >= 0 ? i : days.length ? r.next % days.length : 0;
  r.days = days; syncRoutine(r);
}
function insertDay(r, day, pos) {
  setDays(r, [...r.days.slice(0, pos), day, ...r.days.slice(pos)]);
  if (!S.routines.some((x) => x.active && x.days.length)) activateOnly(r);
}
/** 把課表目前每天的菜單備份到菜單庫 */
function backupToLibrary(r, state = S) {
  const lib = libraryOf(state);
  for (const d of r.days) lib.days.push(copyDay(d, { weekdays: [] }));
}

/** 從所有菜單移除一個動作；回傳的函式可以放回原位 */
function dropFromMenus(id) {
  const cut = [];
  for (const r of S.routines) for (const day of r.days) {
    day.items.forEach((it, i) => { if (it.ex === id) cut.push([day, i, it]); });
    day.items = day.items.filter((it) => it.ex !== id);
  }
  return () => cut.forEach(([day, i, it]) => day.items.splice(i, 0, it));
}

function seed() {
  const r = mineRoutine();
  r.active = true;
  applyProgram(r, clamp(S.settings.days || 4, 2, 6));
}

/**
 * 舊資料升級（各只做一次）
 * v2：v1 的「一週 4 練」標成內建課表，並在拉日補上腹肌
 * v3：推薦組合改成直接放進我的課表；原本正在用的「App 推薦」課表搬進我的課表，
 *     我的課表原本每天的菜單先備份到菜單庫，訓練紀錄不動
 * v4：部位「手臂」拆成二頭和三頭，自訂動作跟著改
 */
function migrate(state) {
  if ((state.v || 1) < 2) {
    const r = state.routines.find((x) => x.source === 'mine' && x.name === '一週 4 練' && !x.program);
    if (r) {
      r.program = 4;
      r.subtitle = BUILTIN_PROGRAMS[4].subtitle;
      const pull = r.days.find((d) => d.name === '拉日 Pull');
      if (pull && !pull.items.some((it) => it.ex === 'hanging_leg_raise')) {
        pull.items.push({ id: uid(), ex: 'hanging_leg_raise', sets: 3, min: 10, max: 15, rest: 60 });
        if (pull.parts === '背・二頭') pull.parts = '背・二頭・腹';
      }
    }
    state.v = 2;
  }
  if (state.v < 3) {
    const auto = state.routines.find((x) => x.source === 'auto' && x.active && x.days.length);
    if (auto) {
      let mine = state.routines.find((x) => x.source === 'mine');
      if (mine && mine.days.length) backupToLibrary(mine, state);
      if (!mine) { mine = { id: uid(), source: 'mine', created: Date.now() }; state.routines.push(mine); }
      // 直接沿用原本的每一天（id 不變），今天的調整與進行中的訓練都還對得上
      Object.assign(mine, { name: auto.name, subtitle: auto.subtitle, days: auto.days, next: auto.next || 0, program: clamp(auto.days.length, 2, 6), rec: 'auto' });
      state.routines = state.routines.filter((x) => x !== auto);
      state.routines.forEach((x) => { x.active = x === mine; });
    }
    state.v = 3;
  }
  if (state.v < 4) {
    for (const e of state.custom) if (e.part === '手臂') {
      e.part = /三頭/.test(e.name + e.secondary) ? '三頭' : '二頭';
      if (e.secondary === e.part) e.secondary = '';
    }
    state.v = 4;
  }
  return state;
}

// ---------- 課表 ----------
const daySets = (day) => day.items.reduce((a, it) => a + it.sets, 0);
const dayCountLine = (day) => `${day.items.length} 個動作・${daySets(day)} 組`;
const daySec = (day) => day.items.reduce((a, it) => a + it.sets * (45 + it.rest), 0);
const dayMinutes = (day) => Math.max(5, Math.round(daySec(day) / 60 / 5) * 5);
const dayPreview = (day) => {
  const names = day.items.map((it) => exById(it.ex)?.name).filter(Boolean);
  return names.slice(0, 3).join('、') + (names.length > 3 ? '…' : '');
};
/** 菜單的主要／次要肌群圖；items 是 [{ ex, sets }]（內建菜單是 key），沒有動作就不畫 */
const muscleNames = (keys) => keys.map((k) => REGIONS[k]).join('、');
const dayMuscles = (items) => menuMuscles(items.map((it) => [exById(it.ex ?? it.key), it.sets]).filter(([e]) => e));
function muscleThumb(items, style = '') {
  const m = dayMuscles(items); if (!m.main.length) return '';
  return `<span class="mm-thumb" style="${style}" role="img" aria-label="主要肌群：${muscleNames(m.main)}${m.sub.length ? `；次要肌群：${muscleNames(m.sub)}` : ''}">${muscleSvg(m)}</span>`;
}
function muscleCard(items) {
  const m = dayMuscles(items); if (!m.main.length) return '';
  return `<div class="card mm-card">${muscleSvg(m)}<dl class="mm-legend small"><dt>主要</dt><dd>${muscleNames(m.main)}</dd>${m.sub.length ? `<dt class="sub2">次要</dt><dd>${muscleNames(m.sub)}</dd>` : ''}</dl></div>`;
}
const weekdayText = (day) => (day.weekdays.length ? '每週' + [...day.weekdays].sort().map((w) => WD[w - 1]).join('、') : '依順序輪替');
const planText = (it) => `${it.sets} 組 × ${it.min === it.max ? it.min : `${it.min}–${it.max}`} 下`;
const nextDay = (r) => (r.days.length ? r.days[((r.next % r.days.length) + r.days.length) % r.days.length] : null);
const routineOf = (dayId) => S.routines.find((r) => r.days.some((d) => d.id === dayId));
const findDay = (rid, did) => { const r = S.routines.find((x) => x.id === rid); return { r, d: r?.days.find((x) => x.id === did) }; };
function dayIndexText(day) {
  const r = routineOf(day.id); if (!r) return '';
  return `DAY ${r.days.findIndex((d) => d.id === day.id) + 1} / ${r.days.length}`;
}

function activeRoutine() {
  const rs = S.routines;
  return rs.find((r) => r.active && r.days.length) || rs.find((r) => r.source === 'mine' && r.days.length)
    || rs.find((r) => r.source === 'auto' && r.days.length) || null;
}

function getToday() {
  if (!S.today || S.today.dayKey !== dayKey()) S.today = { dayKey: dayKey(), overrideDayId: null, skipped: false, forceTrain: false, swaps: {} };
  return S.today;
}

/** 今天要練的項目，套用只對今天有效的順序；不在 order 裡的排在後面 */
function todayItems(day) {
  const order = getToday().order || [];
  const at = (it) => { const i = order.indexOf(it.id); return i < 0 ? order.length : i; };
  return [...day.items].sort((a, b) => at(a) - at(b));
}

/** 傳之後的日期就是預測那天，不套用今天的臨時調整 */
function resolveToday(now = new Date()) {
  const r = activeRoutine(); const rot = r && nextDay(r);
  if (!r || !rot) return { type: 'empty' };
  const t = sameDay(now, new Date()) ? getToday() : {};
  const on = (date) => r.days.find((d) => d.weekdays.includes(weekdayOf(date)));
  // 有指定星期幾就照星期找下一次，沒有就照順序輪
  const next = [1, 2, 3, 4, 5, 6, 7].map((n) => on(addDays(now, n))).find(Boolean) || rot;
  if (!t.forceTrain) {
    const s = S.sessions.find((x) => sameDay(x.start, now));
    if (s) return { type: 'done', session: s, next, routine: r };
  }
  if (t.overrideDayId) {
    const d = r.days.find((x) => x.id === t.overrideDayId);
    if (d) return { type: 'train', day: d, routine: r };
  }
  if (t.skipped) return { type: 'rest', next, routine: r };
  if (r.days.some((d) => d.weekdays.length)) {
    const d = on(now);
    if (d) return { type: 'train', day: d, routine: r };
    return t.forceTrain ? { type: 'train', day: rot, routine: r } : { type: 'rest', next, routine: r };
  }
  return { type: 'train', day: rot, routine: r };
}

/** 超過 14 天沒備份、而且之後有新的紀錄時，回傳幾天沒備份；不用提醒就回傳 0 */
const BACKUP_DAYS = 14;
function backupDue(now = Date.now()) {
  if (NATIVE && !ui.auto || ui.auto?.folder && !ui.auto.failed) return 0; // 還沒收到狀態，或自動備份正常
  const recs = [...S.sessions, ...S.runs, ...S.body];
  if (now < S.backupSnooze || !recs.some((x) => (x.end || x.start) > S.lastBackup)) return 0;
  const since = S.lastBackup || recs.reduce((a, x) => Math.min(a, x.start), now); // 沒備份過就從第一筆紀錄算起
  const days = Math.floor((now - since) / 86400000);
  return days >= BACKUP_DAYS ? days : 0;
}

function streakWeeks() {
  const weeks = new Set(S.sessions.map((s) => startOfWeek(s.start).getTime()));
  let cur = startOfWeek(new Date());
  if (!weeks.has(cur.getTime())) cur = addDays(cur, -7);
  let n = 0;
  while (weeks.has(cur.getTime())) { n++; cur = addDays(cur, -7); }
  return n;
}

// ---------- App 自動安排 ----------
const QUADS = new Set(['hack_squat', 'leg_press', 'back_squat', 'front_squat', 'goblet_squat', 'bulgarian_split_squat', 'walking_lunge', 'leg_extension', 'bw_squat', 'step_up', 'smith_squat', 'hip_abduction']);
const HAMS = new Set(['rdl', 'db_rdl', 'seated_leg_curl', 'lying_leg_curl', 'hip_thrust', 'glute_bridge', 'cable_kickback']);
const CALVES = new Set(['standing_calf_raise', 'seated_calf_raise', 'single_leg_calf_raise']);
void QUADS;

function slotOf(e) {
  switch (e.part) {
    case '胸': return 'chest'; case '背': return 'back'; case '肩': return 'shoulders'; case '核心': return 'core';
    case '二頭': return 'biceps'; case '三頭': return 'triceps';
    case '腿': return CALVES.has(e.key) ? 'calves' : HAMS.has(e.key) ? 'hams' : 'quads';
    default: return 'core';
  }
}

const SLOTS = {
  fullA: ['quads', 'chest', 'back', 'shoulders', 'hams', 'biceps', 'triceps'],
  fullB: ['hams', 'back', 'chest', 'shoulders', 'quads', 'triceps', 'core'],
  fullC: ['quads', 'chest', 'back', 'hams', 'shoulders', 'biceps', 'core'],
  upper: ['chest', 'back', 'shoulders', 'chest', 'back', 'biceps', 'triceps'],
  lower: ['quads', 'hams', 'quads', 'hams', 'calves', 'core', 'quads'],
  push: ['chest', 'chest', 'shoulders', 'shoulders', 'chest', 'triceps', 'triceps'],
  pull: ['back', 'back', 'back', 'rear', 'back', 'biceps', 'biceps'],
  legs: ['quads', 'hams', 'quads', 'hams', 'quads', 'calves', 'core']
};

function templates(days, level) {
  const T = (name, parts, slots, variant) => ({ name, parts, slots, variant });
  const fA = T('全身 A', '全身', SLOTS.fullA, 0), fB = T('全身 B', '全身', SLOTS.fullB, 1), fC = T('全身 C', '全身', SLOTS.fullC, 2);
  const up = (v, s) => T(`上半身 ${s}`.trim(), '胸・背・肩・手臂', SLOTS.upper, v);
  const low = (v, s) => T(`下半身 ${s}`.trim(), '股四頭・腿後側・臀', SLOTS.lower, v);
  const pu = (v, s) => T(`推日${s}`, '胸・肩・三頭', SLOTS.push, v);
  const pl = (v, s) => T(`拉日${s}`, '背・二頭', SLOTS.pull, v);
  const lg = (v, s) => T(`腿日${s}`, '腿・臀・小腿', SLOTS.legs, v);
  if (days <= 2) return ['全身', [fA, fB]];
  if (days === 3) return level === 'beginner' ? ['全身', [fA, fB, fC]] : ['推拉腿', [pu(0, ''), pl(0, ''), lg(0, '')]];
  if (days === 4) return ['上下半身', [up(0, 'A'), low(0, 'A'), up(1, 'B'), low(1, 'B')]];
  if (days === 5) return ['推拉腿＋上下半身', [pu(0, ''), pl(0, ''), lg(0, ''), up(1, ''), low(1, '')]];
  return ['推拉腿 ×2', [pu(0, ' A'), pl(0, ' A'), lg(0, ' A'), pu(1, ' B'), pl(1, ' B'), lg(1, ' B')]];
}
function autoWeekdays(days) {
  if (days <= 2) return [[1], [4]];
  if (days === 3) return [[1], [3], [5]];
  if (days === 4) return [[1], [2], [4], [5]];
  if (days === 5) return [[1], [2], [3], [5], [6]];
  return [[1], [2], [3], [4], [5], [6]];
}
/** 把一天的菜單調到接近可用時間（含組間休息）：太長先減動作再減組數，太短就加組數 */
function fitToMinutes(day, minutes, level) {
  const limit = (minutes + 2) * 60; // 畫面以 5 分鐘為單位，容許多 2 分鐘
  const items = day.items;
  while (daySec(day) > limit && items.length > 3) items.pop();
  while (daySec(day) > limit) {
    const it = items.reduce((a, b) => (b.sets >= a.sets ? b : a));
    if (it.sets <= 2) break;
    it.sets--;
  }
  // 每個動作最多 4 組（新手 3 組），所以休息短的目標可能排不滿
  const cap = level === 'beginner' ? 3 : 4;
  for (;;) {
    const can = items.filter((it) => it.sets < cap && daySec(day) + 45 + it.rest <= limit);
    if (!can.length) break;
    can.reduce((a, b) => (b.sets < a.sets ? b : a)).sets++;
  }
}
function prescription(goal, level, index) {
  const main = index < 2; let p;
  switch (goal) {
    case 'cut': p = [3, 12, 15, 60]; break;
    case 'strength': p = main ? [4, 4, 6, 180] : [3, 6, 10, 120]; break;
    case 'fit': p = [2, 10, 15, 60]; break;
    default: p = [3, 8, 12, main ? 120 : 90];
  }
  if (level === 'beginner') p[0] = Math.max(2, p[0] - 1);
  if (level === 'advanced' && main) p[0] += 1;
  return { sets: p[0], min: p[1], max: p[2], rest: p[3] };
}

/** 依目標、經驗、時間與器材自動安排一週 n 練（只產生內容，套用時才放進我的課表） */
function autoCombo(n, prefs = S.settings) {
  const allowed = ACCESS[prefs.equipment]?.[2] || EQUIPS;
  const pool = BUILTINS.filter((e) => allowed.includes(e.equipment) && !isHidden(e.id));
  const bySlot = {};
  for (const e of pool) (bySlot[slotOf(e)] ||= []).push(e);
  bySlot.rear = pool.filter((e) => muscleOf(e) === '後三角'); // 拉日的肩部只練後三角

  const [split, tpl] = templates(n, prefs.level);
  const wds = autoWeekdays(n);
  const days = tpl.map((t, i) => {
    const day = { name: t.name, parts: t.parts, weekdays: wds[i] || [], items: [] };
    const used = new Set();
    for (const s of t.slots) {
      const c = bySlot[s] || [];
      if (!c.length) continue;
      let pick = null;
      for (let k = 0; k < c.length; k++) { const x = c[(t.variant + k) % c.length]; if (!used.has(x.key)) { pick = x; break; } }
      if (!pick) continue;
      used.add(pick.key);
      const p = prescription(prefs.goal, prefs.level, day.items.length);
      day.items.push({ ex: pick.id, sets: p.sets, min: p.min, max: p.max, rest: p.rest });
    }
    fitToMinutes(day, prefs.minutes, prefs.level);
    return day;
  });
  return {
    key: 'auto', n, title: `依你的目標安排・${split}`, name: `${split}・一週 ${tpl.length} 練`,
    subtitle: `依你的目標「${GOALS[prefs.goal][0]}」、每次 ${prefs.minutes} 分鐘、${ACCESS[prefs.equipment][0]}安排`, days
  };
}

// ---------- 進度與加重 ----------
function lastSets(ex) {
  for (const s of S.sessions) {
    const sets = s.sets.filter((r) => r.done && (r.exId === ex.id || (!exById(r.exId) && r.name === ex.name))).sort((a, b) => a.idx - b.idx);
    if (sets.length) return sets;
  }
  return [];
}
/** 建議加重後的重量，直接以單位 u 表示；換算來的零碎重量會對齊到該單位的級距 */
function suggestW(ex, last, plannedSets, repMax, u) {
  if (!last.length || last.length < plannedSets || !last.every((r) => r.reps >= repMax)) return null;
  const top = Math.max(...last.map((r) => r.kg));
  if (!(top > 0)) return null;
  const light = top < 20; // 小重量（例如側平舉）一次加 2.5 kg 太多
  const step = (ex.part === '腿' ? (light ? 2.5 : 5) : (light ? 1 : 2.5)) * (u === 'lb' ? (light && ex.part !== '腿' ? 2.5 : 2) : 1);
  const w = u === 'lb' ? top * LB_PER_KG : top;
  const clean = Math.abs(w * 4 - Math.round(w * 4)) < 0.05; // 本來就是用這個單位記的
  return clean ? Math.round(w * 4) / 4 + step : (Math.floor(w / step + 0.5) + 1) * step;
}
/** a 是否勝過 b：先比重量，重量相同再比次數（自體重動作就是比次數） */
const beats = (a, b) => a.kg > b.kg + 0.01 || (Math.abs(a.kg - b.kg) <= 0.01 && a.reps > b.reps);
const bestOf = (sets) => sets.reduce((a, r) => (r.done && r.reps > 0 && (!a || beats(r, a)) ? r : a), null);
const bestSet = (exId) => bestOf(S.sessions.flatMap((s) => s.sets.filter((r) => r.exId === exId)));
const setText = (r) => (r.kg > 0 ? `${wText(r.kg, unitOf(r.exId))} × ${r.reps} 下` : `${r.reps} 下`);
const doneSets = (s) => s.sets.filter((r) => r.done);
const volumeKg = (s) => doneSets(s).reduce((a, r) => a + r.kg * r.reps, 0);
function groups(s) {
  const sorted = [...s.sets].sort((a, b) => a.order - b.order || a.idx - b.idx);
  const out = [];
  for (const r of sorted) {
    const last = out[out.length - 1];
    if (last && last.order === r.order) last.sets.push(r); else out.push({ order: r.order, name: r.name, sets: [r] });
  }
  return out;
}

// ---------- 跑步（有氧） ----------
const runsOn = (d) => S.runs.filter((r) => sameDay(r.start, d));
const sumOf = (list, f) => list.reduce((a, x) => a + (x[f] || 0), 0);
const kmText = (km) => `${+km.toFixed(2)} 公里`;
/** 配速與時速；沒填距離就沒有 */
function paceText(sec, km) {
  if (!(sec > 0 && km > 0)) return '';
  const p = Math.round(sec / km);
  return `配速 ${Math.floor(p / 60)}:${String(p % 60).padStart(2, '0')} /公里・時速 ${(km / (sec / 3600)).toFixed(1)} 公里`;
}
const runMeta = (r) => [Fmt.clock(r.sec), r.km > 0 && kmText(r.km), r.incline > 0 && `坡度 ${r.incline}%`, kcalText([r])].filter(Boolean).join(' · ');
// ---------- 卡路里：都是動態大卡（不含躺著也會消耗的部分），和「健康」的算法一致 ----------
/** 那天（含）以前最近一次的體重；更早的紀錄就用第一次量的 */
const weightAt = (t) => { const w = S.body.filter((r) => r.kg > 0); return (w.find((r) => startOfDay(r.start) <= t) || w[w.length - 1])?.kg || 0; };
/** 跑步有器材給的數字就用它，否則依體重估算；資料不夠就是 0 */
function kcalOf(x) {
  if (x.kcal > 0) return x.kcal;
  const kg = weightAt(x.start);
  if (x.sets) { // 重訓 3.5 MET，扣掉休息的 1 MET；一組最多算 5 分鐘，忘記按結束才不會暴增
    return Math.round((3.5 - 1) * kg * Math.min((x.end - x.start) / 3600000, doneSets(x).length * 5 / 60));
  }
  if (!(x.km > 0)) return 0;
  const min = x.sec / 60; const v = x.km * 1000 / min; const g = (x.incline || 0) / 100; // ACSM 公式，時速 7 公里以下當成走路
  return Math.round((v < 7000 / 60 ? v * (0.1 + 1.8 * g) : v * (0.2 + 0.9 * g)) * kg / 200 * min);
}
/** 好幾筆的合計；只要有一筆是估算的就寫「約」，沒有數字就是空字串 */
function kcalText(list) {
  const sum = list.reduce((a, x) => a + kcalOf(x), 0);
  return sum ? `${list.some((x) => !(x.kcal > 0) && kcalOf(x)) ? '約 ' : ''}${Fmt.grouped(sum)} 大卡` : '';
}
/** 標題加上合計、重訓、跑步三格；都沒有數字就不顯示，缺體重時提醒一下 */
function kcalStats(title, sessions, runs) {
  const all = [...sessions, ...runs]; const sum = (l) => l.reduce((a, x) => a + kcalOf(x), 0);
  if (!all.length) return '';
  const h = sum(all) ? `<div class="stats">${[['合計', all], ['重訓', sessions], ['跑步', runs]].map(([k, l]) => `<div class="stat"><div class="k">${k}</div><div class="v">${Fmt.grouped(sum(l))}</div></div>`).join('')}</div>` : '';
  const foot = !weightAt(Date.now()) ? `<button class="card row" style="width:100%;text-align:left" data-a="bodySheet"><span class="grow">記錄體重，就能估算消耗的大卡</span><span class="chev">${ICON.chev}</span></button>`
    : kcalText(all).startsWith('約') ? '<div class="foot" style="margin:-6px 0 14px">重訓和器材沒給數字的跑步是估算值。</div>' : '';
  return h || foot ? `<div class="section-title"><h2>${title}（大卡）</h2></div>${h}${foot}` : '';
}
const runRow = (r, showDate) => `<button class="item" data-a="runSheet" data-id="${esc(r.id)}"><span class="ex-icon">${ICON.run}</span>
  <div class="grow"><div class="name">${showDate ? `${Fmt.short(new Date(r.start))} ` : ''}${RUN_TYPES[r.type] || '跑步'}</div><div class="meta">${runMeta(r)}</div>
  ${r.km > 0 ? `<div class="meta">${paceText(r.sec, r.km)}</div>` : ''}${r.hk ? '<div class="meta">來自 Apple 健康</div>' : ''}${r.note ? `<div class="meta">備註：${esc(r.note)}</div>` : ''}</div><span class="chev">${ICON.chev}</span></button>`;
/** 本週（週一起算）的跑步目標進度；runGoal 為 0 代表沒設目標 */
function runGoalCard() {
  const goal = S.settings.runGoal;
  if (!goal) return `<button class="card row" style="width:100%;text-align:left" data-a="runGoalSheet"><span class="grow">設定每週跑步目標</span><span class="chev">${ICON.chev}</span></button>`;
  const from = startOfWeek(new Date()).getTime();
  const n = S.runs.filter((r) => r.start >= from).length;
  const ok = n >= goal; const left = 8 - weekdayOf(new Date()); // 含今天
  return `<button class="card" style="display:block;width:100%;text-align:left" data-a="runGoalSheet" aria-label="本週跑步 ${n} 次，目標 ${goal} 次，點一下修改目標">
    <div class="row between"><span class="h-s">本週跑步 <span class="mono">${n} / ${goal}</span> 次</span><span class="small ${ok ? 'kicker ok' : 'sub'}">${ok ? '✓ 本週達標' : `還差 ${goal - n} 次・剩 ${left} 天`}</span></div>
    <div class="goal-bar ${ok ? 'ok' : ''}">${Array.from({ length: goal }, (_, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}</div></button>`;
}
/** 某一天的跑步清單＋新增按鈕（今日、完成摘要、紀錄共用） */
function runCard(date) {
  return `<div class="card p0 list">${runsOn(date).map((r) => runRow(r)).join('')}
    <button class="item accent" style="font-weight:700" data-a="runSheet" data-t="${startOfDay(date).getTime()}">＋ 記錄跑步</button></div>`;
}
/** 讀取跑步表單；空白的數字當成 0，看不懂的是 NaN */
function readRunForm() {
  const f = $('#run-form').elements;
  const n = (k) => { const v = f[k].value.trim().replace(',', '.'); return v ? Number(v) : 0; };
  return { sec: Math.round(n('min') * 60 + n('sec')), km: n('km'), incline: n('incline'), kcal: Math.round(n('kcal')), date: f.date.value, note: f.note.value.trim() };
}
const dateInputValue = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/** 日期欄位轉成紀錄時間：同一天保留原本的時間，今天用現在，補登過去的日子記在中午；沒填或是未來就回傳 0 */
function startFrom(value, old) {
  const [y, mo, da] = value.split('-').map(Number); const now = new Date();
  const day = new Date(y, mo - 1, da, 12);
  if (!value || startOfDay(day) > now) return 0;
  return old && sameDay(old.start, day) ? old.start : sameDay(day, now) ? now.getTime() : day.getTime();
}

// ---------- 身體數據 ----------
// 欄位 → [名稱, 單位, 最小, 最大]；體重存公斤，顯示單位和訓練重量分開，記在 S.units.body，預設 kg
const BODY = {
  kg: ['體重', '', 20, 400], fat: ['體脂', '%', 2, 70],
  waist: ['腰圍', 'cm', 30, 250], hip: ['臀圍', 'cm', 30, 250], chest: ['胸圍', 'cm', 30, 250], arm: ['臂圍', 'cm', 10, 100], thigh: ['大腿圍', 'cm', 20, 150]
};
const bodyUnit = (k) => (k === 'kg' ? S.units.body || 'kg' : BODY[k][1]);
const bodyNum = (k, v) => String(+(k === 'kg' ? disp(v, bodyUnit(k)) : v).toFixed(2));
const bodyText = (k, v) => `${bodyNum(k, v)} ${bodyUnit(k)}`;
const bodyUnitBtn = () => { const u = bodyUnit('kg'); return `<button type="button" class="unit-btn" style="display:inline-flex" data-a="swapBodyUnit" aria-label="體重單位：${u}，點一下換成 ${u === 'kg' ? 'lb' : 'kg'}">${u}${ICON.swap}</button>`; };
const bodyKeys = () => Object.keys(BODY).filter((k) => S.body.some((r) => r[k] > 0));
const lastBody = (k) => S.body.find((r) => r[k] > 0)?.[k];
const addBodyBtn = '<button class="item accent" style="font-weight:700" data-a="bodySheet">＋ 記錄身體數據</button>';

// ---------- Apple 健康（只有 App 有，見 ios/Sources/TodayWorkout/Health.swift） ----------
const health = (op, data) => { if (NATIVE && S.settings.health) NATIVE.postMessage({ type: 'health', op, ...data }); };
const healthSession = (s) => health('save', { id: s.id, kind: 'strength', name: s.title, start: s.start, end: s.end });
/** 跑步存的是記錄當下的時間，所以往回推跑了多久 */
const healthRun = (r) => health('save', { id: r.id, kind: 'run', name: RUN_TYPES[r.type] || '跑步', start: r.start - r.sec * 1000, end: r.start, km: r.km, indoor: r.type === 'treadmill' });
const healthSync = () => health('sync', { anchor: S.healthAnchor });
/** 把「健康」的體重併進身體數據：一天一筆、取當天最後一次；自己填的體重不覆蓋 */
function mergeWeights(list) {
  const days = new Set();
  for (const { t, kg } of list) {
    if (!(kg >= BODY.kg[2] && kg <= BODY.kg[3])) continue;
    const day = S.body.find((r) => sameDay(r.start, t));
    if (!day) { S.body.push({ id: uid(), start: t, kg, hk: true, note: '' }); days.add(+startOfDay(t)); }
    else if (!day.kg || day.hk) { Object.assign(day, { kg, hk: true }); days.add(+startOfDay(t)); }
  }
  S.body.sort((a, b) => b.start - a.start);
  return days.size;
}
/** 把「健康」裡其他來源的跑步（例如跑步機感應）加進跑步紀錄，回傳新增幾筆 */
function mergeRuns(list) {
  let n = 0;
  for (const { id, end, sec, km, kcal, indoor } of list) {
    const cal = kcal > 0 && kcal <= MAX_KCAL ? Math.round(kcal) : 0;
    const had = S.runs.find((r) => r.hk === id); if (had && cal) had.kcal ||= cal; // 以前帶入時還沒有大卡
    if (!(sec > 0 && sec < 86400) || S.healthSkip.includes(id) || had) continue;
    // 同一次跑步可能有兩個 App 都寫進「健康」，時間重疊就只留一筆
    if (S.runs.some((r) => r.hk && r.start > end - sec * 1000 && r.start - r.sec * 1000 < end)) { S.healthSkip.push(id); continue; }
    const dist = km > 0 && km <= 300 ? Math.round(km * 100) / 100 : 0;
    // 已經手動記過：同一天、時間和距離差不到一成，就當成同一次，保留手動那筆
    const near = (a, b) => Math.abs(a - b) <= Math.max(a, b) * 0.1;
    const own = S.runs.find((r) => !r.hk && sameDay(r.start, end) && near(r.sec, sec) && (!r.km || !dist || near(r.km, dist)));
    if (own) { own.hk = id; own.km ||= dist; own.kcal ||= cal; continue; }
    S.runs.push({ id: uid(), type: indoor ? 'treadmill' : 'outdoor', start: end, sec, km: dist, incline: 0, kcal: cal, note: '', hk: id }); n++;
  }
  S.runs.sort((a, b) => b.start - a.start);
  return n;
}
// ---------- 自動備份（只有 App 有，見 ios/Sources/TodayWorkout/AutoBackup.swift） ----------
const autoBackup = (op) => NATIVE?.postMessage({ type: 'autoBackup', op });
/** 收到 { folder, last, failed }；沒開自動備份就沒有 folder */
window.nativeAutoBackup = (status) => {
  const changed = JSON.stringify(ui.auto) !== JSON.stringify(status); ui.auto = status;
  if (changed && ['today', 'me'].includes(route().name)) render();
  if (ui.autoAsked) toast(status.failed ? '自動備份失敗，請重新選資料夾' : status.last ? `已備份到「${status.folder}」` : '有紀錄之後就會自動備份');
  ui.autoAsked = false;
};
window.nativeHealth = ({ error, anchor, canWrite, weights, runs }) => {
  const asked = ui.healthAsked; ui.healthAsked = false;
  const how = '請到「設定 → 隱私權與安全性 → 健康」允許';
  if (error) { toast(error === 'denied' ? `沒有寫入 Apple 健康，${how}` : 'Apple 健康同步失敗'); return; }
  const before = JSON.stringify(S.runs);
  const days = mergeWeights(weights); const ran = mergeRuns(runs); S.healthAnchor = anchor; save();
  const got = [ran && `${ran} 筆跑步`, days && `${days} 天的體重`].filter(Boolean).join('、');
  if ((got || before !== JSON.stringify(S.runs)) && ['today', 'history', 'runs', 'body'].includes(route().name)) render(); // 其他畫面不重畫，避免打斷輸入
  if (asked && !canWrite) toast(`還不能寫入訓練，${how}`);
  else if (asked || got) toast(got ? `已從 Apple 健康帶入 ${got}` : '已連接 Apple 健康');
};

// ============================================================
// 畫面狀態（不存檔）
// ============================================================
const ui = {
  plansSeg: 'mine', recDays: null, menuFilter: '全部', libFilter: '全部', libSearch: '', histMonth: new Date(), histSel: null, chartEx: null, chartMode: 'top', bodyKey: 'kg',
  ob: null, picker: null, sheet: null, lastRoute: ''
};

// ============================================================
// 圖示
// ============================================================
const ico = (d) => `<svg class="i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const ICON = {
  flame: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12.6 2.2c.4 3.4 3 5.3 4.4 7.4A7 7 0 1 1 5 14c0-2.8 1.5-4.7 3-6 .1 1.9.9 3.3 2.1 4 .2-3.6 1.2-6.6 2.5-9.8z"/></svg>',
  list: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="4" y="3" width="16" height="18" rx="3"/><path d="M8 8h8M8 12h8M8 16h5"/></svg>',
  cal: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/></svg>',
  me: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9.5"/><circle cx="12" cy="10" r="3.2"/><path d="M6.2 18.5c1.4-2.3 3.4-3.4 5.8-3.4s4.4 1.1 5.8 3.4"/></svg>',
  swap: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9h13l-3-3M20 15H7l3 3"/></svg>',
  check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
  star: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.8L12 16.8l-5.2 2.8 1-5.8-4.3-4.1 5.9-.8z"/></svg>',
  starFill: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.8L12 16.8l-5.2 2.8 1-5.8-4.3-4.1 5.9-.8z"/></svg>',
  more: '<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/></svg>',
  chev: '<svg width="8" height="14" viewBox="0 0 8 14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M1 1l6 6-6 6"/></svg>',
  back: '<svg width="11" height="19" viewBox="0 0 11 19" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M9.5 1.5l-8 8 8 8"/></svg>',
  grip: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M5 8h14M5 12h14M5 16h14"/></svg>',
  trash: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/></svg>',
  barbell: ico('<path d="M3 12h18M6 7v10M18 7v10M3 9.5v5M21 9.5v5"/>'),
  dumbbell: ico('<path d="M8 12h8M5.5 8v8M18.5 8v8M3 10v4M21 10v4"/>'),
  machine: ico('<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1"/>'),
  cable: ico('<circle cx="12" cy="8" r="3"/><path d="M9 8H6v12M15 8h3v6"/>'),
  body: ico('<circle cx="12" cy="5" r="2"/><path d="M12 7v6M7 10l5 1 5-1M9 21l3-8 3 8"/>'),
  run: ico('<circle cx="15" cy="4.5" r="2"/><path d="M6 10l3-3 4 1-2.5 5 3.5 3v5M10.5 13L8.5 17H4M13 8l2 3h4"/>'),
  help: ico('<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.3-1 .9-1 1.7M12 17h.01"/>'),
  trophy: ico('<path d="M8 4h8v5a4 4 0 0 1-8 0V4zM8 6H4v1a3 3 0 0 0 4 3M16 6h4v1a3 3 0 0 1-4 3M12 13v4M8 21h8M10 17h4"/>'),
  sprout: ico('<path d="M12 20v-8M12 12c0-4 3-6 7-6 0 4-3 6-7 6zM12 14c0-3-2-5-6-5 0 3 2 5 6 5z"/>'),
  trend: ico('<path d="M3 17l6-6 4 4 8-8M15 7h6v6"/>'),
  book: ico('<path d="M4 5a2 2 0 0 1 2-2h12v16H6a2 2 0 0 0-2 2zM4 21V5"/>'),
  share: '<svg width="16" height="20" viewBox="0 0 16 20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:-3px"><path d="M8 13V1M4 5l4-4 4 4M3 8H1v11h14V8h-2"/></svg>'
};

// ============================================================
// 路由
// ============================================================
function route() {
  const raw = location.hash.replace(/^#\/?/, '');
  const [name = '', ...params] = raw.split('/').map(decodeURIComponent);
  return { name: name || 'today', params };
}
function go(path) { location.hash = '#/' + path; }

const toLibrary = () => (route().name === 'library' ? render() : go('library'));

function render() {
  if (!S.settings.onboarded && route().name !== 'onboarding') { ui.ob = null; go('onboarding'); return; }
  const r = route();
  const tabRoutes = { today: 'today', plans: 'plans', menus: 'plans', menu: 'plans', library: 'plans', day: 'plans', item: 'plans', ex: null, 'custom-new': null, history: 'history', session: 'history', prs: 'history', runs: 'history', body: 'history', me: 'me' };
  const fullscreen = ['workout', 'summary', 'onboarding'].includes(r.name);
  document.body.classList.toggle('no-tabs', fullscreen);
  const views = {
    today: vToday, plans: vPlans, menus: vMenus, menu: vMenuPreset, day: vDayEditor, item: vItemEditor, library: vLibrary, ex: vExercise, 'custom-new': vCustomForm,
    history: vHistory, session: vSession, prs: vPRList, runs: vRunList, body: vBody, me: vMe, onboarding: vOnboarding, workout: vWorkout, summary: vSummary
  };
  const fn = views[r.name] || vToday;
  let html;
  try { html = fn(...r.params); }
  catch (e) { console.error(e); html = `<div class="empty">畫面發生錯誤：${esc(e.message)}<br><button class="link" data-a="go" data-to="today">回到首頁</button></div>`; }
  if (html === null) return; // 該畫面自己轉址了
  const chipX = ui.lastRoute === location.hash ? $('#view .chips.scroll')?.scrollLeft : null;
  $('#view').innerHTML = html;
  // 橫向分類列：同一頁重畫時停在原本捲到的位置，換頁進來時讓選中的那顆露出來
  const row = $('#view .chips.scroll'); const on = row?.querySelector('[aria-pressed="true"]');
  if (on) row.scrollLeft = chipX ?? on.offsetLeft - row.offsetLeft - (row.clientWidth - on.offsetWidth) / 2;
  const tab = tabRoutes[r.name] ?? (ui.lastTab || 'today');
  if (tabRoutes[r.name]) ui.lastTab = tab;
  renderTabbar(tab);
  const key = location.hash;
  if (ui.lastRoute !== key) { window.scrollTo(0, 0); ui.lastRoute = key; }
  if (r.name === 'workout') tick();
}

function renderTabbar(active) {
  const tabs = [['today', '今日', ICON.flame], ['plans', '菜單', ICON.list], ['history', '紀錄', ICON.cal], ['me', '我的', ICON.me]];
  $('#tabbar').innerHTML = `<div class="tabs">${tabs.map(([k, t, i]) =>
    `<button class="tab" data-a="go" data-to="${k}" ${active === k ? 'aria-current="page"' : ''}>${i}<span>${t}</span></button>`).join('')}</div>`;
}

function topbar({ left = '', title = '', right = '' }) {
  return `<div class="topbar"><div class="side">${left}</div><div class="title">${title}</div><div class="side right">${right}</div></div>`;
}
const backBtn = (to, label = '返回') => `<button class="navbtn" data-a="go" data-to="${esc(to)}">${ICON.back}<span>${esc(label)}</span></button>`;

// ============================================================
// 畫面：今日
// ============================================================
function vToday() {
  const res = resolveToday();
  const streak = streakWeeks();
  let h = `<div class="hero-head"><div><div class="date">${Fmt.dayHeader(new Date())}</div><h1>今天練什麼</h1></div>
    <div class="row" style="gap:6px">${streak > 0 ? `<span class="pill">${ICON.flame} 連續 ${streak} 週</span>` : ''}
    <button class="icon-btn" data-a="todayMenu" aria-label="今日選項">${ICON.more}</button></div></div>`;

  if (S.draft) {
    h += `<div class="banner"><div class="grow"><b>訓練進行中：${esc(S.draft.title)}</b>已完成 ${draftDone(S.draft)} / ${draftTotal(S.draft)} 組</div>
      <button class="btn inline" data-a="go" data-to="workout">繼續</button></div>`;
  } else if (ui.auto?.failed) {
    h += `<div class="banner" style="align-items:center"><div class="grow"><b>自動備份失敗</b>沒辦法存到「${esc(ui.auto.folder || '備份資料夾')}」，請重新選一次資料夾。</div>
      <button class="btn inline" data-a="chooseBackup">選資料夾</button></div>`;
  } else if (backupDue()) {
    h += `<div class="banner" style="align-items:center"><div class="grow"><b>${S.lastBackup ? `已經 ${backupDue()} 天沒有備份` : '還沒有備份過紀錄'}</b>${NATIVE ? '刪除 App' : '清除瀏覽器資料'}或遺失手機，紀錄就會不見。</div>
      <button class="btn inline" data-a="${NATIVE ? 'chooseBackup' : 'exportBackup'}">${NATIVE ? '自動備份' : '備份'}</button>
      <button class="icon-btn" data-a="snoozeBackup" aria-label="3 天後再提醒">✕</button></div>`;
  }

  if (res.type === 'train') {
    const d = res.day; const t = getToday();
    const live = S.draft?.dayId === d.id; // 這天正在練：改的是進行中的訓練
    const items = live ? S.draft.exercises.map((e) => ({ ex: e.exId, sets: e.sets.length })) : d.items.map((it) => ({ ex: t.swaps[it.id] || it.ex, sets: it.sets }));
    h += `<div class="card hl p20 stack"><div class="row"><div class="grow stack">
      <div class="kicker">今天練 · ${dayIndexText(d)} · ${esc(d.parts)}</div>
      <h2 class="h-xl">${esc(d.name)}</h2>
      <div class="foot">${d.items.length} 個動作 · ${daySets(d)} 組 · 約 ${dayMinutes(d)} 分鐘 · 來自「${res.routine.source === 'auto' ? 'App 推薦' : '我的課表'}」</div></div>${muscleThumb(items, 'height:120px')}</div>
      <button class="btn mt8" data-a="startWorkout" data-day="${d.id}">▶︎ 開始訓練</button></div>`;
    h += weekStrip();
    h += `<div class="section-title"><h2>今日動作</h2><span class="small sub">${live ? '訓練中也可以更動' : '可換動作、拖曳排序'}</span></div>`;
    h += live ? draftList() : `<div class="card p0 list">${todayItems(d).map((it, i) => {
      const ex = exById(t.swaps[it.id] || it.ex);
      const last = ex ? lastSets(ex) : [];
      const lastText = last.length ? (last.some((r) => r.kg > 0) ? wText(Math.max(...last.map((r) => r.kg)), unitOf(ex.id)) : `${Math.max(...last.map((r) => r.reps))} 下`) : '—';
      return `<div class="item drow" style="padding-right:4px"><span class="num-dot">${i + 1}</span>
        <button class="grow" style="text-align:left" data-a="exSheet" data-id="${ex ? esc(ex.id) : ''}">
          <div class="name">${esc(ex?.name || '（動作已刪除）')} ${t.swaps[it.id] ? '<span class="badge">已換</span>' : ''}</div>
          <div class="meta">${planText(it)} · 上次 ${lastText}</div></button>
        <div class="row" style="gap:0"><button class="icon-btn" data-a="swapSheet" data-item="${it.id}" aria-label="換一個動作">${ICON.swap}</button>
        ${d.items.length > 1 ? dragHandle('moveToday', i, ex?.name || '動作') : ''}</div></div>`;
    }).join('') || '<div class="empty">這天的菜單沒有動作，請到「菜單」加入。</div>'}</div>`;
  } else if (res.type === 'rest') {
    const t = getToday();
    h += `<div class="card p20 stack"><h2 class="h-l">${t.skipped ? '今天跳過' : '今天是休息日'}</h2>
      ${res.next ? `<div class="sub">下一次：${esc(res.next.name)}（${esc(res.next.parts)}）</div>` : ''}
      <button class="btn mt8" data-a="forceTrain">還是想練，開始下一天</button></div>` + weekStrip();
  } else if (res.type === 'done') {
    const s = res.session;
    h += `<div class="card p20 stack"><div class="kicker ok">✓ 今天已完成</div><h2 class="h-l">${esc(s.title)}</h2>
      <div class="foot">${[Fmt.minutes(s.end - s.start), `${doneSets(s).length} 組`, `總量 ${Fmt.grouped(disp(volumeKg(s)))} ${unit()}`, kcalText([s])].filter(Boolean).join(' · ')}</div>
      ${res.next ? `<div class="sub">下一次：${esc(res.next.name)}</div>` : ''}
      <button class="btn secondary mt8" data-a="forceTrain">再加練一次</button></div>` + weekStrip();
  } else {
    h += `<div class="card p20 stack"><h2 class="h-m">還沒有課表</h2>
      <div class="sub">到「菜單」分頁建立自己的菜單，或使用 App 推薦的課表。</div>
      <button class="btn" data-a="autoPlan">幫我自動安排</button></div>`;
  }
  h += `<div class="section-title"><h2>有氧・跑步</h2></div>${runGoalCard()}${runCard(new Date())}`;
  h += kcalStats('今天消耗', S.sessions.filter((s) => sameDay(s.start, new Date())), runsOn(new Date()));
  // 安裝提示：練過一次之後才出現，放在最底，不擋住「開始訓練」
  if (!isStandalone() && !S.settings.hideInstallTip && S.sessions.length) {
    h += `<div class="banner"><div class="grow"><b>加到主畫面，用起來像 App</b>在 Safari 點下方的 ${ICON.share}「分享」→「加入主畫面」。</div>
      <button class="icon-btn" data-a="hideTip" aria-label="關閉提示">✕</button></div>`;
  }
  return h;
}

/** 主畫面小工具的內容（ios/Sources/RestShared/TodayMenu.swift）：今天起 14 天，沒打開 App 也能換到隔天 */
function widgetDays() {
  const today = startOfDay(new Date());
  return Array.from({ length: 14 }, (_, i) => {
    const date = addDays(today, i); const res = resolveToday(date);
    const out = { t: +date, kicker: '今天練什麼', title: '還沒有課表', sub: '打開 App 建立菜單', foot: '', done: false, items: [] };
    if (!i && S.draft) {
      return { ...out, kicker: '訓練中', title: S.draft.title, sub: '打開 App 繼續', foot: `${S.draft.exercises.length} 個動作 · ${draftTotal(S.draft)} 組`,
        items: S.draft.exercises.map((e) => ({ name: e.name, sets: e.sets.length })) };
    }
    const next = res.next ? `下一次：${res.next.name}` : '';
    if (res.type === 'done') return { ...out, kicker: '✓ 今天已完成', title: res.session.title, sub: next, done: true };
    if (res.type === 'rest') return { ...out, kicker: '今天休息', title: !i && getToday().skipped ? '今天跳過' : '休息日', sub: next };
    if (res.type !== 'train') return out;
    const d = res.day; const swaps = i ? {} : getToday().swaps;
    return { ...out, kicker: '今天練', title: d.name, sub: d.parts, foot: `${d.items.length} 個動作 · 約 ${dayMinutes(d)} 分鐘`,
      items: (i ? d.items : todayItems(d)).map((it) => ({ name: exById(swaps[it.id] || it.ex)?.name || '動作', sets: it.sets })) };
  });
}
function weekStrip() {
  const start = startOfWeek(new Date()); const today = startOfDay(new Date());
  let h = '<div class="week">';
  for (let i = 0; i < 7; i++) {
    const d = addDays(start, i);
    const trained = S.sessions.some((s) => sameDay(s.start, d));
    const isToday = sameDay(d, today);
    const ran = runsOn(d).length > 0;
    const cls = (trained ? `done${isToday && ui.stampToday ? ' pop' : ''}` : isToday ? 'today' : '') + (ran ? ' ran' : '');
    const txt = trained ? '✓' : isToday ? '今' : d < today ? '–' : '';
    h += `<div class="d" aria-label="星期${WD[i]}${trained ? '，有訓練' : ''}${ran ? '，有跑步' : ''}"><span>${WD[i]}</span><span class="dot ${cls}">${txt}</span></div>`;
  }
  ui.stampToday = false;
  return h + '</div>';
}

// ============================================================
// 畫面：訓練中
// ============================================================
const draftTotal = (d) => d.exercises.reduce((a, e) => a + e.sets.length, 0);
const draftDone = (d) => d.exercises.reduce((a, e) => a + e.sets.filter((s) => s.done).length, 0);
const exComplete = (e) => e.sets.length > 0 && e.sets.every((s) => s.done);

// 第一次練某個動作時的保守起始重量（kg）：只是起點，畫面上會提醒使用者依自己狀況調整
const STARTER_KG = { 槓鈴: 20, 啞鈴: 6, 機械: 20, 繩索: 10 };
const starterW = (ex, u) => { const kg = STARTER_KG[ex?.equipment] ?? 0; return u === 'kg' ? kg : Math.round(disp(kg, u) / 5) * 5; };
const lastText = (r, u) => (r ? `${num(disp(r.kg, u))} × ${r.reps}` : '—');
/** 進行中訓練的單位與實際公斤數；s.kg 是換算前的原始公斤，避免 kg ↔ lb 來回換算出現誤差 */
const exUnit = (d, ex) => ex.unit || d.unit;
const setKg = (s, u) => s.kg ?? toKg(+s.w || 0, u);
/** 換單位：自己輸入的數字不變只改單位；自動帶入和已完成的組換算 */
function switchUnit(ex, from, to) {
  const e = exById(ex.exId) || {}; const last = lastSets({ id: ex.exId, name: ex.name });
  const sug = ex.sug != null ? suggestW(e, last, last.length, ex.max, to) : null;
  ex.sets.forEach((s, i) => {
    s.last = lastText(last[i], to);
    if (!s.done && s.typed) { delete s.kg; return; }
    if (!s.done && ex.sug != null && +s.w === ex.sug) { s.w = sug; delete s.kg; return; }
    if (!s.done && ex.starter) { s.w = starterW(e, to); delete s.kg; return; }
    s.kg = setKg(s, from); s.w = disp(s.kg, to);
  });
  ex.sug = sug; ex.unit = to;
}

/** 把一個動作排進訓練；it 提供組數、次數區間和休息秒數 */
function draftEx(ex, it) {
  const u = unitOf(ex.id); const last = lastSets(ex);
  const sug = S.settings.autoProgress ? suggestW(ex, last, it.sets, it.max, u) : null;
  const sets = [];
  for (let i = 0; i < Math.max(1, it.sets); i++) {
    const prev = last[i] || last[last.length - 1];
    const w = sug ?? (prev ? disp(prev.kg, u) : starterW(ex, u));
    const reps = sug != null ? it.min : (prev?.reps ?? it.min);
    sets.push({ w, ...(sug == null && prev ? { kg: prev.kg } : {}), r: reps, done: false, last: lastText(last[i], u) });
  }
  return { exId: ex.id, name: ex.name, partsLine: partsLine(ex), min: it.min, max: it.max, rest: it.rest, sets, note: '', unit: u, sug, lastCount: last.length, starter: !last.length && (STARTER_KG[ex.equipment] ?? 0) > 0 };
}
/** 進行中訓練的動作清單，今日頁和訓練畫面共用 */
function draftList() {
  const exs = S.draft.exercises;
  return `<div class="card p0 list">${exs.map((e, i) => `<div class="item drow" style="padding-right:4px"><span class="num-dot">${exComplete(e) ? '✓' : i + 1}</span>
    <button class="grow" style="text-align:left" data-a="goEx" data-i="${i}"><div class="name">${esc(e.name)}</div><div class="meta">${e.sets.filter((s) => s.done).length} / ${e.sets.length} 組</div></button>
    <div class="row" style="gap:0">${exComplete(e) ? '' : `<button class="icon-btn" data-a="swapSheet" data-i="${i}" aria-label="把${esc(e.name)}換成別的動作">${ICON.swap}</button>`}
    ${exs.length > 1 ? `<button class="icon-btn" data-a="removeEx" data-i="${i}" aria-label="移除${esc(e.name)}">${ICON.trash}</button>${dragHandle('moveEx', i, e.name)}` : ''}</div></div>`).join('')}
    <button class="item accent" style="font-weight:700" data-a="pickerOpen" data-mode="add" data-live="1">＋ 加入動作</button></div>`;
}

function makeDraft(day, routine) {
  const t = getToday();
  const exercises = todayItems(day).map((it) => { const ex = exById(t.swaps[it.id] || it.ex); return ex && draftEx(ex, it); }).filter(Boolean);
  return { id: uid(), title: day.name, parts: day.parts, routineId: routine?.id, routineName: routine?.name || '', dayId: day.id, unit: unit(), start: Date.now(), exercises, cur: 0, restEnd: null, restTotal: 90 };
}

function vWorkout() {
  const d = S.draft;
  if (!d) { go('today'); return null; }
  const head = topbar({
    left: `<button class="navbtn" data-a="workoutExit" aria-label="離開訓練">✕</button>`,
    title: `<div>${esc(d.title)}</div><div class="small sub mono" id="elapsed">${Fmt.clock((Date.now() - d.start) / 1000)}</div>`
  });
  if (!d.exercises.length) {
    return head + `<div class="empty">這天的菜單沒有動作<br>請到「菜單」分頁加入動作。</div><button class="btn secondary" data-a="discardWorkout">離開</button>`;
  }
  const idx = clamp(d.cur, 0, d.exercises.length - 1);
  const ex = d.exercises[idx];
  const repText = ex.min === ex.max ? ex.min : `${ex.min}–${ex.max}`;
  let h = head + `<div style="margin:8px 0 14px">
    <button class="kicker" data-a="exerciseList" style="min-height:32px">動作 ${idx + 1} / ${d.exercises.length} · ${ex.sets.length} 組 × ${repText} 下 ▾</button>
    <h1 class="h-xl">${esc(ex.name)}</h1>
    <div class="sub">${esc(ex.partsLine)} · <button class="accent" data-a="exSheet" data-id="${esc(ex.exId)}">看動作說明</button>${exComplete(ex) ? '' : ` · <button class="accent" data-a="swapSheet" data-i="${idx}">換動作</button>`}</div></div>`;

  h += `<div id="rest-slot">${restCard()}</div>`;

  if (ex.starter) {
    h += `<div class="suggest"><span>${ICON.sprout}</span><div>第一次練這個動作，先放了保守的起始重量，請依自己的狀況調整，從輕開始。</div></div>`;
  }
  h += `<div class="card" style="padding:12px"><div class="sets-head"><span>組</span><span>上次</span><button class="unit-btn" data-a="swapUnit" aria-label="重量單位：${exUnit(d, ex)}，點一下換成 ${exUnit(d, ex) === 'kg' ? 'lb' : 'kg'}">重量 ${exUnit(d, ex)}${ICON.swap}</button><span>次數</span><span>完成</span></div>`;
  ex.sets.forEach((s, j) => {
    h += `<div class="set-row ${s.done ? 'done' : ''} ${ui.pop === `${idx}:${j}` ? 'pop' : ''}"><span class="n">${j + 1}</span><span class="last">${esc(s.last)}</span>
      <input inputmode="decimal" enterkeyhint="done" value="${s.w || s.w === 0 ? num(+s.w) : ''}" placeholder="0" data-in="setW" data-j="${j}" aria-label="第 ${j + 1} 組重量">
      <input inputmode="numeric" pattern="[0-9]*" enterkeyhint="done" value="${s.r ?? ''}" placeholder="0" data-in="setR" data-j="${j}" aria-label="第 ${j + 1} 組次數">
      <button class="check" data-a="toggleSet" data-j="${j}" aria-label="${s.done ? `第 ${j + 1} 組已完成` : `完成第 ${j + 1} 組`}">${ICON.check}</button></div>`;
  });
  h += `<div class="btn-row mt12"><button class="btn secondary small" data-a="addSet">＋ 一組</button>
    <button class="btn secondary small" data-a="removeSet" ${ex.sets.length <= 1 ? 'disabled' : ''}>－ 一組</button>
    <button class="btn secondary small" data-a="noteSheet">${ex.note ? '改備註' : '加備註'}</button></div>
    ${ex.note ? `<div class="foot mt8">備註：${esc(ex.note)}</div>` : ''}</div>`;

  if (ex.sug != null) {
    h += `<div class="suggest"><span>${ICON.trend}</span><div>上次 ${ex.lastCount} 組都做到 ${ex.max} 下（區間上限），這次建議加重到 <b class="accent">${num(ex.sug)} ${exUnit(d, ex)}</b>。</div></div>`;
  }

  if (idx + 1 < d.exercises.length) {
    const n = d.exercises[idx + 1];
    h += `<div class="card row"><div class="grow"><div class="small sub">下一個動作</div><div class="h-s">${esc(n.name)} · ${n.sets.length} 組</div></div>
      ${idx > 0 ? `<button class="btn secondary inline" data-a="goEx" data-i="${idx - 1}">上一個</button>` : ''}
      <button class="btn inline" data-a="goEx" data-i="${idx + 1}">下一個</button></div>
      <button class="btn secondary" data-a="workoutFinish">提早結束訓練</button>`;
  } else {
    h += `${idx > 0 ? `<button class="btn secondary" data-a="goEx" data-i="${idx - 1}">回到上一個動作</button><div class="mt8"></div>` : ''}
      <button class="btn" data-a="workoutFinish">完成訓練</button>`;
  }
  ui.pop = null;
  return h;
}

function restCard() {
  const d = S.draft;
  if (!d || !d.restEnd) return '';
  const remain = Math.max(0, Math.ceil((d.restEnd - Date.now()) / 1000));
  const p = d.restTotal > 0 ? remain / d.restTotal : 0;
  const C = 2 * Math.PI * 24;
  return `<div class="card hl rest" style="padding:14px">
    <svg class="ring" viewBox="0 0 54 54"><circle cx="27" cy="27" r="24" style="stroke:var(--line)"/>
      <circle id="ring-p" cx="27" cy="27" r="24" style="stroke:var(--accent)" stroke-linecap="round" stroke-dasharray="${C}" stroke-dashoffset="${C * (1 - p)}" transform="rotate(-90 27 27)"/></svg>
    <div><div class="small sub">組間休息</div><div class="clock" id="rest-clock">${Fmt.clock(remain)}</div></div>
    <div class="rest-btns"><button data-a="restAdj" data-d="-15">−15</button><button data-a="restAdj" data-d="15">+15</button><button data-a="restStop">跳過</button></div></div>`;
}

// 每 0.5 秒更新計時（只改數字，不重畫整頁，避免輸入框失焦）
function tick() {
  const d = S.draft;
  if (!d || route().name !== 'workout') return;
  const el = $('#elapsed'); if (el) el.textContent = Fmt.clock((Date.now() - d.start) / 1000);
  if (d.restEnd) {
    if (Date.now() >= d.restEnd) {
      d.restEnd = null; save();
      $('#rest-slot').innerHTML = '';
      restDone();
      return;
    }
    const slot = $('#rest-slot');
    if (slot && !slot.firstElementChild) slot.innerHTML = restCard();
    const remain = Math.max(0, Math.ceil((d.restEnd - Date.now()) / 1000));
    const c = $('#rest-clock'); if (c) c.textContent = Fmt.clock(remain);
    const ring = $('#ring-p');
    if (ring) { const C = 2 * Math.PI * 24; ring.setAttribute('stroke-dashoffset', C * (1 - (d.restTotal > 0 ? remain / d.restTotal : 0))); }
  }
}
setInterval(tick, 500);

// 休息結束提示：嗶聲（＋支援的手機會震動）
let actx = null;
function unlockAudio() {
  try {
    if (!actx) { const C = window.AudioContext || window.webkitAudioContext; if (C) actx = new C(); }
    if (actx && actx.state === 'suspended') actx.resume();
  } catch (e) { /* 不支援就算了 */ }
}
function beep() {
  if (!actx) return;
  try {
    const t0 = actx.currentTime;
    [0, 0.25, 0.5].forEach((dt, i) => {
      const o = actx.createOscillator(); const g = actx.createGain();
      o.type = 'sine'; o.frequency.value = i === 2 ? 1320 : 880;
      g.gain.setValueAtTime(0.0001, t0 + dt);
      g.gain.exponentialRampToValueAtTime(0.35, t0 + dt + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dt + 0.18);
      o.connect(g).connect(actx.destination); o.start(t0 + dt); o.stop(t0 + dt + 0.2);
    });
  } catch (e) { /* ignore */ }
}
function restDone() {
  if (S.settings.sound) { beep(); NATIVE?.postMessage({ type: 'haptic' }); try { navigator.vibrate?.([200, 100, 200]); } catch (e) { /* ignore */ } }
  toast('休息結束，準備下一組');
}

// 訓練中保持螢幕不熄滅（支援的瀏覽器才有效）
let wakeLock = null;
async function keepAwake(on) {
  try {
    if (on && 'wakeLock' in navigator && !wakeLock && document.visibilityState === 'visible') {
      wakeLock = await navigator.wakeLock.request('screen');
      wakeLock.addEventListener('release', () => { wakeLock = null; });
    } else if (!on && wakeLock) { await wakeLock.release(); wakeLock = null; }
  } catch (e) { wakeLock = null; }
}

function finishWorkout() {
  const d = S.draft; if (!d) return;
  const end = Date.now();
  const prs = [];
  for (const ex of d.exercises) {
    const best = bestOf(ex.sets.map((s) => ({ done: s.done, kg: setKg(s, exUnit(d, ex)), reps: Math.max(0, Math.round(+s.r || 0)) })));
    const prior = bestSet(ex.exId);
    if (best && prior && beats(best, prior)) prs.push({ exId: ex.exId, name: ex.name, kg: best.kg, reps: best.reps });
  }
  const session = {
    id: uid(), title: d.title, parts: d.parts, routineName: d.routineName, dayId: d.dayId, start: d.start, end, feeling: null,
    sets: d.exercises.flatMap((ex, ei) => ex.sets.map((s, si) => ({
      exId: ex.exId, name: ex.name, order: ei, idx: si, kg: setKg(s, exUnit(d, ex)), reps: Math.max(0, Math.round(+s.r || 0)), done: s.done, note: ex.note
    })))
  };
  S.sessions.unshift(session); healthSession(session);
  S.sessions.sort((a, b) => b.start - a.start);
  // 輪替：練完自動換下一天
  const r = S.routines.find((x) => x.id === d.routineId);
  if (r) { const i = r.days.findIndex((x) => x.id === d.dayId); if (i >= 0) r.next = (i + 1) % Math.max(1, r.days.length); }
  const t = getToday(); t.overrideDayId = null; t.forceTrain = false; t.swaps = {}; t.order = [];
  S.draft = null;
  S.lastSummary = { id: session.id, prs };
  ui.stampToday = true; // 回到今日頁時，今天的圓點蓋章一次
  save(); keepAwake(false);
  go('summary/' + session.id);
}

// ============================================================
// 畫面：完成摘要
// ============================================================
function vSummary(id) {
  const s = S.sessions.find((x) => x.id === id);
  if (!s) { go('today'); return null; }
  const prs = S.lastSummary?.id === id ? S.lastSummary.prs : [];
  let h = `<div style="padding-top:28px"><div class="trophy">${ICON.trophy}</div><h1 class="h-xl">訓練完成！</h1>
    <div class="sub">${esc(s.title)} · ${Fmt.monthDay(new Date(s.start))}</div></div>
    <div class="stats mt16${kcalText([s]) ? ' two' : ''}">
      <div class="stat"><div class="k">訓練時間</div><div class="v">${Fmt.minutes(s.end - s.start)}</div></div>
      <div class="stat"><div class="k">總訓練量</div><div class="v">${Fmt.grouped(disp(volumeKg(s)))} ${unit()}</div></div>
      <div class="stat"><div class="k">完成組數</div><div class="v">${doneSets(s).length} / ${s.sets.length}</div></div>${kcalText([s]) ? `
      <div class="stat"><div class="k">消耗</div><div class="v">${kcalText([s])}</div></div>` : ''}</div>`;
  if (prs.length) {
    h += `<div class="card hl stack"><div class="kicker">${ICON.trophy} 新的個人最佳紀錄</div>${prs.map((p) => `<div class="h-s">${esc(p.name)} ${setText(p)}</div>`).join('')}</div>`;
  }
  h += `<div class="card p0 list">${groups(s).map((g) => `<div class="item"><span class="grow">${esc(g.name)}</span><span class="sub mono small">${bestText(g.sets)}</span></div>`).join('')}</div>`;
  h += `<div class="section-title"><h2>重訓後有跑步嗎？</h2></div>${S.settings.runGoal ? runGoalCard() : ''}${runCard(new Date(s.start))}`;
  h += `<h2 class="h-s mt16">今天感覺如何？</h2><div class="chips mt8">${FEELINGS.map((f) =>
    `<button class="chip" data-a="feeling" data-id="${s.id}" data-v="${f}" aria-pressed="${s.feeling === f}">${f}</button>`).join('')}</div>
    <button class="btn mt16" data-a="go" data-to="today">儲存並回到首頁</button>`;
  return h;
}
function bestText(sets) {
  const b = bestOf(sets);
  return b ? setText(b) : '未完成';
}

// ============================================================
// 畫面：菜單
// ============================================================
function vPlans() {
  const mine = S.routines.find((r) => r.source === 'mine');
  let h = topbar({ title: '', right: `<button class="navbtn" data-a="go" data-to="library">${ICON.book} 動作庫</button>` });
  h += `<h1 class="big-title">菜單</h1>`;
  h += `<div class="seg" style="margin-bottom:14px">${[['mine', '我的課表'], ['auto', 'App 推薦']].map(([k, t]) =>
    `<button data-a="plansSeg" data-v="${k}" aria-pressed="${ui.plansSeg === k}">${t}</button>`).join('')}</div>`;
  if (ui.plansSeg !== 'mine') return h + recommendSection();
  if (!mine) return h + `<button class="btn" data-a="createMine">建立我的課表</button>`;
  h += routineSection(mine);
  h += `<button class="btn secondary" data-a="menuPicker">＋ 加一天</button>
    <p class="foot mt8">加一天不會動到原本的每一天。想換掉整組課表，到「App 推薦」挑一個組合。<button class="link" data-a="plansSeg" data-v="auto">前往 App 推薦</button></p>`;
  return h;
}
function routineSection(r) {
  const nd = nextDay(r);
  let h = `<div class="card stack"><div class="row between"><h2 class="h-s">${esc(r.name)}</h2>${r.active ? '<span class="badge">使用中</span>' : ''}</div>
    <div class="foot">${esc(r.subtitle)}</div>
    ${r.source === 'mine' && r.days.length > 1 && !usesWeekdays(r.days) ? '<button class="link" style="align-self:flex-start" data-a="orderSheet">調整順序</button>' : ''}
    ${r.active ? '' : `<button class="btn" data-a="activate" data-id="${r.id}">改用這份課表</button>`}</div>`;
  r.days.forEach((d, i) => {
    const isNext = r.active && nd?.id === d.id && !d.weekdays.length;
    h += `<button class="card ${isNext ? 'hl' : ''}" style="display:block;width:100%;text-align:left" data-a="go" data-to="day/${r.id}/${d.id}">
      <div class="row between"><span class="small sub">DAY ${i + 1} · ${esc(weekdayText(d))}</span>${isNext ? '<span class="badge">下一次</span>' : ''}</div>
      <div class="row mt8"><div class="grow"><div class="h-s">${esc(d.name)}</div><div class="foot">${esc(d.parts || '—')} · ${dayCountLine(d)} · 約 ${dayMinutes(d)} 分鐘</div>
      ${d.items.length ? `<div class="small sub mt8">${esc(dayPreview(d))}</div>` : ''}</div>${muscleThumb(d.items)}<span class="chev">${ICON.chev}</span></div></button>`;
  });
  if (!r.days.length) h += `<div class="empty">還沒有任何一天。按「加一天」開始安排。</div>`;
  return h;
}

// ---------- App 推薦：先選一週練幾天，再挑組合 ----------
function recommendSection() {
  const n = clamp(ui.recDays || S.settings.days || 4, 2, 6);
  const mine = S.routines.find((r) => r.source === 'mine');
  let h = `<div class="card stack"><h2 class="h-s">一週想練幾天？</h2>
    <div class="chips fill">${PROGRAM_DAYS.map((k) => `<button class="chip" data-a="recDays" data-n="${k}" aria-pressed="${n === k}">${k}</button>`).join('')}</div>
    <div class="foot">先選天數，再從下面挑一個組合，套用後「我的課表」就會換成這組。</div></div>`;
  h += `<div class="section-title"><h2>一週 ${n} 練的組合</h2></div>`;
  for (const c of combosFor(n)) {
    const inUse = mine?.program === n && mine.days.length === n && (mine.rec || 'builtin') === c.key;
    h += `<div class="card stack ${inUse ? 'hl' : ''}">
      <div class="row between"><h2 class="h-s">${esc(c.title)}</h2>${inUse ? '<span class="badge">使用中</span>' : ''}</div>
      <div class="foot">${esc(c.subtitle)}</div>
      <div class="combo-days">${c.days.map((d, i) => `<div class="small row"><div class="grow"><b>DAY ${i + 1}</b>　${esc(shortDayName(d.name))}<span class="sub">・${esc(d.parts)}・${d.items.length} 個動作${d.weekdays.length ? `・週${d.weekdays.map((w) => WD[w - 1]).join('、')}` : ''}</span></div>${muscleThumb(d.items, 'height:56px')}</div>`).join('')}</div>
      <button class="btn ${inUse ? 'secondary' : ''}" data-a="useCombo" data-key="${c.key}" data-n="${n}">${inUse ? '重新套用到我的課表' : '套用到我的課表'}</button></div>`;
  }
  h += `<div class="section-title"><h2>菜單庫</h2><span class="small sub">單日菜單</span></div>
    <button class="card row" style="width:100%;text-align:left" data-a="go" data-to="menus"><span class="ex-icon">${ICON.book}</span>
      <div class="grow"><div class="h-s">打開菜單庫</div><div class="foot">${presetMenus().length} 組預設・${libraryMenus().length} 組自建，例如腿日、推日、全身</div></div><span class="chev">${ICON.chev}</span></button>
    <button class="btn secondary" data-a="newMenu">＋ 自建單日菜單</button><div class="mt8"></div>`;
  return h;
}

// ---------- 菜單庫 ----------
const MENU_FILTERS = ['全部', ...MENU_TYPES, '自建', '預設'];
const menuMeta = (m) => `${esc(m.parts || '—')} · ${dayCountLine(m)} · 約 ${dayMinutes(m)} 分鐘`;
function menuRows(list, { pick = false } = {}) {
  const lib = libraryMenus().length ? S.routines.find((x) => x.source === 'library') : null;
  return list.map((m) => {
    const to = m.preset ? `menu/${m.id}` : `day/${lib?.id}/${m.id}`;
    const body = `<div class="name">${esc(m.name)} ${m.preset ? '' : '<span class="badge">自建</span>'}</div><div class="meta">${menuMeta(m)}</div>
      ${m.items.length ? `<div class="meta">${esc(dayPreview(m))}</div>` : ''}`;
    return pick
      ? `<button class="item" data-a="addMenu" data-id="${esc(m.id)}"><div class="grow">${body}</div>${muscleThumb(m.items)}<span class="accent" style="font-weight:700">選擇</span></button>`
      : `<div class="item"><button class="grow row" style="text-align:left" data-a="go" data-to="${esc(to)}"><div class="grow">${body}</div>${muscleThumb(m.items)}</button>
        <button class="icon-btn" data-a="addMenu" data-id="${esc(m.id)}" aria-label="加到我的課表" style="font-size:22px;font-weight:700">＋</button></div>`;
  }).join('');
}
function menuListHTML(f, opts) {
  const { mine, preset } = menusFiltered(f);
  let h = '';
  if (f === '全部' || f === '自建' || mine.length) {
    h += `<div class="group-label">自建（${mine.length}）</div>`;
    h += mine.length ? `<div class="card p0 list">${menuRows(mine, opts)}</div>`
      : `<div class="card foot">還沒有自建的單日菜單。按「＋ 自建」用動作庫組一份，或在我的課表某一天按「存到菜單庫」。</div>`;
  }
  if (preset.length) h += `<div class="group-label">預設（${preset.length}）</div><div class="card p0 list">${menuRows(preset, opts)}</div>`;
  if (!h) h = '<div class="empty">沒有符合的菜單</div>';
  return h;
}
const menuChips = (action) => `<div class="chips scroll">${MENU_FILTERS.map((f) =>
  `<button class="chip" data-a="${action}" data-v="${f}" aria-pressed="${(ui.menuFilter || '全部') === f}">${f}</button>`).join('')}</div>`;
function vMenus() {
  return topbar({ left: backBtn('plans', '菜單'), title: '菜單庫', right: `<button class="navbtn" data-a="newMenu">＋ 自建</button>` }) +
    `<p class="foot" style="margin:0 4px 10px">單日菜單可以直接加到我的課表（按右側 ＋）。想自己組合就按「自建」，用動作庫挑動作。</p>
    ${menuChips('menuFilter')}<div id="menu-list" class="mt8">${menuListHTML(ui.menuFilter || '全部')}</div>`;
}
function vMenuPreset(id) {
  const m = presetMenus().find((x) => x.id === id);
  if (!m) { go('menus'); return null; }
  return topbar({ left: backBtn('menus', '菜單庫'), title: '' }) +
    `<div class="kicker">預設單日菜單${m.type ? ' · ' + esc(m.type) : ''}</div><h1 class="h-xl">${esc(m.name)}</h1>
    <div class="foot" style="margin-bottom:16px">${menuMeta(m)}</div>${muscleCard(m.items)}
    <div class="card p0 list mt16">${m.items.map((it, i) => {
      const ex = exById(it.ex);
      return `<button class="item" data-a="exSheet" data-id="${esc(it.ex)}"><span class="num-dot">${i + 1}</span>
        <div class="grow" style="text-align:left"><div class="name">${esc(ex?.name || it.ex)}</div><div class="meta">${planText(it)} · 休息 ${it.rest} 秒</div></div></button>`;
    }).join('')}</div>
    <button class="btn mt16" data-a="addMenu" data-id="${esc(m.id)}">加到我的課表</button><div class="mt8"></div>
    <button class="btn secondary" data-a="copyPreset" data-id="${esc(m.id)}">複製成自建菜單再修改</button>`;
}
function openMenuPicker() {
  const r = mineRoutine(); const sug = r.days.length ? suggestMenus(r.days) : [];
  openSheet({
    title: '加一天', left: `<button class="navbtn" data-a="closeSheet">取消</button>`,
    body: `${sug.length ? `<div class="group-label" style="margin-top:0">建議</div><div class="card p0 list">${sug.map(({ m, gaps }) =>
      `<button class="item" data-a="addMenu" data-id="${esc(m.id)}"><div class="grow"><div class="name">${esc(shortDayName(m.name))}</div>
        <div class="meta">約 ${dayMinutes(m)} 分鐘 · 補強 ${esc(gaps.slice(0, 3).join('、'))}（目前一週不到 2 天）</div></div><span class="accent" style="font-weight:700">選擇</span></button>`).join('')}</div>` : ''}
      <button class="btn secondary" data-a="addDay" data-id="${r.id}">空白的一天，自己挑動作</button>
      <div class="group-label">菜單庫</div>${menuChips('menuPickFilter')}<div id="menu-pick-list" class="mt8">${menuListHTML('全部', { pick: true })}</div>`
  });
}
/** 課表順序清單；canMove(d) 決定哪幾列可以拖曳 */
const orderList = (days, action, canMove, newId) => `<div class="card p0 list">${days.map((d, i) => `<div class="item drow${d.id === newId ? ' new' : ''}"><span class="num-dot">${i + 1}</span>
  <div class="grow"><div class="name">${esc(shortDayName(d.name))} ${d.id === newId ? '<span class="badge">新</span>' : ''}</div><div class="meta">${d.weekdays.length ? `${esc(weekdayText(d))} · ` : ''}約 ${dayMinutes(d)} 分鐘</div></div>
  ${canMove(d) ? dragHandle(action, i, shortDayName(d.name)) : ''}</div>`).join('')}</div>`;
/** 加一天的預覽：ui.add = { day, pos }，按「加入」才真的寫進課表 */
function openAddPreview() {
  const { day, pos } = ui.add; const r = mineRoutine(); const byWeek = usesWeekdays(r.days);
  let days = [...r.days.slice(0, pos), day, ...r.days.slice(pos)];
  if (byWeek) days = days.map((d) => [Math.min(...d.weekdays, 8), d]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
  const nd = nextDay(r);
  openSheet({
    title: `加入${esc(shortDayName(day.name))}`, left: `<button class="navbtn" data-a="closeSheet">取消</button>`,
    body: `<div class="group-label" style="margin-top:0">加入後一週 ${days.length} 練</div>
      ${orderList(days, 'addMove', (d) => !byWeek && d === day, day.id)}
      ${byWeek ? `<div class="group-label">排在星期幾</div><div class="form-group"><div class="wd-row">${WD.map((w, i) =>
        `<button data-a="addWd" data-w="${i + 1}" aria-label="星期${w}" aria-pressed="${day.weekdays.includes(i + 1)}" ${r.days.some((d) => d.weekdays.includes(i + 1)) ? 'disabled style="opacity:.3"' : ''}>${w}</button>`).join('')}</div></div>
        <div class="group-foot">${day.weekdays.length ? '已選跟前後一天重複最少的日子，可以自己改。' : '選一個空的日子才會排到這天。'}</div>`
      : `<div class="group-foot">已排在跟前後兩天重複最少的位置，按住右側 ≡ 上下拖曳可以調整。${r.active && nd ? `下一次仍然是${esc(shortDayName(nd.name))}。` : ''}</div>`}
      <button class="btn mt16" data-a="addConfirm" ${byWeek && !day.weekdays.length ? 'disabled' : ''}>加入我的課表</button>`
  });
}
function openOrderSheet() {
  const r = mineRoutine(); const nd = nextDay(r);
  openSheet({
    title: '調整順序', right: `<button class="navbtn" data-a="closeSheet">完成</button>`,
    body: '<div class="group-foot" style="margin-top:0">按住右側 ≡ 上下拖曳。</div>' + orderList(r.days, 'moveDay', () => true) + (nd ? `<div class="group-foot">下一次仍然是${esc(shortDayName(nd.name))}。</div>` : '')
  });
}

function vDayEditor(rid, did) {
  const { r, d } = findDay(rid, did);
  if (!d) { go('plans'); return null; }
  const lib = r.source === 'library';
  let h = topbar({ left: lib ? backBtn('menus', '菜單庫') : backBtn('plans', '菜單'), title: esc(d.name || '菜單') });
  if (lib) h += `<div class="kicker" style="margin:0 4px">菜單庫・自建單日菜單</div>`;
  h += `<div class="group-label">基本資料</div><div class="form-group">
    <label class="fr"><span>名稱</span><input class="bare" value="${esc(d.name)}" placeholder="菜單名稱，例如：腿日" data-in="dayName" data-rid="${rid}" data-did="${did}"></label>
    <label class="fr"><span>部位</span><input class="bare" value="${esc(d.parts)}" placeholder="例如：胸・肩・三頭" data-in="dayParts" data-rid="${rid}" data-did="${did}"></label></div>`;
  if (!lib) {
    h += `<div class="group-label">排在星期幾</div><div class="form-group"><div class="wd-row">${WD.map((w, i) =>
      `<button data-a="toggleWd" data-rid="${rid}" data-did="${did}" data-w="${i + 1}" aria-pressed="${d.weekdays.includes(i + 1)}">${w}</button>`).join('')}</div></div>
      <div class="group-foot">不選代表依順序輪替；有選的話，當天就會練這份菜單。</div>`;
  }
  const mc = muscleCard(d.items);
  if (mc) h += `<div class="group-label">練到的肌群</div>${mc}`;
  h += `<div class="group-label">動作（${d.items.length} 個・${daySets(d)} 組・約 ${dayMinutes(d)} 分鐘）</div><div class="card p0 list">`;
  d.items.forEach((it, i) => {
    const ex = exById(it.ex);
    h += `<div class="item drow" style="padding-right:4px"><button class="grow" style="text-align:left" data-a="go" data-to="item/${rid}/${did}/${it.id}">
      <div class="name">${esc(ex?.name || '（動作已刪除）')}</div><div class="meta">${planText(it)} · 休息 ${it.rest} 秒</div></button>
      ${d.items.length > 1 ? dragHandle('moveItem', i, ex?.name || '動作', `data-rid="${rid}" data-did="${did}"`) : ''}</div>`;
  });
  h += `<button class="item accent" style="font-weight:700" data-a="pickerOpen" data-mode="add" data-rid="${rid}" data-did="${did}">＋ 從動作庫加入動作</button></div>`;
  if (lib) {
    h += `<div class="group-foot">這份菜單存在菜單庫，修改會自動儲存。加到我的課表時會複製一份過去。</div>
      <button class="btn mt16" data-a="addMenu" data-id="${did}">加到我的課表</button><div class="mt8"></div>
      <button class="btn secondary danger" data-a="deleteDay" data-rid="${rid}" data-did="${did}">刪除這份菜單</button>`;
    return h;
  }
  if (r.active && !d.weekdays.length && nextDay(r)?.id !== d.id) {
    h += `<button class="btn secondary" data-a="setNext" data-rid="${rid}" data-did="${did}">設為下一次要練的菜單</button><div class="mt8"></div>`;
  }
  h += `<button class="btn secondary" data-a="saveToLibrary" data-rid="${rid}" data-did="${did}">${ICON.book} 存到菜單庫</button>
    <div class="group-foot">存到菜單庫之後，之後可以在「App 推薦 → 菜單庫」找到，再加回任何一天。</div><div class="mt8"></div>`;
  h += `<button class="btn secondary danger" data-a="deleteDay" data-rid="${rid}" data-did="${did}">刪除這天</button>`;
  return h;
}

function vItemEditor(rid, did, iid) {
  const { d } = findDay(rid, did);
  const it = d?.items.find((x) => x.id === iid);
  if (!it) { go(d ? `day/${rid}/${did}` : 'plans'); return null; }
  const ex = exById(it.ex);
  const st = (f, label, v, suffix = '') => `<div class="fr"><span class="grow">${label}</span><div class="stepper">
    <button data-a="stepItem" data-f="${f}" data-d="-1" data-rid="${rid}" data-did="${did}" data-iid="${iid}" aria-label="減少">−</button>
    <span class="v">${v}${suffix}</span>
    <button data-a="stepItem" data-f="${f}" data-d="1" data-rid="${rid}" data-did="${did}" data-iid="${iid}" aria-label="增加">＋</button></div></div>`;
  return topbar({ left: backBtn(`day/${rid}/${did}`, d.name || '菜單'), title: '設定動作' }) +
    `<div class="group-label">動作</div><div class="form-group"><div class="fr"><div class="grow"><div class="h-s">${esc(ex?.name || '（動作已刪除）')}</div>
      ${ex ? `<div class="small sub">${esc(tagLine(ex))}</div>` : ''}</div>
      <button class="link" data-a="pickerOpen" data-mode="replace" data-rid="${rid}" data-did="${did}" data-iid="${iid}">更換</button></div></div>
    <div class="group-label">組數與次數</div><div class="form-group">${st('sets', '組數', it.sets)}${st('min', '最少次數', it.min)}${st('max', '最多次數', it.max)}</div>
    <div class="form-group">${st('rest', '組間休息', it.rest, ' 秒')}</div>
    <div class="group-foot">上次每組都做到最多次數時，App 會建議下次加重。</div>
    <button class="btn secondary danger mt16" data-a="deleteItem" data-rid="${rid}" data-did="${did}" data-iid="${iid}">從菜單移除這個動作</button>`;
}

// ---------- 挑動作（底部彈出） ----------
function pickerHTML() {
  const p = ui.picker;
  const q = p.q.trim().toLowerCase();
  const list = allExercises().sort((a, b) => sortIndex(a) - sortIndex(b))
    .filter((e) => !(p.live && S.draft.exercises.some((x) => x.exId === e.id)))
    .filter((e) => (!p.part || inPart(e, p.part)) && (!q || e.name.toLowerCase().includes(q) || (e.en || '').toLowerCase().includes(q)));
  return favFirst(list).map((e) => {
    const on = p.sel.includes(e.id);
    return `<button class="item" data-a="pickerTap" data-id="${esc(e.id)}"><span class="ex-icon">${exIcon(e)}</span>
      <div class="grow"><div class="name">${pickName(e)}</div><div class="meta">${esc(tagLine(e))}</div></div>
      ${p.mode === 'add' ? `<span class="check" style="${on ? 'background:var(--accent);color:var(--on-accent);border-color:transparent' : ''}">${on ? ICON.check : ''}</span>` : ''}</button>`;
  }).join('') || '<div class="empty">找不到符合的動作</div>';
}
const pickerChips = () => ['全部', ...partFilters(ui.picker.part || '')].map((x) =>
  `<button class="chip" data-a="pickerPart" data-v="${x}" aria-pressed="${(ui.picker.part || '全部') === x}">${x}</button>`).join('');
function openPicker() {
  const p = ui.picker;
  openSheet({
    title: p.mode === 'add' ? '新增動作' : '選擇動作',
    left: `<button class="navbtn" data-a="closeSheet">取消</button>`,
    right: p.mode === 'add' ? `<button class="navbtn bold" data-a="pickerDone" id="picker-done">加入（${p.sel.length}）</button>` : '',
    body: `<input class="input search" type="search" placeholder="搜尋動作（中文或英文）" value="${esc(p.q)}" data-in="pickerSearch">
      <div class="chips scroll" id="picker-parts" style="margin:0 -16px 8px;padding:2px 16px 6px">${pickerChips()}</div>
      <div class="card p0 list" id="picker-list">${pickerHTML()}</div>`
  });
}

// ============================================================
// 畫面：動作庫
// ============================================================
function libList() {
  const f = ui.libFilter; const q = ui.libSearch.trim().toLowerCase();
  const list = (f === '已刪除' ? BUILTINS.filter((e) => isHidden(e.id)) : allExercises()).sort((a, b) => sortIndex(a) - sortIndex(b)).filter((e) =>
    (f === '全部' || f === '已刪除' || (f === '收藏' && isFav(e.id)) || (f === '自訂' && e.custom) || inPart(e, f))
    && (!q || e.name.toLowerCase().includes(q) || (e.en || '').toLowerCase().includes(q)));
  return `<div class="small sub" style="margin:0 4px 8px">${esc(f)} · 顯示 ${list.length} 個動作</div>
    <div class="card p0 list">${list.map(exRow).join('') || '<div class="empty">沒有符合的動作</div>'}</div>`;
}
/** 動作庫每一列右邊：平常是收藏，管理員模式是刪除或復原 */
function rowAction(e) {
  const id = esc(e.id);
  if (isHidden(e.id)) return `<button class="navbtn" data-a="restoreEx" data-id="${id}">復原</button>`;
  if (S.settings.admin) return `<button class="icon-btn" style="color:var(--danger)" data-a="deleteEx" data-id="${id}" aria-label="刪除${esc(e.name)}">${ICON.trash}</button>`;
  return `<button class="icon-btn ${isFav(e.id) ? 'on' : ''}" data-a="fav" data-id="${id}" aria-label="${isFav(e.id) ? '取消收藏' : '收藏'}">${isFav(e.id) ? ICON.starFill : ICON.star}</button>`;
}
const exRow = (e) => `<div class="item"><span class="ex-icon">${exIcon(e)}</span>
  <button class="grow" style="text-align:left" data-a="go" data-to="ex/${encodeURIComponent(e.id)}"><div class="name">${esc(e.name)}${backupTag(e)}</div><div class="meta">${esc(e.en ? e.en + ' · ' : '')}${esc(tagLine(e))}</div></button>
  ${rowAction(e)}</div>`;

function vLibrary() {
  const filters = ['全部', '收藏', ...partFilters(ui.libFilter), '自訂', ...(S.settings.admin ? ['已刪除'] : [])];
  if (!filters.includes(ui.libFilter)) ui.libFilter = '全部';
  return topbar({ left: backBtn('plans', '菜單'), title: '動作庫', right: `<button class="navbtn" data-a="go" data-to="custom-new">＋ 自訂</button>` }) +
    `<input class="input search" type="search" placeholder="搜尋動作（中文或英文）" value="${esc(ui.libSearch)}" data-in="libSearch">
    <div class="chips scroll">${filters.map((f) => `<button class="chip" data-a="libFilter" data-v="${f}" aria-pressed="${ui.libFilter === f}">${f}</button>`).join('')}</div>
    ${S.settings.admin ? '<p class="foot" style="margin:8px 4px 0">管理員模式：按垃圾桶就能刪除動作。</p>' : ''}<div id="lib-list" class="mt8">${libList()}</div>`;
}

const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const poseHero = (e) => `<div class="detail-hero">${poseSvg(e.id, still()) || exIcon(e)}</div>`;

// 有示範影片的動作（video/<id>.mp4）與字幕：[開始秒數, 'bad' | 'good' | '', 文字]；'muscles' 會換成主要／次要肌群
const VIDEOS = {
  db_shoulder_press: [
    [5.2, 'bad', '✗ 椅背太直'], [7.3, 'good', '✓ 椅背略往後倒'],
    [9, 'bad', '✗ 臀部往前滑，背部懸空'], [11.1, 'good', '✓ 臀部往後貼緊椅背'],
    [12.8, 'bad', '✗ 手肘太往後'], [14.9, 'good', '✓ 手肘往前帶，手腕在手肘正上方'],
    [16.6, 'bad', '✗ 一開始就聳肩'], [18.7, 'good', '✓ 肩膀放鬆往下沉'],
    [20.4, '', 'muscles']
  ],
  bench: [
    [5.2, 'bad', '✗ 屁股離開椅面'], [7.2, 'good', '✓ 臀部貼緊椅面，雙腳踩穩'],
    [8.8, 'bad', '✗ 手肘過度外開，槓太靠近脖子'], [10.8, 'good', '✓ 手肘略收，槓下放到胸口中下緣'],
    [12.4, 'bad', '✗ 手腕往後折'], [14.4, 'good', '✓ 手腕立直，槓在手肘正上方'],
    [16, '', 'muscles']
  ],
  incline_db_press: [
    [5.2, 'bad', '✗ 椅背太高，變成肩推'], [7.2, 'good', '✓ 椅背 30–45 度'],
    [8.8, 'bad', '✗ 手肘過度外開'], [10.8, 'good', '✓ 手肘略收，約 60 度'],
    [12.4, 'bad', '✗ 肩膀往前頂'], [14.4, 'good', '✓ 肩胛後收，肩膀貼住椅背'],
    [16, '', 'muscles']
  ],
  lateral_raise: [
    [5.2, 'bad', '✗ 聳肩'], [7.2, 'good', '✓ 肩膀放鬆往下沉'],
    [8.8, 'bad', '✗ 身體擺盪甩上去'], [10.8, 'good', '✓ 身體站直，只有手臂在動'],
    [12.4, 'bad', '✗ 抬得太高'], [14.4, 'good', '✓ 抬到肩膀高度就好'],
    [16, '', 'muscles']
  ],
  rdl: [
    [5.2, 'bad', '✗ 圓背'], [7.2, 'good', '✓ 背打直'],
    [8.8, 'bad', '✗ 蹲下去變成深蹲'], [10.8, 'good', '✓ 髖往後推，膝蓋只微彎'],
    [12.4, 'bad', '✗ 槓離身體太遠'], [14.4, 'good', '✓ 槓沿著大腿下滑'],
    [16, '', 'muscles']
  ],
  lat_pulldown: [
    [5.2, 'bad', '✗ 身體後仰太多'], [7.2, 'good', '✓ 挺胸，微微後傾就好'],
    [8.8, 'bad', '✗ 聳肩硬拉'], [10.8, 'good', '✓ 肩膀先往下沉，再拉手肘'],
    [12.4, 'bad', '✗ 拉到肚子，肩膀往前滾'], [14.4, 'good', '✓ 拉到鎖骨附近就停'],
    [16, '', 'muscles']
  ],
  seated_cable_row: [
    [5.2, 'bad', '✗ 圓背往前趴'], [7.2, 'good', '✓ 背打直，手臂往前伸'],
    [8.8, 'bad', '✗ 身體往後甩'], [10.8, 'good', '✓ 身體坐直，只有手臂在動'],
    [12.4, 'bad', '✗ 手肘往外張'], [14.4, 'good', '✓ 手肘貼近身體，把手拉到肚臍'],
    [16, '', 'muscles']
  ],
  leg_press: [
    [5.2, 'bad', '✗ 放太低，屁股離開椅墊'], [7.2, 'good', '✓ 臀部和下背貼緊椅背'],
    [8.8, 'bad', '✗ 膝蓋往內夾'], [10.8, 'good', '✓ 膝蓋對準腳尖'],
    [12.4, 'bad', '✗ 推到底，膝蓋鎖死'], [14.4, 'good', '✓ 頂端膝蓋留一點彎'],
    [16, '', 'muscles']
  ],
  chest_supported_row: [
    [5.2, 'bad', '✗ 胸口離開靠墊借力'], [7.2, 'good', '✓ 胸口全程貼緊靠墊'],
    [8.8, 'bad', '✗ 抬頭仰脖子'], [10.8, 'good', '✓ 脖子跟背成一直線'],
    [12.4, 'bad', '✗ 聳肩硬拉'], [14.4, 'good', '✓ 肩膀往下沉，夾緊肩胛'],
    [16, '', 'muscles']
  ],
  shoulder_press: [
    [5.2, 'bad', '✗ 座椅太低，起點握把高過肩膀'], [7.2, 'good', '✓ 調高座椅，握把約與肩同高'],
    [8.8, 'bad', '✗ 腰部拱起，離開椅背'], [10.8, 'good', '✓ 肚子收緊，背貼住椅背'],
    [12.4, 'bad', '✗ 手肘太往後'], [14.4, 'good', '✓ 手肘在握把正下方'],
    [16, '', 'muscles']
  ],
  cable_fly: [
    [5.2, 'bad', '✗ 手肘彎太多，變成推'], [7.2, 'good', '✓ 手肘微彎，角度固定不變'],
    [8.8, 'bad', '✗ 手臂打開超過身體太多'], [10.8, 'good', '✓ 打開到與身體同一平面就停'],
    [12.4, 'bad', '✗ 聳肩'], [14.4, 'good', '✓ 肩膀放鬆往下沉'],
    [16, '', 'muscles']
  ],
  triceps_pushdown: [
    [5.2, 'bad', '✗ 背離開立柱，用體重壓'], [7.2, 'good', '✓ 背和臀部靠穩立柱'],
    [8.8, 'bad', '✗ 上臂跟著繩子往上跑'], [10.8, 'good', '✓ 上臂貼在身側，只有前臂在動'],
    [12.4, 'bad', '✗ 回程太短'], [14.4, 'good', '✓ 前臂往上回到最高，三頭拉長'],
    [16, '', 'muscles']
  ],
  cross_cable_pushdown: [
    [5.2, 'bad', '✗ 手肘往外抬高'], [7.2, 'good', '✓ 上臂貼近身側固定'],
    [8.8, 'bad', '✗ 手往身體中間壓'], [10.8, 'good', '✓ 往兩側伸直，和纜線成一直線'],
    [12.4, 'bad', '✗ 聳肩'], [14.4, 'good', '✓ 肩膀放鬆往下沉'],
    [16, '', 'muscles']
  ],
  single_arm_pushdown: [
    [5.2, 'bad', '✗ 手肘往前跑'], [7.2, 'good', '✓ 上臂貼緊身側不動'],
    [8.8, 'bad', '✗ 身體轉動借力'], [10.8, 'good', '✓ 另一手扶穩，身體不轉'],
    [12.4, 'bad', '✗ 沒有壓到底'], [14.4, 'good', '✓ 往口袋方向壓到手臂伸直'],
    [16, '', 'muscles']
  ],
  incline_db_curl: [
    [5.2, 'bad', '✗ 手肘往前帶'], [7.2, 'good', '✓ 上臂垂直垂下不動'],
    [8.8, 'bad', '✗ 椅背太直'], [10.8, 'good', '✓ 椅背調到 45–60 度'],
    [12.4, 'bad', '✗ 只放到一半'], [14.4, 'good', '✓ 放到手臂伸直，二頭拉長'],
    [16, '', 'muscles']
  ],
  cable_curl: [
    [5.2, 'bad', '✗ 手肘往前抬'], [7.2, 'good', '✓ 手肘貼在身側不動'],
    [8.8, 'bad', '✗ 身體後仰'], [10.8, 'good', '✓ 身體站直，肚子收緊'],
    [12.4, 'bad', '✗ 握太寬'], [14.4, 'good', '✓ 窄握，比肩膀窄一點'],
    [16, '', 'muscles']
  ],
  bayesian_curl: [
    [5.2, 'bad', '✗ 手肘往前跑'], [7.2, 'good', '✓ 上臂留在身體後面'],
    [8.8, 'bad', '✗ 身體前彎借力'], [10.8, 'good', '✓ 挺胸站穩'],
    [12.4, 'bad', '✗ 只放到一半'], [14.4, 'good', '✓ 放到手臂伸直，二頭拉長'],
    [16, '', 'muscles']
  ],
  incline_pad_curl: [
    [5.2, 'bad', '✗ 上臂離開椅背'], [7.2, 'good', '✓ 上臂整段貼住椅背'],
    [8.8, 'bad', '✗ 聳肩借力'], [10.8, 'good', '✓ 肩膀放鬆往下沉'],
    [12.4, 'bad', '✗ 只放到一半'], [14.4, 'good', '✓ 慢慢放到接近伸直'],
    [16, '', 'muscles']
  ],
  high_cable_curl: [
    [5.2, 'bad', '✗ 手肘往下掉'], [7.2, 'good', '✓ 上臂抬到與肩同高'],
    [8.8, 'bad', '✗ 手肘往前帶'], [10.8, 'good', '✓ 上臂往兩側打開固定'],
    [12.4, 'bad', '✗ 聳肩'], [14.4, 'good', '✓ 肩膀放鬆往下沉'],
    [16, '', 'muscles']
  ],
  hammer_curl: [
    [5.2, 'bad', '✗ 掌心往上翻'], [7.2, 'good', '✓ 掌心保持相對'],
    [8.8, 'bad', '✗ 手肘往外打開'], [10.8, 'good', '✓ 手肘貼近身側'],
    [12.4, 'bad', '✗ 後仰甩動'], [14.4, 'good', '✓ 身體站直，肚子收緊'],
    [16, '', 'muscles']
  ],
  rope_hammer_curl: [
    [5.2, 'bad', '✗ 手肘往前抬'], [7.2, 'good', '✓ 手肘貼在身側不動'],
    [8.8, 'bad', '✗ 只彎到一半'], [10.8, 'good', '✓ 彎到雙手接近胸口'],
    [12.4, 'bad', '✗ 聳肩'], [14.4, 'good', '✓ 肩膀放鬆往下沉'],
    [16, '', 'muscles']
  ],
  overhead_triceps_ext: [
    [5.2, 'bad', '✗ 上臂往下掉'], [7.2, 'good', '✓ 肩膀穩定，上臂固定在耳朵旁'],
    [8.8, 'bad', '✗ 手肘往外打開'], [10.8, 'good', '✓ 手肘朝前，約與肩同寬'],
    [12.4, 'bad', '✗ 手只彎到頭頂'], [14.4, 'good', '✓ 手往後放到底，三頭拉長'],
    [16, '', 'muscles']
  ],
  machine_lateral_raise: [
    [5.2, 'bad', '✗ 聳肩'], [7.2, 'good', '✓ 肩膀放鬆往下沉'],
    [8.8, 'bad', '✗ 座椅太低，肩膀沒對齊轉軸'], [10.8, 'good', '✓ 調高座椅，肩膀對齊轉軸'],
    [12.4, 'bad', '✗ 抬得太高'], [14.4, 'good', '✓ 抬到肩膀高度就好'],
    [16, '', 'muscles']
  ],
  arnold_press: [
    [5.2, 'bad', '✗ 只放一半，下放太淺'], [7.2, 'good', '✓ 放回胸前，掌心朝自己'],
    [8.8, 'bad', '✗ 腰部拱起，離開椅背'], [10.8, 'good', '✓ 肚子收緊，背貼住椅背'],
    [12.4, 'bad', '✗ 啞鈴往前飄'], [14.4, 'good', '✓ 推到肩膀正上方'],
    [16, '', 'muscles']
  ],
  reverse_pec_deck: [
    [5.2, 'bad', '✗ 用力夾肩胛，變成練上背'], [7.2, 'good', '✓ 肩胛不動，手臂往兩側畫大弧'],
    [8.8, 'bad', '✗ 手肘越彎越多，變成划船'], [10.8, 'good', '✓ 手肘微彎，角度固定'],
    [12.4, 'bad', '✗ 聳肩'], [14.4, 'good', '✓ 肩膀放鬆往下沉'],
    [16, '', 'muscles']
  ],
  seated_lateral_raise: [
    [5.2, 'bad', '✗ 聳肩'], [7.2, 'good', '✓ 肩膀放鬆往下沉'],
    [8.8, 'bad', '✗ 身體前後晃動借力'], [10.8, 'good', '✓ 背貼住椅背，只有手臂在動'],
    [12.4, 'bad', '✗ 手腕高過手肘'], [14.4, 'good', '✓ 手肘帶動，手腕不高過手肘'],
    [16, '', 'muscles']
  ]
};
VIDEOS.cable_row = VIDEOS.seated_cable_row; // 同一個動作，共用影片
const videoFile = (id) => (id === 'cable_row' ? 'seated_cable_row' : id);

/** <video-demo data-id="動作">：放進畫面就循環播放；影片載入失敗時改放 2D 動畫 */
customElements.define('video-demo', class extends HTMLElement {
  async connectedCallback() {
    const e = exById(this.dataset.id), m = musclesOf(e);
    const text = (s) => (s === 'muscles' ? `主要：${muscleNames(m.main)}${m.sub.length ? `　次要：${muscleNames(m.sub)}` : ''}` : s);
    this.innerHTML = `<video muted loop playsinline aria-label="${esc(e.name)}的示範影片"></video><p class="vd-cap" aria-hidden="true"></p><button type="button" class="vd-btn"></button>`;
    const [v, cap, btn] = this.children;
    const sync = () => { btn.textContent = v.paused ? '▶︎' : '❚❚'; btn.setAttribute('aria-label', v.paused ? '播放示範' : '暫停示範'); };
    v.muted = true; v.onplay = v.onpause = sync; sync();
    btn.onclick = () => (v.paused ? v.play() : v.pause());
    v.ontimeupdate = v.onseeked = () => {
      const [, cls, s] = VIDEOS[e.id].findLast(([t]) => v.currentTime >= t) || [0, '', ''];
      cap.textContent = text(s); cap.className = `vd-cap ${cls}`;
    };
    const fail = (err) => { if (this.isConnected) { console.warn('示範影片無法播放', err); this.outerHTML = poseHero(e); } };
    v.onerror = () => fail(v.error);
    try { // App 的自訂協定不支援分段讀取，所以整支讀進來再播
      const res = await fetch(`video/${videoFile(e.id)}.mp4`); if (!res.ok) throw res.status;
      const blob = await res.blob(); if (!this.isConnected) return;
      v.src = this.url = URL.createObjectURL(blob);
    } catch (err) { fail(err); return; }
    if (!still()) v.play().catch(() => {}); // 省電模式可能擋自動播放，按鈕仍可播
  }
  disconnectedCallback() { if (this.url) URL.revokeObjectURL(this.url); }
});

function exDetailBody(e) {
  const best = bestSet(e.id);
  return `${VIDEOS[e.id] ? `<video-demo data-id="${esc(e.id)}"></video-demo>` : poseHero(e)}
    <h1 class="h-xl">${esc(e.name)}</h1>${e.en ? `<div class="sub">${esc(e.en)}</div>` : ''}
    <div class="chips mt12"><span class="badge">${esc(e.part)}</span><span class="badge">${esc(e.equipment)}</span>
      ${e.secondary ? `<span class="badge">${esc(e.secondary)}</span>` : ''}${e.custom ? '<span class="badge">自訂</span>' : ''}${backupTag(e)}</div>
    ${best ? `<div class="card row mt16"><span class="grow sub">個人最佳</span><b class="h-s">${setText(best)}</b></div>` : ''}
    ${e.steps?.length ? `<h2 class="h-s mt16">動作步驟</h2><ul class="ol">${e.steps.map((s, i) => `<li><b>${i + 1}</b><span>${esc(s)}</span></li>`).join('')}</ul>` : ''}
    ${e.mistakes?.length ? `<h2 class="h-s mt16">常見錯誤</h2><ul class="ol">${e.mistakes.map((s) => `<li><b>•</b><span>${esc(s)}</span></li>`).join('')}</ul>` : ''}`;
}
function vExercise(id) {
  const e = exById(id);
  if (!e) { go('library'); return null; }
  return topbar({
    left: backBtn('library', '動作庫'), title: '',
    right: `<button class="icon-btn ${isFav(e.id) ? 'on' : ''}" data-a="fav" data-id="${esc(e.id)}" aria-label="收藏">${isFav(e.id) ? ICON.starFill : ICON.star}</button>`
  }) + exDetailBody(e) + (e.custom ? `<button class="btn secondary danger mt16" data-a="deleteCustom" data-id="${esc(e.id)}">刪除這個自訂動作</button>`
    : isHidden(e.id) ? `<button class="btn secondary mt16" data-a="restoreEx" data-id="${esc(e.id)}">復原到動作庫</button>`
      : S.settings.admin ? `<button class="btn secondary danger mt16" data-a="deleteEx" data-id="${esc(e.id)}">從動作庫刪除</button>` : '');
}

function vCustomForm() {
  return topbar({ left: backBtn('library', '取消'), title: '自訂動作', right: `<button class="navbtn bold" data-a="saveCustom">儲存</button>` }) +
    `<form id="custom-form" onsubmit="return false">
    <label class="field"><span>中文名稱（必填）</span><input class="input" name="name" required></label>
    <label class="field"><span>英文名稱（選填）</span><input class="input" name="en"></label>
    <label class="field"><span>主要部位</span><select class="input" name="part">${PARTS.map((p) => `<option>${p}</option>`).join('')}</select></label>
    <label class="field"><span>次要部位（例如：三頭）</span><input class="input" name="secondary"></label>
    <label class="field"><span>器材</span><select class="input" name="equipment">${EQUIPS.map((p) => `<option ${p === '機械' ? 'selected' : ''}>${p}</option>`).join('')}</select></label>
    <label class="field"><span>動作步驟（一行一個）</span><textarea class="input" name="steps"></textarea></label>
    <label class="field"><span>常見錯誤（一行一個）</span><textarea class="input" name="mistakes"></textarea></label>
    <button class="btn" data-a="saveCustom">儲存</button></form>`;
}

// ============================================================
// 畫面：紀錄
// ============================================================
function vHistory() {
  const now = new Date();
  const inMonth = (d, m) => d.getFullYear() === m.getFullYear() && d.getMonth() === m.getMonth();
  const m = ui.histMonth;
  let h = `<h1 class="big-title" style="margin-top:14px">紀錄</h1>
    <div class="sub" style="margin:-6px 0 12px">本月 ${S.sessions.filter((s) => inMonth(new Date(s.start), now)).length} 次・連續 ${streakWeeks()} 週</div>`;
  // 月曆
  const first = new Date(m.getFullYear(), m.getMonth(), 1);
  const days = new Date(m.getFullYear(), m.getMonth() + 1, 0).getDate();
  const offset = weekdayOf(first) - 1;
  const trained = new Set(S.sessions.filter((s) => inMonth(new Date(s.start), m)).map((s) => new Date(s.start).getDate()));
  const monthRuns = S.runs.filter((x) => inMonth(new Date(x.start), m));
  const ranDays = new Set(monthRuns.map((x) => new Date(x.start).getDate()));
  h += `<div class="card"><div class="row between" style="margin-bottom:10px">
    <button class="icon-btn" data-a="histMonth" data-d="-1" aria-label="上個月">${ICON.back}</button>
    <b>${Fmt.month(m)}</b><button class="icon-btn" data-a="histMonth" data-d="1" aria-label="下個月" style="transform:scaleX(-1)">${ICON.back}</button></div>
    <div class="cal-grid">${WD.map((w) => `<span class="h">${w}</span>`).join('')}${'<span></span>'.repeat(offset)}`;
  for (let d = 1; d <= days; d++) {
    const date = new Date(m.getFullYear(), m.getMonth(), d);
    const cls = [trained.has(d) && 'trained', ranDays.has(d) && 'ran', sameDay(date, now) && 'today', ui.histSel && sameDay(ui.histSel, date) && 'sel'].filter(Boolean).join(' ');
    h += `<button class="${cls}" data-a="histDay" data-t="${date.getTime()}" aria-label="${d} 日${trained.has(d) ? '，有訓練' : ''}${ranDays.has(d) ? '，有跑步' : ''}">${d}</button>`;
  }
  h += `</div>${ranDays.size ? '<div class="foot mt12"><span class="run-dot"></span>有跑步的日子</div>' : ''}</div>`;
  if (ui.histSel) {
    const list = S.sessions.filter((s) => sameDay(s.start, ui.histSel));
    h += `<div class="section-title"><h2>${Fmt.monthDay(ui.histSel)}</h2></div>`;
    h += list.length ? list.map((s) => `<button class="card row" style="width:100%;text-align:left" data-a="go" data-to="session/${s.id}">
      <div class="grow"><div class="h-s">${esc(s.title)}</div><div class="foot">${[Fmt.minutes(s.end - s.start), `${doneSets(s).length} 組`, `${Fmt.grouped(disp(volumeKg(s)))} ${unit()}`, kcalText([s])].filter(Boolean).join(' · ')}</div></div><span class="chev">${ICON.chev}</span></button>`).join('')
      : `<div class="foot" style="margin-bottom:14px">這天沒有重訓。</div>`;
    const dayRuns = runsOn(ui.histSel);
    if (startOfDay(ui.histSel) <= now) h += runCard(ui.histSel);
    else if (dayRuns.length) h += `<div class="card p0 list">${dayRuns.map((x) => runRow(x)).join('')}</div>`;
  }
  // 卡路里
  h += kcalStats(`${m.getMonth() + 1} 月消耗`, S.sessions.filter((s) => inMonth(new Date(s.start), m)), monthRuns);
  // 跑步
  if (S.runs.length) {
    h += `<div class="section-title"><h2>跑步</h2><button class="link" data-a="go" data-to="runs">全部</button></div>
      <div class="stats">${[['次數', `${monthRuns.length} 次`], ['時間', `${Math.round(sumOf(monthRuns, 'sec') / 60)} 分`], ['距離', kmText(sumOf(monthRuns, 'km'))]]
        .map(([k, v]) => `<div class="stat"><div class="k">${m.getMonth() + 1} 月${k}</div><div class="v">${v}</div></div>`).join('')}</div>`;
  }
  // 身體數據
  const bk = bodyKeys().slice(0, 3);
  h += `<div class="section-title"><h2>身體數據</h2>${bk.length ? '<button class="link" data-a="go" data-to="body">曲線與全部</button>' : ''}</div>
    ${bk.length ? `<div class="stats">${bk.map((k) => `<div class="stat"><div class="k">最近${BODY[k][0]}</div><div class="v">${bodyText(k, lastBody(k))}</div></div>`).join('')}</div>` : ''}
    <div class="card p0 list">${addBodyBtn}</div>`;
  // 進步曲線
  const trainedIds = new Set(S.sessions.flatMap((s) => s.sets.filter((r) => r.done).map((r) => r.exId)));
  const trainedEx = [...BUILTINS, ...S.custom].filter((e) => trainedIds.has(e.id)).sort((a, b) => sortIndex(a) - sortIndex(b));
  const ce = trainedEx.find((e) => e.id === ui.chartEx) || trainedEx[0];
  if (ce) {
    const hist = [...S.sessions].reverse().map((s) => ({ t: s.start, sets: s.sets.filter((r) => r.done && r.exId === ce.id) })).filter((x) => x.sets.length);
    // 從沒用過重量的動作（自體重）改看次數
    const byReps = hist.every((x) => x.sets.every((r) => !(r.kg > 0)));
    const u = byReps ? '下' : unitOf(ce.id);
    const modes = byReps ? { top: '最高次數', vol: '總次數' } : { top: '最高重量', vol: '總訓練量' };
    const val = ui.chartMode === 'vol'
      ? (sets) => (byReps ? sets.reduce((a, r) => a + r.reps, 0) : Math.round(disp(sets.reduce((a, r) => a + r.kg * r.reps, 0), u)))
      : (sets) => (byReps ? Math.max(...sets.map((r) => r.reps)) : disp(Math.max(...sets.map((r) => r.kg)), u));
    const pts = hist.map((x) => ({ t: x.t, v: val(x.sets) }));
    const last = pts[pts.length - 1];
    const fmt = (v) => (ui.chartMode === 'vol' ? Fmt.grouped(v) : num(v));
    let trend = '';
    if (pts.length > 1) {
      const weeks = Math.max(1, Math.floor((last.t - pts[0].t) / 604800000));
      const diff = last.v - pts[0].v;
      trend = `<span class="small accent" style="font-weight:700">${diff >= 0 ? '+' : '−'}${fmt(Math.abs(diff))} ${u} / ${weeks} 週</span>`;
    }
    h += `<div class="section-title"><h2>進步曲線</h2>${trend}</div><div class="card">
      <select class="input" data-ch="chartEx" style="margin-bottom:10px">${trainedEx.map((e) => `<option value="${esc(e.id)}" ${e.id === ce.id ? 'selected' : ''}>${esc(e.name)}</option>`).join('')}</select>
      <div class="seg" style="margin-bottom:10px">${Object.entries(modes).map(([k, t]) => `<button data-a="chartMode" data-v="${k}" aria-pressed="${ui.chartMode === k}">${t}</button>`).join('')}</div>
      ${chartSVG(pts, `${modes[ui.chartMode]}變化圖`)}
      <div class="foot mt8">最近一次：${Fmt.short(new Date(last.t))}　${fmt(last.v)} ${u}</div></div>`;
  } else {
    h += `<div class="card"><div class="h-s">還沒有紀錄</div><div class="foot mt8">完成第一次訓練後，這裡會顯示每個動作的進步曲線與個人最佳紀錄。</div></div>`;
  }
  // 個人最佳
  const prs = prList();
  if (prs.length) {
    h += `<div class="section-title"><h2>個人最佳紀錄</h2>${prs.length > 5 ? `<button class="link" data-a="go" data-to="prs">全部</button>` : ''}</div>
      <div class="card p0 list">${prs.slice(0, 5).map((p) => `<div class="item"><span class="grow">${esc(p.e.name)}</span><b class="mono">${setText(p)}</b></div>`).join('')}</div>`;
  }
  return h;
}
function prList() {
  const ids = new Set(S.sessions.flatMap((s) => s.sets.filter((r) => r.done).map((r) => r.exId)));
  return [...ids].map((id) => ({ e: exById(id), ...bestSet(id) })).filter((p) => p.e && p.reps).sort((a, b) => b.kg - a.kg || b.reps - a.reps);
}
function vPRList() {
  return topbar({ left: backBtn('history', '紀錄'), title: '個人最佳紀錄' }) +
    `<div class="card p0 list">${prList().map((p) => `<div class="item"><span class="grow">${esc(p.e.name)}</span><b class="mono">${setText(p)}</b></div>`).join('')}</div>`;
}
function vBody() {
  const keys = bodyKeys();
  let h = topbar({ left: backBtn('history', '紀錄'), title: '身體數據' });
  if (!keys.length) return h + `<div class="empty">還沒有身體數據</div><div class="card p0 list">${addBodyBtn}</div>`;
  const k = keys.includes(ui.bodyKey) ? ui.bodyKey : keys[0];
  const pts = S.body.filter((r) => r[k] > 0).map((r) => ({ t: r.start, v: +bodyNum(k, r[k]) })).reverse();
  const first = pts[0], last = pts[pts.length - 1];
  const diff = last.v - first.v; const days = Math.round((startOfDay(last.t) - startOfDay(first.t)) / 86400000);
  h += `<div class="chips scroll" style="margin-bottom:8px">${keys.map((x) => `<button class="chip" data-a="bodyKey" data-v="${x}" aria-pressed="${x === k}">${BODY[x][0]}</button>`).join('')}</div>
    <div class="card"><div class="row between" style="margin-bottom:10px"><div class="row" style="gap:6px"><b class="h-s">${last.v}${k === 'kg' ? '' : ` ${bodyUnit(k)}`}</b>${k === 'kg' ? bodyUnitBtn() : ''}</div>
      ${pts.length > 1 ? `<span class="small sub">${days} 天 ${diff >= 0 ? '+' : '−'}${+Math.abs(diff).toFixed(2)} ${bodyUnit(k)}</span>` : ''}</div>
      ${chartSVG(pts, `${BODY[k][0]}變化圖`)}</div>`;
  return h + `<div class="card p0 list">${addBodyBtn}${S.body.map((r) => `<button class="item" data-a="bodySheet" data-id="${esc(r.id)}">
    <div class="grow"><div class="name">${dateInputValue(new Date(r.start)).replace(/-/g, '/')}</div>
    <div class="meta">${Object.keys(BODY).filter((x) => r[x] > 0).map((x) => `${BODY[x][0]} ${bodyText(x, r[x])}`).join(' · ')}</div>
    ${r.hk ? '<div class="meta">體重來自 Apple 健康</div>' : ''}${r.note ? `<div class="meta">備註：${esc(r.note)}</div>` : ''}</div><span class="chev">${ICON.chev}</span></button>`).join('')}</div>`;
}
function vRunList() {
  return topbar({ left: backBtn('history', '紀錄'), title: '跑步紀錄' }) +
    (S.runs.length ? `<div class="card p0 list">${S.runs.map((r) => runRow(r, true)).join('')}</div>` : '<div class="empty">還沒有跑步紀錄</div>');
}
function chartSVG(pts, label) {
  const W = 320, H = 170, L = 36, R = 10, T = 12, B = 24;
  if (pts.length === 1) pts = [pts[0], { ...pts[0], t: pts[0].t + 1 }];
  const ys = pts.map((p) => p.v); let lo = Math.min(...ys), hi = Math.max(...ys);
  if (hi - lo < 1) { lo -= 2.5; hi += 2.5; }
  const pad = (hi - lo) * 0.12; lo = Math.max(0, lo - pad); hi += pad;
  const t0 = pts[0].t, t1 = pts[pts.length - 1].t;
  const x = (t) => L + (t1 === t0 ? 0.5 : (t - t0) / (t1 - t0)) * (W - L - R);
  const y = (v) => T + (1 - (v - lo) / (hi - lo)) * (H - T - B);
  const grid = [0, 0.5, 1].map((f) => { const v = lo + (hi - lo) * f; return `<line class="grid" x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}"/><text class="lbl" x="${L - 6}" y="${y(v) + 4}" text-anchor="end">${num(hi - lo < 10 ? v : Math.round(v * 2) / 2)}</text>`; }).join('');
  const line = pts.map((p) => `${x(p.t).toFixed(1)},${y(p.v).toFixed(1)}`).join(' ');
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" role="img" aria-label="${label}">${grid}
    <polyline class="ln" points="${line}"/>${pts.map((p) => `<circle class="pt" cx="${x(p.t)}" cy="${y(p.v)}" r="3.5"/>`).join('')}
    <text class="lbl" x="${L}" y="${H - 6}">${Fmt.short(new Date(t0))}</text><text class="lbl" x="${W - R}" y="${H - 6}" text-anchor="end">${Fmt.short(new Date(t1))}</text></svg>`;
}

function vSession(id) {
  const s = S.sessions.find((x) => x.id === id);
  if (!s) { go('history'); return null; }
  let h = topbar({ left: backBtn('history', '紀錄'), title: esc(s.title) });
  h += `<div class="form-group">${[
    ['日期', Fmt.dayHeader(new Date(s.start))], ['訓練時間', Fmt.minutes(s.end - s.start)],
    ['總訓練量', `${Fmt.grouped(disp(volumeKg(s)))} ${unit()}`], ['完成組數', `${doneSets(s).length} / ${s.sets.length}`],
    ...(kcalText([s]) ? [['消耗', kcalText([s])]] : []), ...(s.feeling ? [['感覺', s.feeling]] : [])
  ].map(([k, v]) => `<div class="fr"><span class="grow sub">${k}</span><span>${esc(v)}</span></div>`).join('')}</div>`;
  for (const g of groups(s)) {
    h += `<div class="group-label">${esc(g.name)}</div><div class="form-group">${g.sets.map((r) =>
      `<div class="fr"><span class="grow sub">第 ${r.idx + 1} 組</span><span class="mono">${wText(r.kg, unitOf(r.exId))} × ${r.reps}</span><span style="width:22px;text-align:center" class="${r.done ? 'accent' : 'sub'}">${r.done ? '●' : '○'}</span></div>`).join('')}
      ${g.sets[0]?.note ? `<div class="fr foot">備註：${esc(g.sets[0].note)}</div>` : ''}</div>`;
  }
  h += `<div class="group-label">當天的跑步</div>${runCard(new Date(s.start))}`;
  h += `<button class="btn secondary danger mt16" data-a="deleteSession" data-id="${s.id}">刪除這筆紀錄</button>`;
  return h;
}

// ============================================================
// 畫面：我的（設定）
// ============================================================
function vMe() {
  const st = S.settings;
  const sw = (k, label) => `<label class="fr"><span class="grow">${label}</span><span class="switch"><input type="checkbox" data-ch="setting" data-k="${k}" ${st[k] ? 'checked' : ''}><span></span></span></label>`;
  return `<h1 class="big-title" style="margin-top:14px">我的</h1>
    <button class="card row" style="width:100%;text-align:left" data-a="editProfile">
      <span class="ex-icon" style="background:var(--accent);border-radius:50%;width:48px;height:48px;font-size:24px;color:var(--on-accent)">${ICON.barbell}</span>
      <div class="grow"><div class="h-s">目標：${GOALS[st.goal][0]}</div><div class="foot">每週 ${st.days} 天・每次 ${st.minutes} 分鐘・${ACCESS[st.equipment][0]}・${LEVELS[st.level][1]}</div></div>
      <span class="chev">${ICON.chev}</span></button>
    <div class="group-label">外觀</div><div class="form-group" style="padding:10px 12px"><div class="seg">${Object.entries(APPEARANCE).map(([k, t]) =>
      `<button data-a="setAppearance" data-v="${k}" aria-pressed="${st.appearance === k}">${t}</button>`).join('')}</div></div>
    <div class="group-label">訓練</div><div class="form-group">
      <div class="fr"><span class="grow">重量單位<span class="foot" style="display:block">訓練中點「重量」可單獨換某個動作</span></span><div class="seg" style="width:120px">${['kg', 'lb'].map((u) => `<button data-a="setUnit" data-v="${u}" aria-pressed="${st.unit === u}">${u}</button>`).join('')}</div></div>
      <div class="fr"><span class="grow">預設組間休息</span><div class="stepper"><button data-a="stepRest" data-d="-15" aria-label="減少">−</button><span class="v">${st.defaultRest} 秒</span><button data-a="stepRest" data-d="15" aria-label="增加">＋</button></div></div>
      <button class="fr" data-a="runGoalSheet"><span class="grow">每週跑步目標</span><span class="sub">${st.runGoal ? `${st.runGoal} 次` : '未設定'}</span><span class="chev">${ICON.chev}</span></button>
      ${sw('sound', '休息結束時嗶聲提醒')}${sw('autoProgress', '自動建議加重')}</div>
    ${NATIVE ? `<div class="group-label">Apple 健康</div><div class="form-group">${sw('health', '和「健康」App 同步')}</div>
    <div class="group-foot">打開之後，新完成的重訓和跑步會寫進「健康」，也會帶入那裡近一年的體重，以及跑步機感應或 Apple Watch 記錄的跑步（跑步機上用走的也算）。跑步的大卡也會一起帶入；App 自己估算的大卡不會寫進「健康」。</div>` : ''}
    ${NATIVE ? `<div class="group-label">自動備份</div><div class="form-group"><button class="fr" data-a="${ui.auto?.folder ? 'autoBackupMenu' : 'chooseBackup'}">
      <span class="grow">${ui.auto?.folder ? `存到「${esc(ui.auto.folder)}」` : '選擇備份資料夾'}</span>
      <span class="sub">${ui.auto?.failed ? '備份失敗' : ui.auto?.last ? `上次 ${Fmt.monthDay(new Date(ui.auto.last))}` : ui.auto?.folder ? '等待第一筆紀錄' : '未開啟'}</span><span class="chev">${ICON.chev}</span></button></div>
    <div class="group-foot">選一次資料夾，之後離開 App 時會自動存一份，一天一份，保留最近 14 份。建議選 iCloud 雲碟，遺失手機也找得回來。</div>` : ''}
    <div class="group-label">動作庫</div><div class="form-group">
      <button class="fr" data-a="customList"><span class="grow">自訂動作管理</span><span class="sub">${S.custom.length} 個</span><span class="chev">${ICON.chev}</span></button>
      ${sw('admin', '管理員模式')}</div>
    <div class="group-foot">打開之後，可以在動作庫刪除重複或有錯的內建動作，之後也能從「已刪除」復原。</div>
    <div class="group-label">其他</div><div class="form-group">
      <button class="fr" data-a="exportCSV"><span class="grow">匯出訓練紀錄（CSV，可用 Excel 開）</span></button>
      <button class="fr" data-a="exportBackup"><span class="grow">備份全部資料（下載檔案）</span><span class="sub">${S.lastBackup ? `上次 ${Fmt.monthDay(new Date(S.lastBackup))}` : '還沒備份過'}</span></button>
      <label class="fr" style="cursor:pointer"><span class="grow">從備份還原</span><input type="file" accept="application/json,.json" data-ch="importBackup" style="display:none"></label>
      ${NATIVE ? '' : `<button class="fr" data-a="installHelp"><span class="grow">如何加到 iPhone 主畫面</span><span class="chev">${ICON.chev}</span></button>`}</div>
    <div class="group-label">關於</div><div class="form-group">
      <div class="fr"><span class="grow">版本</span><span class="sub">${APP_VERSION}</span></div>
      <button class="fr danger" style="color:var(--danger)" data-a="resetAll"><span class="grow">清除所有資料</span></button></div>
    <div class="group-foot">所有資料只存在這支手機的${NATIVE ? ' App ' : '瀏覽器'}裡，不需要註冊帳號。換手機或${NATIVE ? '刪除 App ' : '清除 Safari 資料'}前，記得先「備份全部資料」${NATIVE ? '或打開自動備份' : ''}。</div>`;
}

// ============================================================
// 畫面：新手引導（3 步）
// ============================================================
function vOnboarding(mode) {
  const edit = mode === 'edit';
  if (!ui.ob) {
    const st = S.settings;
    ui.ob = { step: 0, goal: st.goal, level: st.level, days: st.days, minutes: [30, 45, 60].includes(st.minutes) ? st.minutes : 60, equipment: st.equipment, rec: edit ? 'keep' : 'builtin' };
  }
  const o = ui.ob;
  const opt = (field, val, title, desc) => `<button class="option" data-a="ob" data-f="${field}" data-v="${val}" aria-pressed="${String(o[field]) === String(val)}"><div class="t">${title}</div>${desc ? `<div class="d">${desc}</div>` : ''}</button>`;
  let body = '';
  if (o.step === 0) {
    body = `<h1 class="h-xl">先告訴我們<br>你想練成什麼樣子</h1><p class="sub">我們會依你的回答安排課表，之後可在「我的」修改。</p>
      <h2 class="h-s mt16">目標</h2><div class="grid2 mt8">${Object.entries(GOALS).map(([k, [t, d]]) => opt('goal', k, t, d)).join('')}</div>
      <h2 class="h-s mt16">每週可以練幾天</h2><div class="chips fill mt8">${[2, 3, 4, 5, 6].map((d) => `<button class="chip" data-a="ob" data-f="days" data-v="${d}" aria-pressed="${o.days === d}">${d}</button>`).join('')}</div>
      <h2 class="h-s mt16">每次大約多久</h2><div class="chips mt8">${[30, 45, 60].map((m) => `<button class="chip" data-a="ob" data-f="minutes" data-v="${m}" aria-pressed="${o.minutes === m}">${m} 分鐘</button>`).join('')}</div>`;
  } else if (o.step === 1) {
    body = `<h1 class="h-xl">你的經驗與器材</h1>
      <h2 class="h-s mt16">經驗等級</h2><div class="options mt8">${Object.entries(LEVELS).map(([k, [t]]) => opt('level', k, t)).join('')}</div>
      <h2 class="h-s mt16">可用器材</h2><div class="options mt8">${Object.entries(ACCESS).map(([k, [t, d]]) => opt('equipment', k, t, d)).join('')}</div>`;
  } else {
    const mine = S.routines.find((r) => r.source === 'mine');
    body = `<h1 class="h-xl">一週 ${o.days} 練，<br>要照哪個組合？</h1><p class="sub">選好的組合會放進「我的課表」，之後可以在「菜單 → App 推薦」換。</p>
      <div class="options mt16">${edit && mine?.days.length ? opt('rec', 'keep', '維持目前的我的課表', `目前：${esc(mine.name)}，${mine.days.length} 天`) : ''}
      ${opt('rec', 'builtin', `內建菜單・一週 ${o.days} 練`, `${programSummary(o.days)}，依順序輪替`)}
      ${opt('rec', 'auto', '依你的目標安排', `依你剛剛選的目標、${o.days} 天、${o.minutes} 分鐘、${ACCESS[o.equipment][0]}產生`)}</div>
      ${edit && o.rec !== 'keep' && mine?.days.length ? '<p class="foot mt8">我的課表每天的菜單會換成這組，你對它的修改會被取代，訓練紀錄不受影響。</p>' : ''}`;
  }
  const left = o.step > 0 ? `<button class="navbtn" data-a="obStep" data-d="-1">${ICON.back}<span>上一步</span></button>` : edit ? `<button class="navbtn" data-a="obCancel">取消</button>` : '';
  return topbar({ left, right: `<span class="sub small" style="font-weight:700">${o.step + 1} / 3</span>` }) + body +
    `<div class="mt16" style="padding-top:8px"><button class="btn" data-a="${o.step < 2 ? 'obStep' : 'obFinish'}" data-d="1" data-edit="${edit}">${o.step < 2 ? '下一步' : edit ? '儲存' : '開始使用'}</button>
    ${o.step === 0 && !edit ? `<button class="link" style="width:100%;justify-content:center" data-a="obQuick">我有自己的課表，直接使用</button>` : ''}</div>`;
}
function finishOnboarding(edit) {
  const o = ui.ob;
  Object.assign(S.settings, { goal: o.goal, level: o.level, days: o.days, minutes: o.minutes, equipment: o.equipment });
  const r = mineRoutine();
  if (o.rec !== 'keep' || !r.days.length) applyCombo(r, comboOf(o.rec === 'auto' ? 'auto' : 'builtin', o.days));
  activateOnly(r);
  S.settings.onboarded = true;
  ui.ob = null; ui.recDays = null;
  save();
  go(edit ? 'me' : 'today');
}

// ============================================================
// 底部彈出、確認、提示
// ============================================================
function openSheet({ title = '', left = '', right = '', body = '' }) {
  const old = $('#sheet-root .sheet'); // 同一張重畫時不重播動畫，也留在原本捲到的位置
  const top = old?.getAttribute('aria-label') === title ? old.querySelector('.sheet-body')?.scrollTop ?? null : null;
  $('#sheet-root').innerHTML = `<div class="backdrop" data-a="closeSheet"></div>
    <div class="sheet" role="dialog" aria-modal="true" aria-label="${esc(title)}"><div class="sheet-head"><div class="side">${left}</div><div class="title">${title}</div><div class="side right">${right}</div></div>
    <div class="sheet-body">${body}</div></div>`;
  if (top !== null) { $('#sheet-root .sheet').style.animation = 'none'; $('#sheet-root .sheet-body').scrollTop = top; }
  document.body.style.overflow = 'hidden';
}
function closeSheet() { $('#sheet-root').innerHTML = ''; document.body.style.overflow = ''; ui.picker = null; ui.confirm = null; }

/** 拖曳把手：放在 .drow 裡，放開後呼叫 A[action]({ ...dataset, from, to })；鍵盤用上下鍵 */
const dragHandle = (action, i, name, extra = '') =>
  `<button class="icon-btn drag" data-drag="${action}" data-i="${i}" ${extra} aria-label="調整${esc(name)}的順序，按住上下拖曳或用上下鍵">${ICON.grip}</button>`;
const moved = (list, from, to) => { const out = [...list]; out.splice(to, 0, ...out.splice(from, 1)); return out; };

/** 底部動作選單；buttons: [{label, danger, run}] */
function actionSheet(message, buttons) {
  ui.confirm = buttons;
  $('#sheet-root').innerHTML = `<div class="backdrop" data-a="closeSheet"></div>
    <div class="sheet action-sheet" role="dialog" aria-modal="true">${message ? `<div class="msg">${esc(message)}</div>` : ''}
    ${buttons.map((b, i) => `<button class="btn ${b.primary ? '' : 'secondary'} ${b.danger ? 'danger' : ''}" data-a="confirmRun" data-i="${i}">${esc(b.label)}</button>`).join('')}
    <button class="btn secondary" data-a="closeSheet" style="margin-top:12px">取消</button></div>`;
  document.body.style.overflow = 'hidden';
}

let toastTimer;
/** undo 有給就多一顆「復原」，並停留久一點 */
function toast(msg, undo) {
  const el = $('#toast'); el.textContent = msg; ui.toastFn = undo || null;
  if (undo) el.insertAdjacentHTML('beforeend', '<button data-a="toastAction">復原</button>');
  el.classList.add('show');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove('show'), undo || msg.length > 20 ? 6000 : 2400);
}

const isStandalone = () => !!NATIVE || window.navigator.standalone === true || window.matchMedia('(display-mode: standalone)').matches;

function applyTheme() {
  const a = S.settings.appearance;
  if (a === 'system') delete document.documentElement.dataset.theme; else document.documentElement.dataset.theme = a;
  const dark = a === 'dark' || (a === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
  $('#theme-color').setAttribute('content', dark ? '#0E0F12' : '#F4F5F7');
}

// 分享或下載檔案（iPhone 上會跳出分享選單，可存到「檔案」或傳給自己）
/** onDone 只在檔案真的分享或下載後呼叫，中途取消不算 */
async function shareFile(name, text, type, onDone) {
  window.nativeShared = onDone; // App 的分享選單完成後由 Bridge.swift 呼叫
  if (NATIVE) { NATIVE.postMessage({ type: 'share', name, text }); return; }
  const blob = new Blob([text], { type });
  try {
    const file = new File([blob], name, { type });
    if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: name }); onDone?.(); return; }
  } catch (e) { if (e.name === 'AbortError') return; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name;
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  onDone?.();
}

function csvText() {
  const escCsv = (s) => (/[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s);
  const p = (n) => String(n).padStart(2, '0');
  const lines = ['日期,菜單,動作,第幾組,重量(kg),次數,完成,備註,時間(分),距離(km),坡度(%)' + Object.entries(BODY).map(([k, b]) => `,${b[0]}(${b[1] || k})`).join('') + ',大卡'];
  const noBody = Object.keys(BODY).map(() => '');
  const kcalCsv = (x) => String(kcalOf(x) || ''); // 重訓是整次的，只寫在第一組，加總才不會重複
  for (const s of [...S.sessions, ...S.runs, ...S.body].sort((a, b) => a.start - b.start)) {
    const d = new Date(s.start);
    const ds = `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
    if (!s.sets && !s.type) { // 身體數據
      lines.push([ds, '身體數據', '', '', '', '', '是', s.note || '', '', '', '', ...Object.keys(BODY).map((k) => (s[k] > 0 ? String(+s[k].toFixed(2)) : '')), ''].map(escCsv).join(','));
      continue;
    }
    if (!s.sets) { // 跑步
      lines.push([ds, '有氧', RUN_TYPES[s.type] || '跑步', '', '', '', '是', s.note || '', String(+(s.sec / 60).toFixed(2)), s.km ? String(s.km) : '', s.incline ? String(s.incline) : '', ...noBody, kcalCsv(s)].map(escCsv).join(','));
      continue;
    }
    for (const [i, r] of [...s.sets].sort((a, b) => a.order - b.order || a.idx - b.idx).entries()) {
      lines.push([ds, s.title, r.name, String(r.idx + 1), num(r.kg), String(r.reps), r.done ? '是' : '否', r.note || '', '', '', '', ...noBody, i ? '' : kcalCsv(s)].map(escCsv).join(','));
    }
  }
  return '\uFEFF' + lines.join('\n');
}

// ============================================================
// 動作（按鈕）
// ============================================================
const A = {
  go: (d) => go(d.to),
  closeSheet,
  confirmRun(d) { const b = ui.confirm?.[+d.i]; closeSheet(); b?.run(); },
  hideTip() { S.settings.hideInstallTip = true; save(); render(); },

  // 今日
  todayMenu() {
    const res = resolveToday(); const t = getToday(); const btns = [];
    const r = activeRoutine();
    if (r) btns.push({ label: '改練別的部位', run: A.dayPicker });
    if (res.type === 'train') btns.push({ label: '跳過今天', run: () => { Object.assign(t, { skipped: true, overrideDayId: null, forceTrain: false }); save(); render(); } });
    if (Object.keys(t.swaps).length || t.order?.length || t.overrideDayId || t.skipped || t.forceTrain) {
      btns.push({ label: '還原今天的調整', danger: true, run: () => { S.today = null; save(); render(); } });
    }
    actionSheet('今日選項', btns);
  },
  dayPicker() {
    const r = activeRoutine(); if (!r) return;
    openSheet({
      title: '改練別的部位', left: `<button class="navbtn" data-a="closeSheet">取消</button>`,
      body: `<div class="card p0 list">${r.days.map((d) => `<button class="item" data-a="pickDay" data-id="${d.id}"><div class="grow"><div class="name">${esc(d.name)}</div><div class="meta">${esc(d.parts)} · ${dayCountLine(d)}</div></div>${muscleThumb(d.items)}</button>`).join('')}</div>`
    });
  },
  pickDay(d) { Object.assign(getToday(), { overrideDayId: d.id, skipped: false, forceTrain: true, swaps: {}, order: [] }); save(); closeSheet(); render(); },
  forceTrain() { Object.assign(getToday(), { skipped: false, forceTrain: true }); save(); render(); },
  autoPlan() { const r = mineRoutine(); applyProgram(r, S.settings.days); activateOnly(r); save(); render(); toast('已照內建菜單排好我的課表'); },
  exSheet(d) {
    const e = exById(d.id); if (!e) return;
    openSheet({ title: '', right: `<button class="navbtn bold" data-a="closeSheet">關閉</button>`, body: exDetailBody(e) });
  },
  swapSheet(d) {
    let curId, used; // d.i：進行中訓練的第幾個動作；d.item：還沒開始時的菜單項目
    if (d.i != null) {
      used = S.draft.exercises.map((e) => e.exId); curId = used[+d.i];
    } else {
      const res = resolveToday(); if (res.type !== 'train') return;
      const t = getToday();
      const it = res.day.items.find((x) => x.id === d.item); if (!it) return;
      curId = t.swaps[it.id] || it.ex; used = res.day.items.map((x) => t.swaps[x.id] || x.ex);
    }
    const cur = exById(curId); const excluded = new Set(used);
    let opts = allExercises().sort((a, b) => sortIndex(a) - sortIndex(b));
    if (cur) {
      const same = opts.filter((e) => e.part === cur.part && !excluded.has(e.id));
      const slot = same.filter((e) => slotOf(e) === slotOf(cur));
      opts = [...slot, ...same.filter((e) => !slot.includes(e))];
    }
    openSheet({
      title: '換一個動作', left: `<button class="navbtn" data-a="closeSheet">取消</button>`,
      body: `${cur ? `<div class="group-label" style="margin-top:0">目前</div><div class="card">${esc(cur.name)}</div>` : ''}
        <div class="group-label">同部位替代動作</div><div class="card p0 list">${favFirst(opts).map((e) =>
          `<button class="item" data-a="doSwap" ${d.i != null ? `data-i="${d.i}"` : `data-item="${d.item}"`} data-id="${esc(e.id)}"><span class="ex-icon">${exIcon(e)}</span><div class="grow"><div class="name">${pickName(e)}</div><div class="meta">${esc(tagLine(e))}</div></div></button>`).join('')}</div>`
    });
  },
  doSwap(d) {
    if (d.i == null) getToday().swaps[d.item] = d.id;
    else {
      const dr = S.draft; const i = +d.i; const old = dr.exercises[i];
      const done = old.sets.filter((s) => s.done);
      const next = draftEx(exById(d.id), { ...old, sets: old.sets.length - done.length });
      if (done.length) { // 做完的組留在原動作，剩下的組換成新動作
        old.sets = done; dr.exercises.splice(i + 1, 0, next);
        if (dr.cur >= i) dr.cur++;
        toast(`${old.name}已完成的 ${done.length} 組會保留`);
      } else dr.exercises[i] = next;
    }
    save(); closeSheet(); render();
  },
  moveToday(d) {
    const res = resolveToday(); if (res.type !== 'train') return;
    getToday().order = moved(todayItems(res.day).map((it) => it.id), d.from, d.to); save(); render();
  },
  startWorkout(d) {
    unlockAudio();
    const res = resolveToday();
    const day = res.type === 'train' && res.day.id === d.day ? res.day : null;
    if (!day) return;
    const go2 = () => { S.draft = makeDraft(day, res.routine); save(); keepAwake(true); go('workout'); };
    if (S.draft) actionSheet('已經有一個進行中的訓練，要放棄它重新開始嗎？', [{ label: '繼續原本的訓練', primary: true, run: () => go('workout') }, { label: '放棄並重新開始', danger: true, run: go2 }]);
    else go2();
  },

  // 訓練中
  exerciseList() {
    openSheet({
      title: '動作清單', left: `<button class="navbtn" data-a="closeSheet">關閉</button>`,
      body: draftList()
    });
  },
  goEx(d) { closeSheet(); document.activeElement?.blur?.(); S.draft.cur = +d.i; save(); render(); go('workout'); },
  moveEx(d) {
    const dr = S.draft; const cur = dr.exercises[dr.cur];
    dr.exercises = moved(dr.exercises, d.from, d.to);
    dr.cur = Math.max(0, dr.exercises.indexOf(cur)); // 停留在原本正在做的動作
    save(); render();
    if ($('#sheet-root .sheet')) A.exerciseList();
  },
  removeEx(d) {
    const dr = S.draft; const i = +d.i; const ex = dr.exercises[i]; const n = ex.sets.filter((s) => s.done).length;
    actionSheet(`從這次訓練移除「${ex.name}」？${n ? `已完成的 ${n} 組也會一起刪除。` : '課表不會改變。'}`, [{
      label: '移除', danger: true, run: () => {
        dr.exercises.splice(i, 1);
        if (dr.cur > i) dr.cur--;
        dr.cur = clamp(dr.cur, 0, dr.exercises.length - 1);
        save(); render();
      }
    }]);
  },
  toggleSet(d) {
    unlockAudio();
    const dr = S.draft; const idx = clamp(dr.cur, 0, dr.exercises.length - 1); const ex = dr.exercises[idx];
    const s = ex.sets[+d.j];
    // 非徒手動作重量為 0 時，先確認，避免誤存 0 kg 污染紀錄
    if (!d.force && !s.done && !(+s.w > 0) && exById(ex.exId)?.equipment !== '自體重') {
      actionSheet(`第 ${+d.j + 1} 組的重量是 0 ${exUnit(dr, ex)}，要照這樣完成嗎？`, [
        { label: '回去輸入重量', primary: true, run: () => $(`.set-row input[data-in="setW"][data-j="${d.j}"]`)?.focus() },
        { label: '0 也要完成', run: () => A.toggleSet({ ...d, force: 1 }) }
      ]);
      return;
    }
    s.done = !s.done;
    ui.pop = s.done ? `${idx}:${d.j}` : null; // 只讓剛打勾的那一組播放動畫
    if (s.done) {
      const sec = ex.rest > 0 ? ex.rest : S.settings.defaultRest;
      dr.restTotal = sec; dr.restEnd = Date.now() + sec * 1000;
      if (exComplete(ex) && idx + 1 < dr.exercises.length) {
        save(); render();
        setTimeout(() => { if (S.draft === dr && dr.cur === idx && dr.exercises[idx] === ex && dr.exercises[idx + 1]) { dr.cur = idx + 1; save(); render(); } }, 600);
        return;
      }
    } else { dr.restEnd = null; }
    save(); render();
  },
  swapUnit() {
    const dr = S.draft; const cur = dr.exercises[clamp(dr.cur, 0, dr.exercises.length - 1)];
    const from = exUnit(dr, cur), to = from === 'kg' ? 'lb' : 'kg';
    S.units[cur.exId] = to;
    for (const ex of dr.exercises) if (ex.exId === cur.exId) switchUnit(ex, from, to);
    save(); render(); toast(`${cur.name}改用 ${to}，下次會記住`);
  },
  addSet() {
    const ex = S.draft.exercises[S.draft.cur]; const base = ex.sets[ex.sets.length - 1];
    ex.sets.push({ w: base?.w ?? 0, kg: base?.kg, typed: base?.typed, r: base?.r ?? ex.min, done: false, last: '—' }); save(); render();
  },
  removeSet() { const ex = S.draft.exercises[S.draft.cur]; if (ex.sets.length > 1) { ex.sets.pop(); save(); render(); } },
  noteSheet() {
    const ex = S.draft.exercises[S.draft.cur];
    openSheet({
      title: '備註', left: `<button class="navbtn" data-a="closeSheet">取消</button>`, right: `<button class="navbtn bold" data-a="saveNote">完成</button>`,
      body: `<textarea class="input" id="note-input" placeholder="例如：握距加寬、肩膀有點緊">${esc(ex.note)}</textarea>`
    });
    setTimeout(() => $('#note-input')?.focus(), 250);
  },
  saveNote() { S.draft.exercises[S.draft.cur].note = $('#note-input').value.trim(); save(); closeSheet(); render(); },
  restAdj(d) {
    const dr = S.draft; if (!dr.restEnd) return;
    const end = dr.restEnd + (+d.d) * 1000;
    if (end <= Date.now()) { dr.restEnd = null; } else { dr.restEnd = end; dr.restTotal = Math.max(1, dr.restTotal + (+d.d)); }
    save(); $('#rest-slot').innerHTML = restCard();
  },
  restStop() { S.draft.restEnd = null; save(); $('#rest-slot').innerHTML = ''; },
  workoutExit() {
    actionSheet('要離開訓練畫面嗎？', [
      { label: '先回首頁（訓練會保留）', primary: true, run: () => go('today') },
      { label: '放棄這次訓練', danger: true, run: A.discardWorkout }
    ]);
  },
  discardWorkout() {
    actionSheet('放棄這次訓練？紀錄不會儲存。', [{ label: '放棄', danger: true, run: () => { S.draft = null; save(); keepAwake(false); go('today'); } }]);
  },
  workoutFinish() {
    document.activeElement?.blur?.();
    const dr = S.draft; const done = draftDone(dr), total = draftTotal(dr);
    if (done === 0) A.discardWorkout();
    else if (done < total) actionSheet(`還有 ${total - done} 組沒有打勾，要結束訓練嗎？`, [{ label: '結束並儲存', primary: true, run: finishWorkout }]);
    else finishWorkout();
  },
  feeling(d) { const s = S.sessions.find((x) => x.id === d.id); if (s) { s.feeling = s.feeling === d.v ? null : d.v; save(); render(); } },

  // 跑步
  runSheet(d) {
    const r = S.runs.find((x) => x.id === d.id);
    const type = r?.type || S.runs[0]?.type || 'treadmill';
    const date = new Date(r ? r.start : +d.t);
    const field = (k, label, v, mode = 'decimal') => `<label class="field grow"><span>${label}</span><input class="input" name="${k}" inputmode="${mode}" enterkeyhint="done" autocomplete="off" placeholder="0" value="${v || ''}" data-in="runForm"></label>`;
    openSheet({
      title: r ? '編輯跑步' : '記錄跑步', left: `<button class="navbtn" data-a="closeSheet">取消</button>`,
      right: `<button class="navbtn bold" data-a="saveRun">儲存</button>`,
      body: `<form id="run-form" data-id="${r ? esc(r.id) : ''}" data-type="${type}" onsubmit="return false">
        <div class="seg" style="margin-bottom:14px">${Object.entries(RUN_TYPES).map(([k, t]) => `<button type="button" data-a="runType" data-v="${k}" aria-pressed="${k === type}">${t}</button>`).join('')}</div>
        <div class="row">${field('min', '時間（分）', r && Math.floor(r.sec / 60), 'numeric')}${field('sec', '秒（選填）', r && r.sec % 60, 'numeric')}</div>
        <div class="row">${field('km', '距離（公里，選填）', r?.km)}<div class="grow ${type === 'treadmill' ? '' : 'hidden'}" id="run-incline">${field('incline', '坡度（%，選填）', r?.incline)}</div></div>
        ${field('kcal', '大卡（選填，留空會用體重、距離和坡度估算）', r?.kcal, 'numeric')}
        <div class="foot" id="run-pace" style="margin-bottom:12px">${r ? paceText(r.sec, r.km) : ''}</div>
        <label class="field"><span>日期</span><input class="input" type="date" name="date" max="${dateInputValue(new Date())}" value="${dateInputValue(date)}"></label>
        <label class="field"><span>備註（選填）</span><input class="input" name="note" autocomplete="off" placeholder="例如：間歇、膝蓋有點緊" value="${esc(r?.note)}"></label>
        <button type="button" class="btn" data-a="saveRun">儲存</button>
        ${r ? `<button type="button" class="btn secondary danger mt8" data-a="deleteRun" data-id="${esc(r.id)}">刪除這筆跑步</button>` : ''}</form>`
    });
  },
  runGoalSheet() {
    const g = S.settings.runGoal;
    openSheet({
      title: '每週跑步目標', left: `<button class="navbtn" data-a="closeSheet">取消</button>`,
      body: `<p class="foot" style="margin-top:0">一週想跑幾次？每筆跑步紀錄算一次，週一重新計算。</p>
        <div class="grid2">${[1, 2, 3, 4, 5, 6, 7].map((n) => `<button class="chip" data-a="setRunGoal" data-n="${n}" aria-pressed="${g === n}">${n} 次</button>`).join('')}
        <button class="chip" data-a="setRunGoal" data-n="0" aria-pressed="${!g}">不設目標</button></div>`
    });
  },
  setRunGoal(d) { S.settings.runGoal = +d.n; save(); closeSheet(); render(); toast(+d.n ? `目標：每週跑 ${d.n} 次` : '已取消跑步目標'); },
  runType(d) {
    $('#run-form').dataset.type = d.v;
    document.querySelectorAll('[data-a="runType"]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.v === d.v)));
    $('#run-incline').classList.toggle('hidden', d.v !== 'treadmill');
  },
  saveRun() {
    const { id, type } = $('#run-form').dataset; const v = readRunForm();
    if (type !== 'treadmill') v.incline = 0;
    if (!(v.sec > 0 && v.sec < 86400)) { toast('請填跑步時間'); $('#run-form').elements.min.focus(); return; }
    if (!(v.km >= 0 && v.km <= 300)) { toast('距離請填 0–300 公里的數字'); $('#run-form').elements.km.focus(); return; }
    if (!(v.incline >= 0 && v.incline <= 40)) { toast('坡度請填 0–40 的數字'); $('#run-form').elements.incline.focus(); return; }
    if (!(v.kcal >= 0 && v.kcal <= MAX_KCAL)) { toast(`大卡請填 0–${MAX_KCAL} 的數字`); $('#run-form').elements.kcal.focus(); return; }
    const old = S.runs.find((x) => x.id === id); const start = startFrom(v.date, old);
    if (!start) { toast('請選今天或以前的日期'); return; }
    const run = { id: old?.id || uid(), type, start, sec: v.sec, km: v.km, incline: v.incline, kcal: v.kcal, note: v.note, hk: old?.hk };
    S.runs = [run, ...S.runs.filter((x) => x !== old)].sort((a, b) => b.start - a.start);
    if (!run.hk) healthRun(run); // 「健康」裡已經有原本那筆，再寫會重複
    save(); closeSheet(); render(); toast(old ? '已更新跑步紀錄' : `已記錄跑步 ${Fmt.clock(run.sec)}`);
  },
  deleteRun(d) {
    actionSheet('刪除這筆跑步紀錄？刪除後無法復原。', [{ label: '刪除', danger: true, run: () => { const hk = S.runs.find((x) => x.id === d.id)?.hk; if (hk) S.healthSkip.push(hk); S.runs = S.runs.filter((x) => x.id !== d.id); health('delete', { id: d.id }); save(); render(); } }]);
  },

  // 身體數據
  bodyKey(d) { ui.bodyKey = d.v; render(); },
  bodySheet(d) {
    const r = S.body.find((x) => x.id === d.id);
    const field = (k) => `<div class="field grow"><span>${k === 'kg' ? `體重 ${bodyUnitBtn()}` : `${BODY[k][0]}（${bodyUnit(k)}）`}</span><input class="input" name="${k}" aria-label="${BODY[k][0]}" inputmode="decimal" enterkeyhint="done" autocomplete="off" placeholder="${!r && lastBody(k) ? `上次 ${bodyNum(k, lastBody(k))}` : ''}" value="${r?.[k] > 0 ? bodyNum(k, r[k]) : ''}"></div>`;
    openSheet({
      title: r ? '編輯身體數據' : '記錄身體數據', left: `<button class="navbtn" data-a="closeSheet">取消</button>`,
      right: `<button class="navbtn bold" data-a="saveBody">儲存</button>`,
      body: `<form id="body-form" data-id="${r ? esc(r.id) : ''}" onsubmit="return false">
        <p class="foot" style="margin-top:0">填有量的項目就好。</p><div class="grid2" style="align-items:end">${Object.keys(BODY).map(field).join('')}</div>
        <label class="field"><span>日期</span><input class="input" type="date" name="date" max="${dateInputValue(new Date())}" value="${dateInputValue(new Date(r?.start ?? Date.now()))}"></label>
        <label class="field"><span>備註（選填）</span><input class="input" name="note" autocomplete="off" placeholder="例如：早上空腹量" value="${esc(r?.note)}"></label>
        <button type="button" class="btn" data-a="saveBody">儲存</button>
        ${r ? `<button type="button" class="btn secondary danger mt8" data-a="deleteBody" data-id="${esc(r.id)}">刪除這筆身體數據</button>` : ''}</form>`
    });
  },
  /** 換體重單位：自己輸入的數字不變只改單位，帶入的舊紀錄才換算 */
  swapBodyUnit() {
    S.units.body = bodyUnit('kg') === 'kg' ? 'lb' : 'kg'; save(); render();
    const form = $('#body-form'); if (!form) return;
    const el = form.elements.kg; const old = S.body.find((x) => x.id === form.dataset.id)?.kg;
    if (old && el.value === el.defaultValue) el.value = el.defaultValue = bodyNum('kg', old);
    if (el.placeholder) el.placeholder = `上次 ${bodyNum('kg', lastBody('kg'))}`;
    form.querySelector('.unit-btn').outerHTML = bodyUnitBtn();
  },
  saveBody() {
    const form = $('#body-form'); const f = form.elements; const rec = {};
    for (const [k, [name, , min, max]] of Object.entries(BODY)) {
      const raw = f[k].value.trim().replace(',', '.'); if (!raw) continue;
      const v = k === 'kg' ? toKg(Number(raw), bodyUnit(k)) : Number(raw);
      if (!(v >= min && v <= max)) { toast(`${name}請填 ${bodyNum(k, min)}–${bodyNum(k, max)} 的數字`); f[k].focus(); return; }
      rec[k] = v;
    }
    if (!Object.keys(rec).length) { toast('請至少填一項'); return; }
    const old = S.body.find((x) => x.id === form.dataset.id); const start = startFrom(f.date.value, old);
    if (!start) { toast('請選今天或以前的日期'); return; }
    // 一天一筆：那天已經有別的紀錄就合併，這次有填的項目優先
    const same = S.body.find((x) => x !== old && sameDay(x.start, start));
    const item = { ...same, ...rec, hk: rec.kg ? undefined : same?.hk, id: old?.id || same?.id || uid(), start, note: f.note.value.trim() || same?.note || '' };
    S.body = [item, ...S.body.filter((x) => x !== old && x !== same)].sort((a, b) => b.start - a.start);
    save(); closeSheet(); render(); toast(same ? '已合併到當天的紀錄' : old ? '已更新身體數據' : '已記錄身體數據');
  },
  deleteBody(d) {
    actionSheet('刪除這筆身體數據？刪除後無法復原。', [{ label: '刪除', danger: true, run: () => { S.body = S.body.filter((x) => x.id !== d.id); save(); render(); } }]);
  },

  // 菜單
  plansSeg(d) { ui.plansSeg = d.v; render(); },
  recDays(d) { ui.recDays = +d.n; render(); },
  useCombo(d) {
    const n = +d.n; const c = comboOf(d.key, n);
    const cur = S.routines.find((r) => r.source === 'mine');
    const run = (backup) => {
      const r = mineRoutine();
      if (backup) backupToLibrary(r);
      applyCombo(r, c); activateOnly(r); S.settings.days = n;
      ui.plansSeg = 'mine'; save(); render(); toast(`我的課表已換成「${c.name}」`);
    };
    const btns = [{ label: '套用到我的課表', primary: true, run: () => run(false) }];
    if (cur?.days.length) btns.push({ label: '先把目前每天的菜單存到菜單庫，再套用', run: () => run(true) });
    actionSheet(`把我的課表換成「${c.title}」？每天的菜單會換成：${comboSummary(c)}。你對我的課表的修改會被取代，訓練紀錄不受影響。`, btns);
  },
  activate(d) { S.routines.forEach((r) => { r.active = r.id === d.id; }); save(); render(); toast('已切換課表'); },
  createMine() {
    const r = { id: uid(), name: '我的課表', subtitle: '依順序輪替，練完自動換下一天', source: 'mine', active: false, next: 0, created: Date.now(), days: [] };
    S.routines.push(r); A.addDay({ id: r.id });
  },
  addDay(d) {
    const r = S.routines.find((x) => x.id === d.id);
    const day = { id: uid(), name: '新菜單', parts: '', weekdays: [], items: [] };
    setDays(r, [...r.days, day]); save(); closeSheet(); go(`day/${r.id}/${day.id}`);
  },
  toggleWd(d) {
    const { d: day } = findDay(d.rid, d.did); const w = +d.w;
    day.weekdays = day.weekdays.includes(w) ? day.weekdays.filter((x) => x !== w) : [...day.weekdays, w].sort();
    save(); render();
  },
  moveItem(d) {
    const { d: day } = findDay(d.rid, d.did);
    day.items = moved(day.items, d.from, d.to); save(); render();
  },
  setNext(d) { const { r, d: day } = findDay(d.rid, d.did); r.next = r.days.indexOf(day); save(); render(); toast('已設為下一次'); },
  deleteDay(d) {
    const { r, d: day } = findDay(d.rid, d.did);
    actionSheet(`刪除「${day.name}」？`, [{
      label: '刪除', danger: true, run: () => {
        setDays(r, r.days.filter((x) => x.id !== day.id));
        save(); go(r.source === 'library' ? 'menus' : 'plans');
      }
    }]);
  },
  stepItem(d) {
    const { d: day } = findDay(d.rid, d.did); const it = day.items.find((x) => x.id === d.iid); const delta = +d.d;
    if (d.f === 'sets') it.sets = clamp(it.sets + delta, 1, 10);
    if (d.f === 'min') { it.min = clamp(it.min + delta, 1, 50); if (it.max < it.min) it.max = it.min; }
    if (d.f === 'max') { it.max = clamp(it.max + delta, 1, 50); if (it.min > it.max) it.min = it.max; }
    if (d.f === 'rest') it.rest = clamp(it.rest + delta * 15, 30, 180);
    save(); render();
  },
  deleteItem(d) {
    const { d: day } = findDay(d.rid, d.did);
    day.items = day.items.filter((x) => x.id !== d.iid); save(); go(`day/${d.rid}/${d.did}`);
  },
  // 菜單庫
  menuPicker() { ui.menuFilter = '全部'; openMenuPicker(); },
  menuFilter(d) { ui.menuFilter = d.v; render(); },
  menuPickFilter(d) {
    ui.menuFilter = d.v;
    document.querySelectorAll('[data-a="menuPickFilter"]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.v === d.v)));
    $('#menu-pick-list').innerHTML = menuListHTML(d.v, { pick: true });
  },
  addMenu(d) {
    const m = menuById(d.id); if (!m) return;
    const r = mineRoutine(); const day = copyDay(m, { weekdays: [] });
    if (usesWeekdays(r.days)) { const w = bestWeekday(r.days, day); if (w) day.weekdays = [w]; }
    ui.add = { day, pos: r.days.length && !usesWeekdays(r.days) ? bestPos(r.days, day) : r.days.length };
    openAddPreview();
  },
  addMove(d) { ui.add.pos = d.to; openAddPreview(); },
  addWd(d) { ui.add.day.weekdays = [+d.w]; openAddPreview(); },
  addConfirm() {
    const r = mineRoutine(); const { day, pos } = ui.add; const undo = { rid: r.id, did: day.id, name: r.name, subtitle: r.subtitle };
    insertDay(r, day, pos); ui.add = null; ui.plansSeg = 'mine'; save(); closeSheet();
    if (route().name === 'plans') render(); else go('plans');
    toast(`已加入${shortDayName(day.name)}，現在一週 ${r.days.length} 練`, () => {
      const { r: cur, d: added } = findDay(undo.rid, undo.did); if (!added) return;
      setDays(cur, cur.days.filter((x) => x.id !== undo.did)); Object.assign(cur, { name: undo.name, subtitle: undo.subtitle });
      save(); if (route().name === 'plans') render(); else go('plans'); toast('已復原');
    });
  },
  orderSheet() { openOrderSheet(); },
  moveDay(d) {
    const r = mineRoutine();
    setDays(r, moved(r.days, d.from, d.to)); save(); render(); openOrderSheet();
  },
  toastAction() { const f = ui.toastFn; ui.toastFn = null; $('#toast').classList.remove('show'); f?.(); },
  newMenu() {
    const lib = libraryOf(); const day = { id: uid(), name: '新菜單', parts: '', weekdays: [], items: [] };
    lib.days.push(day); save(); go(`day/${lib.id}/${day.id}`);
  },
  copyPreset(d) {
    const m = menuById(d.id); if (!m) return;
    const lib = libraryOf(); const day = copyDay(m, { weekdays: [] });
    lib.days.push(day); save(); go(`day/${lib.id}/${day.id}`); toast('已複製到菜單庫，可以直接修改');
  },
  saveToLibrary(d) {
    const { d: day } = findDay(d.rid, d.did); if (!day) return;
    const lib = libraryOf();
    const same = lib.days.find((x) => x.name.trim() === day.name.trim());
    const add = () => { lib.days.push(copyDay(day, { weekdays: [] })); save(); render(); toast(`已存到菜單庫：${day.name}`); };
    if (!same) { add(); return; }
    actionSheet(`菜單庫已經有「${day.name}」了`, [
      { label: '用這天的內容更新它', primary: true, run: () => { Object.assign(same, { parts: day.parts, items: copyItems(day.items) }); save(); toast('已更新菜單庫裡的菜單'); } },
      { label: '另存一份新的', run: add }
    ]);
  },
  pickerOpen(d) { ui.picker = { mode: d.mode, rid: d.rid, did: d.did, iid: d.iid, live: !!d.live, sel: [], part: null, q: '' }; openPicker(); },
  pickerPart(d) {
    ui.picker.part = d.v === '全部' ? null : d.v;
    $('#picker-parts').innerHTML = pickerChips(); showSubs('pickerPart', d.v);
    $('#picker-list').innerHTML = pickerHTML();
  },
  pickerTap(d) {
    const p = ui.picker; const { d: day } = findDay(p.rid, p.did);
    if (p.mode === 'replace') {
      const it = day.items.find((x) => x.id === p.iid); if (it) it.ex = d.id;
      save(); closeSheet(); render(); return;
    }
    p.sel = p.sel.includes(d.id) ? p.sel.filter((x) => x !== d.id) : [...p.sel, d.id];
    $('#picker-list').innerHTML = pickerHTML();
    $('#picker-done').textContent = `加入（${p.sel.length}）`;
  },
  pickerDone() {
    const p = ui.picker; const { d: day } = findDay(p.rid, p.did);
    for (const id of p.sel) {
      const plan = { sets: 3, min: 8, max: 12, rest: S.settings.defaultRest };
      if (p.live) S.draft.exercises.push(draftEx(exById(id), plan));
      else day.items.push({ id: uid(), ex: id, ...plan });
    }
    save(); closeSheet(); render(); if (p.sel.length) toast(`已加入 ${p.sel.length} 個動作`);
  },

  // 動作庫
  libFilter(d) { ui.libFilter = d.v; render(); showSubs('libFilter', d.v); },
  fav(d) {
    S.favs = isFav(d.id) ? S.favs.filter((x) => x !== d.id) : [...S.favs, d.id]; save();
    if (route().name === 'library') $('#lib-list').innerHTML = libList(); else render();
  },
  saveCustom() {
    const f = $('#custom-form'); const v = (n) => f.elements[n].value.trim();
    if (!v('name')) { toast('請填中文名稱'); f.elements.name.focus(); return; }
    const lines = (s) => s.split('\n').map((x) => x.trim()).filter(Boolean);
    const e = { id: 'custom-' + uid(), key: '', name: v('name'), en: v('en'), part: v('part'), secondary: v('secondary'), equipment: v('equipment'), steps: lines(v('steps')), mistakes: lines(v('mistakes')), custom: true, created: Date.now() };
    e.key = e.id;
    S.custom.push(e); save(); ui.libFilter = '自訂'; ui.libSearch = ''; go('library'); toast('已新增自訂動作');
  },
  deleteCustom(d) {
    const e = exById(d.id);
    actionSheet(`刪除「${e.name}」？菜單中用到它的地方會一起移除，過去紀錄會保留名稱。`, [{
      label: '刪除', danger: true, run: () => {
        S.custom = S.custom.filter((x) => x.id !== d.id);
        S.favs = S.favs.filter((x) => x !== d.id); delete S.units[d.id];
        dropFromMenus(d.id);
        save(); toLibrary();
      }
    }]);
  },
  deleteEx(d) {
    const e = exById(d.id); if (e.custom) { A.deleteCustom(d); return; }
    const n = S.routines.reduce((a, r) => a + r.days.filter((day) => day.items.some((it) => it.ex === d.id)).length, 0);
    actionSheet(`從動作庫刪除「${e.name}」？${n ? `你的菜單有 ${n} 天用到它，會一起移除。` : ''}過去的紀錄會保留，之後可以從「已刪除」復原。`, [{
      label: '刪除', danger: true, run: () => {
        S.hidden.push(d.id); const putBack = dropFromMenus(d.id); save(); toLibrary();
        toast(`已刪除「${e.name}」`, () => { S.hidden = S.hidden.filter((x) => x !== d.id); putBack(); save(); render(); toast('已復原'); });
      }
    }]);
  },
  restoreEx(d) {
    S.hidden = S.hidden.filter((x) => x !== d.id); save(); render(); toast(`「${exById(d.id).name}」已放回動作庫`);
  },
  customList() { ui.libFilter = '自訂'; ui.libSearch = ''; go('library'); },

  // 紀錄
  chartMode(d) { ui.chartMode = d.v; render(); },
  histMonth(d) { const m = ui.histMonth; ui.histMonth = new Date(m.getFullYear(), m.getMonth() + (+d.d), 1); ui.histSel = null; render(); },
  histDay(d) { const t = new Date(+d.t); ui.histSel = ui.histSel && sameDay(ui.histSel, t) ? null : t; render(); },
  deleteSession(d) {
    actionSheet('刪除這筆訓練紀錄？刪除後無法復原。', [{ label: '刪除', danger: true, run: () => { S.sessions = S.sessions.filter((s) => s.id !== d.id); health('delete', { id: d.id }); save(); go('history'); } }]);
  },

  // 我的
  editProfile() { ui.ob = null; go('onboarding/edit'); },
  setAppearance(d) { S.settings.appearance = d.v; save(); applyTheme(); render(); },
  setUnit(d) { S.settings.unit = d.v; save(); render(); },
  stepRest(d) { S.settings.defaultRest = clamp(S.settings.defaultRest + (+d.d), 30, 180); save(); render(); },
  exportCSV() {
    if (!S.sessions.length && !S.runs.length && !S.body.length) { toast('還沒有紀錄'); return; }
    shareFile('今天練什麼-訓練紀錄.csv', csvText(), 'text/csv');
  },
  exportBackup() {
    const d = new Date(); const p = (n) => String(n).padStart(2, '0');
    shareFile(`今天練什麼-備份-${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}.json`, JSON.stringify({ app: 'todayWorkout', exported: d.toISOString(), data: S }), 'application/json', () => {
      S.lastBackup = d.getTime(); S.backupSnooze = 0; save(); render(); toast('已備份全部資料');
    });
  },
  chooseBackup() { ui.autoAsked = true; autoBackup('choose'); },
  autoBackupMenu() {
    actionSheet(`自動備份到「${ui.auto.folder}」`, [
      { label: '立即備份', primary: true, run: () => { ui.autoAsked = true; autoBackup('now'); } },
      { label: '換一個資料夾', run: () => A.chooseBackup() },
      { label: '關閉自動備份', danger: true, run: () => { ui.autoAsked = false; autoBackup('off'); } }
    ]);
  },
  snoozeBackup() { S.backupSnooze = Date.now() + 3 * 86400000; save(); render(); toast('3 天後再提醒'); },
  installHelp() {
    openSheet({
      title: '加到 iPhone 主畫面', right: `<button class="navbtn bold" data-a="closeSheet">好</button>`,
      body: `<ol style="padding-left:20px;line-height:1.8"><li>用 <b>Safari</b> 打開這個網址（其他瀏覽器在 iOS 16.4 以上也可以）。</li>
        <li>點下方工具列的 ${ICON.share}「分享」。</li><li>往下滑，點「<b>加入主畫面</b>」→「新增」。</li>
        <li>之後從主畫面的「今天練什麼」圖示打開，就會是全螢幕、可離線使用。</li></ol>
        <p class="foot">提醒：從主畫面打開的 App 和 Safari 分頁的資料是分開的。請在主畫面版本裡開始記錄。</p>`
    });
  },
  resetAll() {
    actionSheet('清除所有資料？課表、紀錄、自訂動作都會刪除，無法復原。建議先備份。', [{
      label: '全部清除', danger: true, run: () => { localStorage.removeItem(STORE_KEY); location.hash = ''; location.reload(); }
    }]);
  },

  // 新手引導
  ob(d) {
    const o = ui.ob; const v = d.v;
    o[d.f] = d.f === 'days' || d.f === 'minutes' ? +v : v;
    render();
  },
  obStep(d) { ui.ob.step = clamp(ui.ob.step + (+d.d), 0, 2); render(); },
  obCancel() { ui.ob = null; go('me'); },
  obFinish(d) { finishOnboarding(d.edit === 'true'); },
  obQuick() { ui.ob.rec = 'builtin'; finishOnboarding(false); }
};

// 輸入框（不重畫整頁，避免鍵盤收起）
const IN = {
  setW(v, d) {
    const sets = S.draft.exercises[S.draft.cur].sets; const j = +d.j; const s = sets[j];
    const n = parseFloat(v.replace(',', '.')); const old = s.w; s.w = isNaN(n) ? 0 : n; s.typed = true; delete s.kg;
    // 後面「還沒完成、且還是舊值」的組，自動沿用這一組的重量
    sets.forEach((t, k) => {
      if (k > j && !t.done && +t.w === +old) {
        t.w = s.w; t.typed = true; delete t.kg;
        const el = document.querySelector(`.set-row input[data-in="setW"][data-j="${k}"]`);
        if (el) el.value = s.w ? num(s.w) : '';
      }
    });
    save();
  },
  setR(v, d) { const s = S.draft.exercises[S.draft.cur].sets[+d.j]; const n = parseInt(v, 10); s.r = isNaN(n) ? 0 : n; save(); },
  dayName(v, d) { findDay(d.rid, d.did).d.name = v; save(); },
  dayParts(v, d) { findDay(d.rid, d.did).d.parts = v; save(); },
  runForm() { const v = readRunForm(); $('#run-pace').textContent = paceText(v.sec, v.km); },
  libSearch(v) { ui.libSearch = v; $('#lib-list').innerHTML = libList(); },
  pickerSearch(v) { ui.picker.q = v; $('#picker-list').innerHTML = pickerHTML(); }
};
const CH = {
  setting(el, d) { S.settings[d.k] = el.checked; save(); if (d.k === 'sound' && el.checked) { unlockAudio(); beep(); } if (d.k === 'health' && el.checked) { ui.healthAsked = true; healthSync(); } },
  chartEx(el) { ui.chartEx = el.value; render(); },
  importBackup(el) {
    const file = el.files?.[0]; if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const obj = JSON.parse(reader.result); const data = obj.data || obj;
        if (!data.settings || !Array.isArray(data.routines) || !Array.isArray(data.sessions)) throw new Error('格式不對');
        actionSheet(`還原備份？目前手機上的資料會被取代（備份內有 ${data.sessions.length} 筆訓練紀錄、${data.runs?.length || 0} 筆跑步紀錄、${data.body?.length || 0} 筆身體數據）。`, [{
          label: '還原', danger: true, run: () => {
            const dd = defaults(); S = migrate({ ...dd, v: data.v || 1, ...data, settings: { ...dd.settings, ...data.settings } });
            S.lastBackup = Date.parse(obj.exported) || S.lastBackup; // 這份檔案本身就是備份
            save(); applyTheme(); go('today'); render(); toast('已還原備份');
          }
        }]);
      } catch (e) { toast('無法讀取這個檔案：' + e.message); }
      el.value = '';
    };
    reader.readAsText(file);
  }
};

document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-a]');
  if (!el || el.disabled) return;
  const fn = A[el.dataset.a];
  if (fn) { e.preventDefault(); fn(el.dataset, el, e); }
});
// ---------- 按住把手上下拖曳排序 ----------
let drag = null;
document.addEventListener('pointerdown', (e) => {
  const el = e.target.closest('[data-drag]');
  if (!el || drag || e.button) return;
  const row = el.closest('.drow'); const rows = [...row.parentElement.querySelectorAll('.drow')];
  const box = row.closest('.sheet-body') || document.scrollingElement;
  el.setPointerCapture(e.pointerId);
  drag = { el, row, rows, box, id: e.pointerId, from: rows.indexOf(row), to: rows.indexOf(row), y0: e.clientY, y: e.clientY, s0: box.scrollTop,
    at: rows.map((x) => { const b = x.getBoundingClientRect(); return { top: b.top, bottom: b.bottom, mid: (b.top + b.bottom) / 2 }; }) };
  row.classList.add('dragging');
  requestAnimationFrame(dragFrame);
});
document.addEventListener('pointermove', (e) => { if (drag?.id === e.pointerId) drag.y = e.clientY; });
document.addEventListener('pointerup', (e) => { if (drag?.id === e.pointerId) { drag.y = e.clientY; dragPlace(); dragEnd(true); } });
for (const t of ['pointercancel', 'lostpointercapture']) document.addEventListener(t, (e) => { if (drag?.id === e.pointerId) dragEnd(false); });
function dragPlace() {
  const { rows, at, from, box } = drag; const me = at[from]; const h = me.bottom - me.top;
  const dy = clamp(drag.y - drag.y0 + box.scrollTop - drag.s0, at[0].top - me.top, at[at.length - 1].bottom - me.bottom);
  // 用前緣越過對方中線來判斷，高矮不同的列也排得到頭尾
  let to = from;
  at.forEach((r, i) => { if (i > from && me.bottom + dy > r.mid) to = i; });
  if (to === from) to = at.findIndex((r, i) => i === from || me.top + dy < r.mid);
  drag.to = to;
  rows.forEach((x, i) => { x.style.transform = `translateY(${i === from ? dy : i > from && i <= to ? -h : i < from && i >= to ? h : 0}px)`; });
}
/** 每一格更新位置；拖到上下邊緣時自動捲動 */
function dragFrame() {
  if (!drag) return;
  const sheet = drag.box !== document.scrollingElement; const b = drag.box.getBoundingClientRect();
  const top = (sheet ? b.top : 0) + 60, bottom = (sheet ? b.bottom : $('#tabbar').getBoundingClientRect().top) - 60;
  if (drag.y !== drag.y0) drag.box.scrollTop += drag.y < top ? -8 : drag.y > bottom ? 8 : 0;
  dragPlace(); requestAnimationFrame(dragFrame);
}
function dragEnd(commit) {
  const { el, row, rows, from, to } = drag; drag = null;
  row.classList.remove('dragging'); rows.forEach((x) => { x.style.transform = ''; });
  if (commit && to !== from) A[el.dataset.drag]({ ...el.dataset, from, to });
}
document.addEventListener('keydown', (e) => {
  const el = e.target.closest?.('[data-drag]'); const step = { ArrowUp: -1, ArrowDown: 1 }[e.key];
  if (!el || !step || drag) return;
  e.preventDefault();
  const from = +el.dataset.i, to = from + step; const { drag: action } = el.dataset;
  if (to < 0 || to >= el.closest('.drow').parentElement.querySelectorAll('.drow').length) return;
  A[action]({ ...el.dataset, from, to }); document.querySelector(`[data-drag="${action}"][data-i="${to}"]`)?.focus();
});
document.addEventListener('input', (e) => {
  const el = e.target.closest('[data-in]');
  if (el) IN[el.dataset.in]?.(el.value, el.dataset, el);
});
document.addEventListener('change', (e) => {
  const el = e.target.closest('[data-ch]');
  if (el) CH[el.dataset.ch]?.(el, el.dataset);
});
// 在數字輸入框按「完成」收起鍵盤
document.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.matches('.set-row input, .bare, #run-form input, #body-form input')) e.target.blur(); });
// 點進輸入框時全選，方便直接改數字
document.addEventListener('focusin', (e) => { if (e.target.matches('.set-row input')) setTimeout(() => e.target.select(), 0); });

window.addEventListener('hashchange', () => { closeSheet(); render(); });
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') {
    healthSync(); ui.autoAsked = false; autoBackup('status');
    if (S.draft && route().name === 'workout') keepAwake(true);
    if (S.today && S.today.dayKey !== dayKey() && route().name === 'today') render(); // 過了午夜
  }
});
window.matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', applyTheme);

// ============================================================
// 啟動
// ============================================================
S = loadState();
if (!S) { S = defaults(); seed(); save(); }
applyTheme();
render();
syncNative();
healthSync(); autoBackup('status');
if (S.draft && route().name === 'workout') keepAwake(true);

// 請瀏覽器不要自動清掉資料
navigator.storage?.persist?.().catch(() => {});
if (!NATIVE && 'serviceWorker' in navigator && location.protocol !== 'file:') {
  window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch((e) => console.warn('SW', e)));
}

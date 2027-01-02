// 動作示意動畫：火柴人只記「起始」a 和「最深」b 兩個姿勢（關節角度），在兩者之間來回播放。
// 角度單位是度：0 = 向右（人臉朝右）、90 = 向下、-90 = 向上、180 = 向左。數字照字面內插，所以 90→190 會經過 135。
// t 軀幹（髖→頸）、th 大腿、sh 小腿、ft 腳掌、ua 上臂、fa 前臂、hn 手掌（hand: true 才畫）。
// th2/sh2/ft2、ua2/fa2 是另一側的腳和手（淡色）；as/fs/ts 是上臂、前臂、大腿的投影長度比例（側向動作用，可為負）。
// so 是肩膀沿軀幹往下的位移（聳肩用）。on + at：把哪個關節固定在畫布上的哪一點（地板 y=130）。
// front: true 是正面視角，左右手腳對稱。w 是器材：bar 槓片、db 啞鈴、grip 握把、wheel 健腹輪。
// load: 'back' / 'front' 把槓放在上背或鎖骨前；cable 是滑輪的位置，cableTo 是繩子連到哪個關節（預設是手）。
const L = { t: 38, th: 30, sh: 30, ft: 11, ua: 19, fa: 18, hn: 7, head: 11 };
const DEF = { on: 'ankle', at: [100, 126], t: -90, th: 90, sh: 90, ft: 0, ua: 82, fa: 88, hn: 0, hd: 0, as: 1, fs: 1, ts: 1, so: 0 };
const R = { bar: 10, db: 5.5, grip: 3.5, wheel: 7 };
const N = 8; // 單程的中間影格數

const bench = (x1, x2, y) => `<rect class="prop-fill" x="${x1}" y="${y}" width="${x2 - x1}" height="6" rx="3"/><path class="prop" d="M${x1 + 8} ${y + 6}V130M${x2 - 8} ${y + 6}V130"/>`;
const pad = (d) => `<path class="pad" d="${d}"/>`;
const hbar = (x1, x2, y) => pad(`M${x1} ${y}H${x2}`);
const SEAT = bench(80, 112, 98);
const BACKREST = pad('M93 94V58');

// 常用的身體姿勢
const STAND = {};
const FRONT = { on: 'hip', at: [100, 66] };
const SEATED = { on: 'hip', at: [100, 96], th: 0, sh: 90 };
const SEATED_FRONT = { on: 'hip', at: [100, 88], th: 80, ts: 0.35, sh: 92, ft: 10 };
const LYING = { on: 'hip', at: [112, 83], t: 180, th: 30, sh: 80 };
const INCLINE = { on: 'hip', at: [110, 90], t: -145, th: 15, sh: 95 };
const HINGE = { th: 70, sh: 100, t: -40 };
const PUSHUP = { on: 'wrist', at: [130, 126], t: -17, th: 163, sh: 163, ft: 95 };
const SQUAT_LOW = { th: 10, sh: 120, t: -50 };
const BENCH_PROPS = bench(40, 140, 88);
const INCLINE_PROPS = bench(92, 126, 93) + pad('M106 95L74 72');

const BENCH = { props: BENCH_PROPS, w: 'bar', a: { ...LYING, ua: -90, fa: -90 }, b: { ua: 110, fa: -70 } };
const INCLINE_PRESS = { props: INCLINE_PROPS, w: 'db', a: { ...INCLINE, ua: -90, fa: -90 }, b: { ua: 110, fa: -70 } };
const SHOULDER_PRESS = { props: SEAT + BACKREST, w: 'grip', a: { ...SEATED, ua: 100, fa: -85 }, b: { ua: -85, fa: -88 } };
const LAT_PULLDOWN = { props: bench(80, 112, 98) + pad('M122 88h1'), w: 'grip', cable: [100, 4], a: { ...SEATED, t: -100, ua: -80, fa: -80 }, b: { ua: 110, fa: -60 } };
const CABLE_ROW = {
  props: bench(55, 95, 111) + pad('M141 98V126'), w: 'grip', cable: [178, 100],
  a: { on: 'hip', at: [75, 108], t: -70, th: -5, sh: 20, ft: -70, ua: 25, fa: 20 }, b: { t: -95, ua: 150, fa: 0 }
};
const PULL_UP = { noFloor: true, props: hbar(70, 130, 14), a: { on: 'wrist', at: [100, 14], ua: -90, fa: -90, th: 95, sh: 130, ft: 100 }, b: { ua: 80, fa: -90 } };
const BB_ROW = { w: 'bar', a: { ...HINGE, ua: 90, fa: 90 }, b: { ua: 170 } };
const RDL = { w: 'bar', a: {}, b: { th: 65, sh: 95, t: -35, ua: 110, fa: 110 } };
const BACK_SQUAT = { w: 'bar', load: 'back', a: { ua: 150, fa: -30 }, b: { ...SQUAT_LOW, ua: 190, fa: 10 } };
const LATERAL = { front: true, w: 'db', a: { ...FRONT, th: 86, ua: 80, fa: 85 }, b: { ua: 0, fa: 8 } };
const REAR_FLY = { front: true, w: 'grip', a: { ...FRONT, th: 86, ua: 0, fa: 0, as: 0.15, fs: 0.15 }, b: { as: 1, fs: 1 } };
const CURL = { w: 'db', a: { ua: 92, fa: 85 }, b: { fa: -75 } };
const PUSHDOWN = { w: 'grip', cable: [128, 4], a: { t: -80, ua: 95, fa: -10 }, b: { fa: 90 } };
const CALF = { props: '<rect class="prop-fill" x="104" y="123" width="30" height="7" rx="2"/>', a: { on: 'toe', at: [114, 121], ft: -15 }, b: { ft: 45 } };
const PUSH_UP = { a: { ...PUSHUP, ua: 90, fa: 90 }, b: { t: -11, th: 169, sh: 169, ua: 140, fa: 51 } };

export const POSES = {
  // 胸
  bench: BENCH,
  db_bench: { ...BENCH, w: 'db' },
  smith_bench: BENCH,
  close_grip_bench: BENCH,
  incline_db_press: INCLINE_PRESS,
  incline_bench: { ...INCLINE_PRESS, w: 'bar' },
  incline_chest_press: { ...INCLINE_PRESS, w: 'grip' },
  decline_bench: {
    props: pad('M72 99L118 88') + pad('M146 112h1') + '<path class="prop" d="M95 96V130"/>', w: 'bar',
    a: { on: 'hip', at: [112, 82], t: 165, th: -10, sh: 80, ft: -10, ua: -90, fa: -90 }, b: { ua: 110, fa: -70 }
  },
  chest_press: { props: SEAT + BACKREST, w: 'grip', a: { ...SEATED, ua: 115, fa: -15 }, b: { ua: 10, fa: 0 } },
  // 椅背後仰，往前下方推
  decline_chest_press: { props: SEAT + pad('M91 92L80 60'), w: 'grip', a: { ...SEATED, t: -108, ua: 130, fa: 0 }, b: { ua: 32, fa: 28 } },
  pec_deck: { front: true, props: SEAT, a: { ...SEATED_FRONT, ua: 0, fa: -90 }, b: { as: -0.45 } },
  db_fly: { props: BENCH_PROPS, w: 'db', a: { ...LYING, ua: -90, fa: -86 }, b: { as: -0.08, fs: -0.08 } },
  cable_fly: { front: true, w: 'grip', cable: [165, 40], a: { ...FRONT, th: 86, ua: -10, fa: 5 }, b: { ua: 15, fa: 20, as: 0.1, fs: 0.1 } },
  low_cable_fly: { front: true, w: 'grip', cable: [150, 124], a: { ...FRONT, th: 86, ua: 70, fa: 70 }, b: { ua: -15, fa: -20, as: 0.2, fs: 0.2 } },
  push_up: PUSH_UP,
  diamond_push_up: PUSH_UP,
  incline_push_up: {
    props: bench(120, 175, 94),
    a: { on: 'wrist', at: [140, 92], t: -40, th: 140, sh: 140, ft: 60, ua: 90, fa: 90 }, b: { t: -25, th: 155, sh: 155, ua: 190, fa: 75 }
  },
  dips: {
    props: hbar(86, 116, 52) + '<path class="prop" d="M101 52V130"/>',
    a: { on: 'wrist', at: [100, 50], t: -80, ua: 90, fa: 90, th: 100, sh: 165, ft: 100 }, b: { t: -70, ua: 180, fa: 80 }
  },
  db_pullover: {
    props: bench(54, 86, 90), w: 'db',
    a: { on: 'hip', at: [108, 92], t: 189, th: 10, sh: 90, ua: -90, fa: -85 }, b: { ua: -182, fa: -178 }
  },

  // 背
  lat_pulldown: LAT_PULLDOWN,
  neutral_pulldown: LAT_PULLDOWN,
  single_arm_pulldown: { ...LAT_PULLDOWN, a: { ...LAT_PULLDOWN.a, ua2: 75, fa2: 25 } },
  // 趴在斜墊上，從下往後上方拉
  chest_supported_row: {
    props: pad('M92 71L113 53') + '<path class="prop" d="M102 63V130"/>', w: 'grip',
    a: { at: [62, 126], th: 115, sh: 105, t: -40, hd: -10, ua: 90, fa: 90 }, b: { ua: 185, fa: 95 }
  },
  // 坐直，靠著直立的墊子水平往後拉
  machine_row: { props: SEAT + pad('M111 86L113 62'), w: 'grip', a: { ...SEATED, t: -85, ua: 10, fa: 5 }, b: { ua: 160, fa: 5 } },
  // 反手：手肘從身體前方貼著往下拉
  underhand_pulldown: { ...LAT_PULLDOWN, b: { ua: 75, fa: -75 } },
  // 寬握：手肘往外打開，側面看上臂變短，拉到胸口
  wide_cable_row: { ...CABLE_ROW, b: { t: -95, ua: 172, as: 0.6, fa: 8 } },
  // 正面：雙手寬握，兩側的力臂往下壓
  wide_pulldown_machine: {
    front: true, props: SEAT + hbar(86, 114, 91) + '<path class="prop" d="M172 38V130M28 38V130"/>', w: 'grip', cable: [172, 38],
    a: { ...SEATED_FRONT, ua: -55, fa: -70 }, b: { ua: 65, fa: -55 }
  },
  // 從前下方往腰側拉，力臂的轉軸在上方
  low_row: {
    props: SEAT + pad('M111 86L113 62') + '<path class="prop" d="M160 130V22H140"/>', w: 'grip', cable: [140, 22],
    a: { ...SEATED, t: -85, ua: 40, fa: 35 }, b: { ua: 140, fa: 25 }
  },
  // 從頭部前上方往斜下後方拉
  high_row: {
    props: SEAT + pad('M122 88h1') + '<path class="prop" d="M158 130V46L140 26"/>', w: 'grip',
    a: { ...SEATED, t: -82, ua: -45, fa: -45 }, b: { t: -95, ua: 130, fa: -35 }
  },
  seated_cable_row: CABLE_ROW,
  cable_row: CABLE_ROW,
  pull_up: PULL_UP,
  chin_up: PULL_UP,
  barbell_row: BB_ROW,
  t_bar_row: BB_ROW,
  db_row: {
    props: bench(30, 112, 103), w: 'db',
    a: { at: [70, 126], th: 60, sh: 100, t: -5, th2: 80, sh2: 180, ft2: 180, ua2: 90, fa2: 90, ua: 95, fa: 95 }, b: { ua: 170 }
  },
  deadlift: { w: 'bar', a: { th: 15, sh: 110, t: -20, ua: 100, fa: 100 }, b: { th: 90, sh: 90, t: -90, ua: 90, fa: 90 } },
  straight_arm_pulldown: { w: 'grip', cable: [150, 8], a: { th: 80, sh: 95, t: -70, ua: -45, fa: -40 }, b: { ua: 95, fa: 92 } },
  inverted_row: {
    props: hbar(104, 140, 70) + '<path class="prop" d="M136 70V130"/>',
    a: { at: [23, 124], t: -10, th: 170, sh: 170, ft: -80, ua: -90, fa: -90 }, b: { t: -25, th: 155, sh: 155, ua: -121, fa: 12 }
  },
  back_extension: {
    props: pad('M108 83h1') + pad('M55 124h1') + '<path class="prop" d="M108 88L96 130"/>',
    a: { at: [60, 120], th: 135, sh: 135, ft: 60, t: -45, ua: 115, fa: -55 }, b: { t: 80, ua: 240, fa: 70 }
  },
  db_shrug: { w: 'db', a: { so: 6 }, b: { so: -3 } },

  // 肩
  shoulder_press: SHOULDER_PRESS,
  db_shoulder_press: { ...SHOULDER_PRESS, w: 'db' },
  arnold_press: { ...SHOULDER_PRESS, w: 'db', a: { ...SEATED, ua: 75, fa: -100 } },
  ohp: { w: 'bar', a: { ua: 70, fa: -100 }, b: { ua: -90, fa: -90 } },
  lateral_raise: LATERAL,
  seated_lateral_raise: { ...LATERAL, props: SEAT, a: { ...LATERAL.a, ...SEATED_FRONT } },
  machine_lateral_raise: { ...LATERAL, props: SEAT, w: 'grip', a: { ...LATERAL.a, ...SEATED_FRONT } },
  cable_lateral_raise: { ...LATERAL, w: 'grip', cable: [80, 126] },
  reverse_pec_deck: { ...REAR_FLY, props: SEAT, a: { ...REAR_FLY.a, ...SEATED_FRONT } },
  rear_delt_cable_fly: { ...REAR_FLY, cable: [45, 40] },
  front_raise: { w: 'db', a: { ua: 85, fa: 85 }, b: { ua: -2, fa: -4 } },
  face_pull: { w: 'grip', cable: [178, 24], a: { ua: -5, fa: -5 }, b: { as: -0.35, fa: -70 } },
  db_rear_delt_fly: { w: 'db', a: { th: 70, sh: 100, t: -20 }, b: { as: 0.1, fs: 0.1 } },
  upright_row: { w: 'bar', a: { ua: 92, fa: 88 }, b: { ua: 200, as: 0.6, fa: 45 } },
  pike_push_up: {
    a: { on: 'wrist', at: [130, 126], t: 45, ua: 60, fa: 60, th: 100, sh: 100, ft: 60 }, b: { t: 55, ua: 109, fa: 26, th: 113, sh: 113 }
  },

  // 腿
  back_squat: BACK_SQUAT,
  smith_squat: BACK_SQUAT,
  hack_squat: { ...BACK_SQUAT, w: null },
  front_squat: { w: 'bar', load: 'front', a: { ua: -10, fa: 190 }, b: { th: 5, sh: 125, t: -65 } },
  goblet_squat: { w: 'db', a: { ua: 70, fa: -100 }, b: { th: 5, sh: 125, t: -65, ua: 95, fa: -75 } },
  bw_squat: { a: { ua: 85, fa: 85 }, b: { ...SQUAT_LOW, ua: -5, fa: -5 } },
  rdl: RDL,
  db_rdl: { ...RDL, w: 'db' },
  leg_press: {
    props: pad('M77 105L44 86') + '<path class="prop" d="M95 118L165 59"/>',
    a: { on: 'hip', at: [80, 100], t: -150, th: -40, sh: -40, ft: -130, ua: 60, fa: 10 }, b: { th: -85, sh: 5 }
  },
  seated_leg_curl: { props: SEAT + BACKREST, a: { ...SEATED, t: -95, sh: 5, ft: -80, ua: 60, fa: 0 }, b: { sh: 110, ft: 20 } },
  leg_extension: {
    props: bench(75, 108, 92) + pad('M89 88V54'),
    a: { on: 'hip', at: [95, 90], t: -95, th: 0, sh: 95, ft: 5, ua: 60, fa: 0 }, b: { sh: 0, ft: -90 }
  },
  lying_leg_curl: {
    props: bench(50, 150, 89),
    a: { on: 'hip', at: [90, 86], t: 0, th: 180, sh: 180, ft: 90, ua: 110, fa: 90 }, b: { sh: 290, ft: 200 }
  },
  hip_thrust: {
    props: bench(28, 66, 99), w: 'bar',
    a: { at: [132, 126], t: 215, th: -38, sh: 63, ua: 40, fa: 30 }, b: { t: 180, th: 0, sh: 90, ua: 10, fa: -10 }
  },
  glute_bridge: { a: { at: [130, 124], t: 180, th: -54, sh: 54, ua: 5, fa: 0 }, b: { t: 155, th: -25, sh: 73 } },
  standing_calf_raise: CALF,
  single_leg_calf_raise: { ...CALF, a: { ...CALF.a, th2: 95, sh2: 190, ft2: 100 } },
  seated_calf_raise: { props: bench(70, 100, 98), a: { on: 'toe', at: [131, 126], th: 0, ua: 45, fa: 30 }, b: { ft: 40, th: -13 } },
  hip_abduction: { front: true, props: SEAT, a: { ...SEATED_FRONT, ua: 80, fa: 60 }, b: { th: 20, ts: 0.6 } },
  bulgarian_split_squat: {
    props: bench(40, 80, 106), w: 'db',
    a: { at: [110, 126], t: -85, th: 80, sh: 95, th2: 110, sh2: 168, ft2: 180 }, b: { th: 15, sh: 110, th2: 95, sh2: 216 }
  },
  walking_lunge: {
    w: 'db', a: { at: [115, 126], t: -88, th: 65, sh: 65, th2: 128, sh2: 128, ft2: 50 }, b: { th: 5, sh: 95, th2: 100, sh2: 185, ft2: 80 }
  },
  step_up: {
    props: '<rect class="prop-fill" x="100" y="99" width="45" height="31" rx="2"/>', w: 'db',
    a: { at: [118, 96], th: 0, sh: 95, th2: 95, sh2: 95, ft2: 0 }, b: { th: 90, sh: 90, th2: 100, sh2: 120, ft2: 60 }
  },
  cable_kickback: {
    cable: [40, 124], cableTo: 'ankle',
    a: { on: 'ankle2', at: [110, 126], t: -60, th2: 90, sh2: 90, ft2: 0, ua: 30, fa: 30, th: 95, sh: 90 }, b: { th: 155, sh: 160, ft: 70 }
  },

  // 手臂
  // 背靠立柱，纜線從頭頂前方下來
  triceps_pushdown: {
    props: '<path class="prop" d="M98 130V8H122"/>', w: 'grip', cable: [122, 8],
    a: { at: [116, 126], th: 78, sh: 84, ua: 78, fa: -48 }, b: { fa: 62 }
  },
  // 正面：左右纜線在胸前交叉
  cross_cable_pushdown: {
    front: true, props: '<path class="prop" d="M160 130V16M40 130V16"/>', w: 'grip', cable: [40, 18],
    a: { ...FRONT, th: 86, ua: 84, fa: -80, fs: 0.6 }, b: { fa: 62, fs: 1 }
  },
  cable_triceps_ext: PUSHDOWN,
  straight_bar_pushdown: PUSHDOWN,
  single_arm_pushdown: { ...PUSHDOWN, a: { ...PUSHDOWN.a, ua2: -15, fa2: -10 } },
  overhead_triceps_ext: {
    w: 'grip', cable: [30, 26], a: { t: -55, th: 80, sh: 95, th2: 110, sh2: 105, ua: -60, fa: 150 }, b: { fa: 310 }
  },
  db_overhead_ext: { w: 'db', a: { ua: -88, fa: 110 }, b: { fa: 270 } },
  incline_db_curl: { props: INCLINE_PROPS, w: 'db', a: { ...INCLINE, ua: 100, fa: 95 }, b: { fa: -60 } },
  preacher_curl: { props: SEAT + pad('M100 68L114 84'), w: 'grip', a: { ...SEATED, t: -80, ua: 50, fa: 40 }, b: { fa: -100 } },
  cable_curl: { ...CURL, w: 'grip', cable: [125, 124], a: { ua: 95, fa: 80 }, b: { fa: -70 } },
  barbell_curl: { ...CURL, w: 'bar' },
  db_curl: CURL,
  // 上臂貼在斜椅背上，人站在椅背後面
  incline_pad_curl: { props: bench(140, 168, 102) + pad('M109 42L141 100'), w: 'db', a: { at: [92, 126], t: -75, sh: 96, ua: 62, fa: 58 }, b: { fa: -62 } },
  // 正面：上臂平舉，手往耳朵彎
  high_cable_curl: {
    front: true, props: '<path class="prop" d="M172 130V40M28 130V40"/>', w: 'grip', cable: [172, 46],
    a: { ...FRONT, th: 86, ua: 2, fa: -4, fs: 1 }, b: { fa: -112, fs: 0.9 }
  },
  hammer_curl: CURL,
  concentration_curl: { props: bench(60, 100, 99), w: 'db', a: { on: 'hip', at: [90, 96], t: -50, th: 5, sh: 95, ua: 85, fa: 80 }, b: { fa: -70 } },
  ez_skull_crusher: { props: BENCH_PROPS, w: 'bar', a: { ...LYING, ua: -100, fa: -100 }, b: { fa: -195 } },
  bench_dip: {
    props: bench(30, 76, 94),
    a: { on: 'wrist', at: [70, 92], ua: 90, fa: 90, th: 33, sh: 33, ft: -60 }, b: { ua: 151, fa: 45, th: -13, sh: 56 }
  },
  db_kickback: { w: 'db', a: { th: 70, sh: 100, t: -15, ua: 165, fa: 90 }, b: { fa: 170 } },
  rope_hammer_curl: { ...CURL, w: 'grip', cable: [125, 124], a: { ua: 95, fa: 80 }, b: { fa: -70 } },
  bayesian_curl: { w: 'grip', cable: [30, 122], a: { t: -85, th2: 60, sh2: 95, ua: 115, fa: 120 }, b: { fa: -40 } },
  wrist_curl: { props: bench(65, 100, 99), w: 'db', hand: true, a: { on: 'hip', at: [90, 96], t: -45, th: 0, ua: 95, fa: 0, hn: 60 }, b: { hn: -40 } },

  // 核心
  plank: { a: { on: 'elbow', at: [125, 124], t: -8, th: 172, sh: 172, ft: 95, ua: 90, fa: 0 } },
  side_plank: { a: { on: 'elbow', at: [125, 124], t: -11, th: 169, sh: 169, ft: 170, ua: 90, fa: 0, ua2: -90, fa2: -90 } },
  hanging_leg_raise: {
    noFloor: true, props: hbar(70, 130, 14),
    a: { on: 'wrist', at: [100, 14], ua: -90, fa: -90, th: 95, sh: 90, ft: 10 }, b: { t: -80, th: -5, sh: -5, ft: -90 }
  },
  cable_crunch: { w: 'grip', cable: [118, 4], a: { on: 'knee', at: [90, 122], th: 90, sh: 180, ft: 30, t: -75, ua: 75, fa: -110 }, b: { t: 25, ua: 175, fa: -10 } },
  ab_wheel: { w: 'wheel', a: { on: 'knee', at: [70, 122], sh: 180, ft: 30, th: 75, t: -12, ua: 75, fa: 75 }, b: { th: 160, t: -5, ua: 20, fa: 20 } },
  machine_crunch: { props: SEAT + BACKREST, w: 'wheel', load: 'ankle', a: { ...SEATED, sh: 95, ua: 35, fa: -100 }, b: { t: -52, th: -16, sh: 100, ua: 73, fa: -62 } },
  crunch: { a: { on: 'hip', at: [90, 122], th: -50, sh: 50, t: 180, ua: -10, fa: -10 }, b: { t: 210, ua: -15, fa: -15 } },
  leg_raise: { a: { on: 'hip', at: [90, 122], t: 180, ua: 5, fa: 0, th: -8, sh: -8, ft: -98 }, b: { th: -85, sh: -85, ft: -175 } },
  dead_bug: {
    a: { on: 'hip', at: [90, 122], t: 180, ua2: -90, fa2: -90, th2: -90, sh2: 0, ft2: -90, ua: -90, fa: -90, th: -90, sh: 0, ft: -90 },
    b: { ua: -170, fa: -172, th: -12, sh: -12, ft: -100 }
  },
  russian_twist: { w: 'db', a: { on: 'hip', at: [95, 120], t: -120, th: -40, sh: 30, ua: 30, fa: -20 }, b: { as: 0.3, fs: 0.3 } },
  pallof_press: { w: 'grip', a: { ua: 80, fa: -70 }, b: { ua: 2, fa: 0 } },
  mountain_climber: { dur: 1.4, a: { ...PUSHUP, ua: 90, fa: 90, th2: 163, sh2: 163, ft2: 95 }, b: { th: 30, sh: 170 } },
  bicycle_crunch: {
    a: { on: 'hip', at: [90, 122], t: 210, ua: -20, fa: 190, ft: -60, ft2: -60, th: -15, sh: -15, th2: -70, sh2: 30 },
    b: { th: -70, sh: 30, th2: -15, sh2: -15 }
  }
};

const rad = Math.PI / 180;
const go = (p, a, l) => [p[0] + Math.cos(a * rad) * l, p[1] + Math.sin(a * rad) * l];

// 由角度算出各關節座標（已平移到 at）
function joints(q, ex) {
  const P = { hip: [0, 0] };
  P.neck = go(P.hip, q.t, L.t);
  if (ex.front) {
    P.head = [P.neck[0], P.neck[1] - L.head];
    for (const [s, k] of [[1, 'R'], [-1, 'L']]) {
      const m = (a) => (s > 0 ? a : 180 - a);
      const sh = P['sh' + k] = [P.neck[0] + 10 * s, P.neck[1] + 3 + q.so];
      P['elbow' + k] = go(sh, m(q.ua), L.ua * q.as);
      P['wrist' + k] = go(P['elbow' + k], m(q.fa), L.fa * q.fs);
      const hp = P['hip' + k] = [7 * s, 0];
      P['knee' + k] = go(hp, m(q.th), L.th * q.ts);
      P['ankle' + k] = go(P['knee' + k], m(q.sh), L.sh);
      P['toe' + k] = go(P['ankle' + k], m(q.ft), L.ft);
    }
  } else {
    P.head = go(P.neck, q.t + q.hd, L.head);
    P.sh = go(P.neck, q.t + 180, q.so);
    P.elbow = go(P.sh, q.ua, L.ua * q.as);
    P.wrist = go(P.elbow, q.fa, L.fa * q.fs);
    P.hand = go(P.wrist, q.hn, L.hn);
    P.knee = go(P.hip, q.th, L.th * q.ts);
    P.ankle = go(P.knee, q.sh, L.sh);
    P.toe = go(P.ankle, q.ft, L.ft);
    if (q.th2 != null) { P.knee2 = go(P.hip, q.th2, L.th); P.ankle2 = go(P.knee2, q.sh2, L.sh); P.toe2 = go(P.ankle2, q.ft2 ?? q.ft, L.ft); }
    if (q.ua2 != null) { P.elbow2 = go(P.sh, q.ua2, L.ua); P.wrist2 = go(P.elbow2, q.fa2, L.fa); }
    P.back = go(go(P.neck, q.t - 90, 6), q.t + 180, 3);
    P.front = go(go(P.neck, q.t + 90, 6), q.t + 180, 3);
  }
  const o = P[q.on], dx = q.at[0] - o[0], dy = q.at[1] - o[1];
  for (const k in P) P[k] = [P[k][0] + dx, P[k][1] + dy];
  return P;
}

const mix = (a, b, u) => {
  const q = {};
  for (const k in a) {
    const x = a[k], y = b[k];
    q[k] = typeof x === 'number' && typeof y === 'number' ? x + (y - x) * u
      : Array.isArray(x) ? x.map((v, i) => v + (y[i] - v) * u) : x;
  }
  return q;
};
const fmt = (p) => `${+p[0].toFixed(1)},${+p[1].toFixed(1)}`;

// still = true 時只畫起始姿勢（使用者開了「減少動態效果」）
export function poseSvg(id, still) {
  const ex = POSES[id]; if (!ex) return '';
  const a = { ...DEF, ...ex.a };
  const b = ex.b && !still ? { ...a, ...ex.b } : null;
  const qs = [a];
  if (b) {
    const fw = [];
    for (let i = 0; i <= N; i++) fw.push(mix(a, b, (1 - Math.cos(Math.PI * i / N)) / 2));
    qs.splice(0, 1, ...fw, ...fw.slice(0, -1).reverse());
  }
  const F = qs.map((q) => joints(q, ex));
  const P0 = F[0];

  const lines = ex.front
    ? [['wristL', 'elbowL', 'shL', 'shR', 'elbowR', 'wristR'], ['neck', 'hip'], ['toeL', 'ankleL', 'kneeL', 'hipL', 'hipR', 'kneeR', 'ankleR', 'toeR']]
    : [['toe', 'ankle', 'knee', 'hip', 'neck'], ['sh', 'elbow', 'wrist', ...(ex.hand ? ['hand'] : [])]];
  const faint = ex.front ? [] : [P0.knee2 && ['hip', 'knee2', 'ankle2', 'toe2'], P0.elbow2 && ['sh', 'elbow2', 'wrist2']].filter(Boolean);
  const loads = !ex.w ? [] : ex.front ? ['wristL', 'wristR'] : [ex.load || (ex.hand ? 'hand' : 'wrist')];
  const cables = !ex.cable ? [] : ex.front
    ? [[ex.cable, 'wristR'], [[2 * a.at[0] - ex.cable[0], ex.cable[1]], 'wristL']]
    : [[ex.cable, ex.cableTo || loads[0] || 'wrist']];

  const T = b ? `dur="${ex.dur || 2.4}s" repeatCount="indefinite" keyTimes="${F.map((_, i) => +(i / (F.length - 1)).toFixed(4)).join(';')}"` : '';
  const anim = (attr, vals) => (b ? `<animate attributeName="${attr}" values="${vals.join(';')}" ${T}/>` : '');
  const poly = (names, cls = '') => {
    const v = F.map((P) => names.map((n) => fmt(P[n])).join(' '));
    return `<polyline${cls} points="${v[0]}">${anim('points', v)}</polyline>`;
  };
  const dot = (n, r, cls) => {
    const v = F.map((P) => P[n].map((c) => +c.toFixed(1)));
    return `<circle class="${cls}" cx="${v[0][0]}" cy="${v[0][1]}" r="${r}">${anim('cx', v.map((p) => p[0]))}${anim('cy', v.map((p) => p[1]))}</circle>`;
  };
  const cable = ([[x, y], n]) => {
    const v = F.map((P) => P[n].map((c) => +c.toFixed(1)));
    return `<line class="cable" x1="${x}" y1="${y}" x2="${v[0][0]}" y2="${v[0][1]}">${anim('x2', v.map((p) => p[0]))}${anim('y2', v.map((p) => p[1]))}</line>`;
  };

  // 畫面範圍：涵蓋所有影格，最小 150×136，讓不同動作的人物大小一致
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  const fit = (x, y, r = 0) => { x0 = Math.min(x0, x - r); y0 = Math.min(y0, y - r); x1 = Math.max(x1, x + r); y1 = Math.max(y1, y + r); };
  for (const P of F) for (const k in P) fit(...P[k], k === 'head' ? 8 : 3);
  for (const [p] of cables) fit(...p);
  if (!ex.noFloor) fit(x0, 130, 2);
  const w = Math.max(x1 - x0 + 16, 150), h = Math.max(y1 - y0 + 16, 136);
  const view = [(x0 + x1 - w) / 2, (y0 + y1 - h) / 2, w, h].map((v) => +v.toFixed(1)).join(' ');

  return `<svg class="pose" viewBox="${view}" role="img" aria-label="動作示意動畫">
    ${ex.noFloor ? '' : '<line class="prop" x1="-100" y1="130" x2="300" y2="130"/>'}${ex.props || ''}${cables.map(cable).join('')}
    <g class="fig">${faint.map((n) => poly(n, ' class="faint"')).join('')}${lines.map((n) => poly(n)).join('')}${dot('head', 8, 'head')}</g>${loads.map((n) => dot(n, R[ex.w], 'load ' + ex.w)).join('')}</svg>`;
}

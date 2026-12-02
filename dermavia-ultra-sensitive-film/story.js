// Timeline: 112 bpm grid; acting and bricks step at 12 fps (on twos), camera on ones at 24 fps
export const ANIM_FPS = 12;
export const q = t => Math.floor(t * ANIM_FPS + 1e-6) / ANIM_FPS;
export const qc = t => Math.ceil(t * ANIM_FPS - 1e-6) / ANIM_FPS;
export const BPM = 112, BEAT = 60 / BPM;
export const b = n => n * BEAT;

const P = new URLSearchParams(typeof location === 'undefined' ? '' : location.search);
export const PHARMACY = P.get('v') === 'pharmacy';

export const T = {
  hookEnd: b(5),          // 2.68  cut to the intact wall
  brushIn: b(12),         // 6.43
  impact: b(13),          // 6.96
  pour: b(18),            // 9.64  red bricks pour through the gap
  silence: b(22),         // 11.79 music cut dead
  drip: b(22) + .45,
  packIn: b(23),          // 12.32 pack slides in
  music2: b(24),          // 12.86 music back, rebuild starts
  snap: i => b(25) + i * 1.5 * BEAT,   // 7 pieces: 13.39 … 18.21
  reveal: b(39),          // 20.89 crane up
  hop: b(40),
  cta: b(46),             // 24.64
};
export const BRAND_DUR = 32.0;
export const DUR = PHARMACY ? BRAND_DUR + 3 : BRAND_DUR;

// shots: [t0, t1, name]
export const SHOTS = [
  [0, T.hookEnd, 'hook'],
  [T.hookEnd, T.brushIn, 'wall'],
  [T.brushIn, T.pour, 'impact'],
  [T.pour, T.packIn, 'gap'],
  [T.packIn, T.reveal, 'rebuild'],
  [T.reveal, 99, 'reveal'],
];
export const shotAt = t => SHOTS.find(s => t >= s[0] && t < s[1]) ?? SHOTS[SHOTS.length - 1];

// on-screen text (Iraqi dialect; product and ingredient names as in the catalog)
export const TXT = {
  hook: { t: [0, T.hookEnd], text: 'بشرتك تحمرّ من كل شي؟' },
  wall: { t: [3.0, T.brushIn], text: 'هذا حاجز بشرتك' },
  scrub: { t: [6.95, 9.75], text: 'الفرك الزايد يخلخله' },
  irrit: { t: [9.75, 12.55], text: 'فيدخل التهيّج… وتحمرّ' },
  shea: { t: [T.snap(0), T.reveal + .2], name: 'Shea Butter', text: 'يغذّي البشرة المتهيّجة' },
  panth: { t: [T.snap(1), T.reveal + .2], name: 'Panthenol', text: 'يقوّي حاجز البشرة' },
  prod: { t: [T.reveal + .15, T.cta], name: 'Ultra Sensitive', text: 'كريم للبشرة الحساسة' },
  tease: { t: [T.reveal + .6, T.cta], text: 'الحلقة الجاية… تابعونا' },
};

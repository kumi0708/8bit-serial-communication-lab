// 通信ケーブルの規則。8ビットのシフトレジスタ2つを、輪につないだもの
export const HZ = 8192;                          // 初代の標準クロック
export const bits = v => (v & 255).toString(2).padStart(8, '0');
/** 上の桁から数えて i 番目のビット */
export const bitAt = (v, i) => v >> 7 - i & 1;

/** 1クロック。いちばん上の桁を押し出し、相手から来た1ビットをいちばん下に入れる */
export const shift = (reg, input) => (reg << 1 & 255) | input;

/**
 * 1クロックで、AとBが同時に送り、同時に受け取る。
 * toB / toA は導線の上で実際に読まれた値。何も指定しなければ、送ったとおりに届く
 */
export const clock = (a, b, toB = a >> 7, toA = b >> 7) => [shift(a, toA), shift(b, toB)];

/** 8クロックで1バイト。途中の9つの状態をすべて返す */
export function exchange(a, b) {
  const steps = [[a, b]];
  for (let i = 0; i < 8; i++) steps.push(clock(...steps.at(-1)));
  return steps;
}

/** 端子のつなぎ方から、Aに何が届くかを決める。つながっていない受信端子は、1を読み続ける */
export function wired(a, b, w) {
  if (!w.sc) return { a, b, clocks: 0, why: 'sc' };                       // クロックがなければ、1ビットも進まない
  let A = a, B = b;
  for (let i = 0; i < 8; i++) {
    const open = 1, noGround = i * 5 + 2 & 3 ? 1 : 0;                      // 基準がないと、読む値はでたらめになる
    const toB = !w.gnd ? noGround : w.cross ? A >> 7 : open, toA = !w.gnd ? noGround : w.cross ? B >> 7 : open;
    [A, B] = clock(A, B, toB, toA);
  }
  return { a: A, b: B, clocks: 8, why: !w.gnd ? 'gnd' : !w.cross ? 'straight' : 'ok' };
}

/** n ビットを送るのにかかる時間（ミリ秒） */
export const ms = n => n / HZ * 1000;
export const LIGHT = 2e8;                        // 導線を伝わる変化の速さの目安（m/s）。光の約3分の2
/** 1ビットを送っている間に、変化が進む距離（m） */
export const bitLength = (hz = HZ) => LIGHT / hz;
/** 銅線の中で、電子そのものが進む平均の速さ（m/s）。v = I / nAq */
export const drift = (amp, area) => amp / (8.5e28 * area * 1.602e-19);
/** 往復の遅れが半クロックを超えると、返事が読む瞬間に間に合わない */
export const late = (meters, hz = HZ) => Math.floor(2 * meters / LIGHT * hz + .5);

// 再現できる乱数
export const random = seed => () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

// ステージ。a は自分の島の鳥、b は相手の島の鳥。[種類, レベル, 声]
import { ID } from './genome.mjs';
// tau: 電圧が追いつくまでの遅れ（コマ）、noise: 雑音の大きさ（V）、frames: 1ビットのコマ数
export const LEVELS = [
  { left: 'farm', right: 'forest', tau: 1.6, noise: 0, master: true, frames: () => 38,
    trades: [{ a: [ID.chick, 12, 0b10001000], b: [ID.kakapo, 24, 0b10100000] }, { a: [ID.owl, 60, 0b10001010], b: [ID.hen, 56, 0b10110111] }] },
  { left: 'ice', right: 'tropic', tau: 9, noise: .12, master: true, frames: () => 34,
    trades: [{ a: [ID.parrot, 28, 0b11001100], b: [ID.duck, 20, 0b10101000] }, { a: [ID.flamingo, 44, 0b10010010], b: [ID.penguin, 66, 0b11011010] }] },
  // 相手がクロックを出す。テンポは揺れるが、データもいっしょに揺れるので読める
  { left: 'storm', right: 'volcano', tau: 3.5, noise: .55, master: false, bolts: true, frames: pos => 31 + Math.sin(pos * .42) * 8,
    trades: [{ a: [ID.kiwi, 30, 0b10010100], b: [ID.toucan, 34, 0b11101000] }, { a: [ID.crane, 52, 0b10000011], b: [ID.fire, 78, 0b11111011] }] },
];
/** タイトルの背景。朝と夜が、8拍ごとにずっと入れ替わる */
export const TITLE = 3;
LEVELS[TITLE] = { left: 'farm', right: 'forest', tau: 1.6, noise: 0, master: true, loop: true, bytes: [0], frames: () => 30, trades: [{ a: [ID.owl, 60, 170], b: [ID.hen, 56, 170] }, { a: [ID.hen, 56, 170], b: [ID.owl, 60, 170] }] };

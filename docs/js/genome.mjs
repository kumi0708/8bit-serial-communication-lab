// 1バイトを、1羽の鳥として読む。絵は送らず、受け取った数字から描く
export const genome = v => ({ body: v >> 6 & 3, color: v >> 3 & 7, crest: v >> 2 & 1, beak: v >> 1 & 1, eye: v & 1 });
export const encode = g => g.body << 6 | g.color << 3 | g.crest << 2 | g.beak << 1 | g.eye;

/** 名前のある鳥。ほかの番号は、特徴から名前を組み立てる */
export const ID = { chick: 8, duck: 2, parrot: 44, owl: 117, penguin: 120, hen: 132, toucan: 187, fire: 159, kiwi: 178, kakapo: 108, crane: 198, flamingo: 210, empty: 255 };
const KNOWN = {
  0: ['シロマル', 'Snowball'], [ID.chick]: ['ヒヨコ', 'Chick'], [ID.duck]: ['アヒル', 'Duckling'], [ID.parrot]: ['インコ', 'Parrot'], [ID.owl]: ['フクロウ', 'Owl'], [ID.penguin]: ['ペンギン', 'Penguin'],
  [ID.hen]: ['ニワトリ', 'Rooster'], [ID.toucan]: ['オオハシ', 'Toucan'], [ID.fire]: ['ヒノトリ', 'Firebird'], [ID.kiwi]: ['キーウィ', 'Kiwi'], [ID.kakapo]: ['カカポ', 'Kakapo'], [ID.crane]: ['ツル', 'Crane'], [ID.flamingo]: ['フラミンゴ', 'Flamingo'], [ID.empty]: ['カラッポ', 'Nobody'],
};
const JA = { body: ['ダマ', 'ボウズ', 'ドリ', 'アシナガ'], color: ['シロ', 'キ', 'モモ', 'アカ', 'アオ', 'ミドリ', 'チャ', 'クロ'] };
const EN = { body: ['Puff', 'Monk', 'Fowl', 'Stilt'], color: ['White', 'Yellow', 'Pink', 'Red', 'Blue', 'Green', 'Brown', 'Black'] };
export const known = v => v in KNOWN;
export function nameOf(v, lang = 'ja') {
  if (known(v)) return KNOWN[v][lang === 'ja' ? 0 : 1];
  const g = genome(v);
  return lang === 'ja'
    ? (g.crest ? 'カンムリ' : '') + (g.eye ? 'メダマ' : '') + (g.beak ? 'ハシナガ' : '') + JA.color[g.color] + JA.body[g.body]
    : [g.crest && 'Crested', g.eye && 'Goggle-eyed', g.beak && 'Long-billed', EN.color[g.color], EN.body[g.body]].filter(Boolean).join(' ');
}
/** レベル（0〜255）を体の大きさに。上の桁が1つ化けるだけで、巨大な鳥になる */
export const sizeOf = lv => .42 + (lv / 255) ** .75 * 1.55;

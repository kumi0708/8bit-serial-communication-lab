// 見つけた鳥の記録
const KEY = 'torikae-dex'; let set; try { set = new Set(JSON.parse(localStorage.getItem(KEY) ?? '[]')); } catch { set = new Set(); }
export const has = v => set.has(v), count = () => set.size, all = () => { for (let i = 0; i < 256; i++) set.add(i); };
/** 新しく見つけた数を返す */
export function add(list) { const n = set.size; for (const v of list) set.add(v); if (set.size > n) localStorage.setItem(KEY, JSON.stringify([...set])); return set.size - n; }

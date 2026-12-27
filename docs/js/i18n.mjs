// 日本語と英語の切り替え
export let lang = new URLSearchParams(location.search).get('lang') ?? localStorage.getItem('torikae-lang') ?? 'ja';
export const L = (ja, en) => lang === 'ja' ? ja : en;
export const toggle = () => { lang = lang === 'ja' ? 'en' : 'ja'; localStorage.setItem('torikae-lang', lang); };

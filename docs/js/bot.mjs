// 自動操縦。押すか離すかだけを決める。電圧の遅れの分だけ、先のビットを見て押す
import { out, frames } from './core.mjs';
export const bot = s => s.phase === 'run' && !!out(s, Math.floor(s.pos + Math.min(.3, s.l.tau * .5 / frames(s)) + .02));

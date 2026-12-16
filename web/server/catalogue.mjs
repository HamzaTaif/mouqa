import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const ctx = { window: {} };
runInNewContext(readFileSync(new URL('../opportunities.js', import.meta.url), 'utf8'), ctx);

export const catalogue = ctx.window.opportunities;

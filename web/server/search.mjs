import '../agents/finder.js';
import { catalogue } from './catalogue.mjs';
import { discover } from './discovery.mjs';

export async function searchForStudent(profile, offline = false) {
  const selected = globalThis.rankMauqa(catalogue, profile).map(x => x.p);
  const ids = selected.map(p => p.id);
  const fallback = { ids, checkedAt: null, sources: [], mode: offline ? 'offline_directory' : 'directory' };
  if (offline || !ids.length) return fallback;
  try {
    const leaders = new Map();
    for (const p of selected) {
      const group = p.scope + '-' + p.category;
      if (!leaders.has(group)) leaders.set(group, p);
    }
    const { checkedAt, sources } = await discover([...new Set([...leaders.values(), ...selected])]);
    return {
      ids,
      checkedAt: sources.length ? checkedAt : null,
      sources,
      mode: sources.length ? 'live_verified' : 'directory_fallback',
    };
  } catch {
    return fallback;
  }
}

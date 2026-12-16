import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const ctx = { window: {} };
for (const f of ['opportunities.js', 'pip.js', 'agents/agent.js']) {
  runInNewContext(readFileSync(new URL('../' + f, import.meta.url), 'utf8'), ctx);
}
const query = (text, options = {}) =>
  JSON.parse(
    JSON.stringify(
      ctx.planPip({
        text,
        programs: ctx.window.opportunities,
        now: new Date(2027, 0, 31, 16, 15),
        ...options,
      })
    )
  );
const hist = [{ question: 'internships abroad', answer: '', ids: ['unicef', 'undp'] }];

test('Pip resolves ordinals, comparison, reminders, and Roman Urdu queries', () => {
  assert.deepEqual(query('save the second one', { history: hist, saved: [] }).actions[0], { kind: 'save', id: 'undp' });
  assert.deepEqual(query('doosra save karo', { history: hist, saved: [], ur: true }).actions[0], { kind: 'save', id: 'undp' });
  assert.deepEqual(query('compare these two', { history: hist }).ids, ['unicef', 'undp']);
  assert.deepEqual(query('remind me tomorrow', { history: hist }).actions[0], {
    kind: 'remind',
    id: 'unicef',
    when: '2027-02-01T09:00',
  });
  assert.equal(query('kal shaam 6 bajay yaad dilao', { history: hist, ur: true }).actions[0].when, '2027-02-01T18:00');
  assert.match(query('Check upcoming deadlines', { saved: ['unicef'], alerts: { unicef: '2027-02-09T10:00' } }).text, /2027-02-09 10:00/);
});

test('Pip handles fully funded CS scholarships, Peshawar internships, and USEFP/DAAD aliases', () => {
  const cs = query('Find fully funded scholarships for computer science students');
  assert.ok(cs.ids.length >= 1);
  assert.ok(cs.ids.every(id => ctx.window.opportunities.find(p => p.id === id).category === 'scholarships'));
  assert.equal(query('Peshawar mein internships dhoondo', { ur: true }).ids[0], 'kp-internships');
  assert.deepEqual(query('usefp link').ids, ['usefp']);
  assert.deepEqual(query('daad scholarships').ids, ['daad']);
});

test('askPip separates multi-category queries into distinct category groups', () => {
  const grouped = JSON.parse(JSON.stringify(ctx.askPip('free courses and scholarships', false, ctx.window.opportunities, {})));
  assert.deepEqual(
    grouped.groups.map(g => g.cat),
    ['scholarships', 'courses']
  );
});

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { planWithAI } from '../ai/planner.mjs';
import { catalogue } from '../server/catalogue.mjs';

test('planWithAI redacts personal info and validates strict tool output', async () => {
  const sent = [];
  const res = await planWithAI(
    {
      text: 'Compare UNICEF and UNDP for Ahmad Khan at ahmad@example.com or +92 300 1234567 https://evil.test',
      ur: false,
      profile: { name: 'Ahmad Khan', level: 'bachelors', field: 'Computer Science', skills: 'Python', support: 'full' },
      saved: ['hec-need'],
      history: [{ question: 'help ahmad@example.com', ids: ['unicef'] }],
      programs: catalogue.filter(p => p.id !== 'sbp-summer'),
    },
    {
      apiKey: 'test-key',
      fetch: async (url, init) => {
        sent.push(JSON.parse(init.body));
        return Response.json({
          status: 'completed',
          output: [
            {
              type: 'function_call',
              name: 'plan_mauqa',
              status: 'completed',
              arguments: JSON.stringify({
                ids: ['unicef', 'undp'],
                actions: [{ kind: 'compare', id: null, value: null }, { kind: 'save', id: 'unicef', value: null }],
              }),
            },
          ],
        });
      },
    }
  );

  assert.equal(sent.length, 1);
  assert.doesNotMatch(sent[0].input, /Ahmad|\bKhan\b|ahmad@example\.com|1234567|evil\.test/);
  assert.deepEqual(res, {
    ids: ['unicef', 'undp'],
    actions: [{ kind: 'compare' }, { kind: 'save', id: 'unicef' }],
  });
});

test('planWithAI fails closed to null when API key is missing or response invents IDs', async () => {
  assert.equal(await planWithAI({ text: 'hello', programs: catalogue }, { apiKey: '' }), null);
  const bad = await planWithAI(
    { text: 'hello', programs: catalogue },
    {
      apiKey: 'test-key',
      fetch: async () =>
        Response.json({
          status: 'completed',
          output: [
            {
              type: 'function_call',
              name: 'plan_mauqa',
              status: 'completed',
              arguments: JSON.stringify({ ids: ['fake-id'], actions: [] }),
            },
          ],
        }),
    }
  );
  assert.equal(bad, null);
});

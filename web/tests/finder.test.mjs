import { test } from 'node:test';
import assert from 'node:assert/strict';
import '../agents/finder.js';
import { catalogue } from '../server/catalogue.mjs';
import { searchForStudent } from '../server/search.mjs';

const list = (skills, level = 'bachelors', support = 'full', field = '') =>
  globalThis.rankMauqa(catalogue, { level, field, skills, support });

test('shortlist respects all 5 qualification levels and excludes archives', () => {
  assert.deepEqual(list('', ''), []);
  for (const level of ['school', 'college', 'bachelors', 'masters', 'phd']) {
    const choices = list('Python', level);
    assert.ok(choices.length >= 2);
    for (const { p } of choices) {
      assert.ok(['scholarships', 'internships'].includes(p.category));
      assert.notEqual(p.id, 'sbp-summer');
    }
    if (level !== 'school') {
      assert.equal(new Set(choices.slice(0, 2).map(x => x.p.category)).size, 2);
    }
  }
});

test('field of study, skills, and financial support rank USEFP, DAAD, and local options accurately', () => {
  const top = (...args) => list(...args).find(x => x.p.category === 'internships').p.id;
  assert.equal(top('coding'), 'outreachy');
  assert.equal(top('medicine', 'bachelors', 'self'), 'shaukat-khanum');
  assert.equal(top('economics finance', 'bachelors', 'full'), 'wbg-pioneers');
  assert.equal(list('', 'bachelors', 'full')[0].p.fundingType, 'full');
  assert.equal(list('', 'bachelors', 'partial')[0].p.id, 'hec-need');
  assert.ok(list('', 'bachelors', 'self').every(x => !x.aid));
  const mastersCS = list('research', 'masters', 'full', 'Computer Science').map(x => x.p.id);
  assert.ok(mastersCS.includes('usefp'));
  assert.ok(mastersCS.includes('daad'));
  assert.ok(mastersCS.includes('erasmus'));
});

test('end-to-end online search uses provider pages with no student data', async t => {
  const calls = [];
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    calls.push({ url, options });
    if (url.includes('outreachy.org')) {
      return new Response(
        '<h1>Outreachy Applicant Guide</h1><a href="/apply/project-selection/">Current Projects</a>',
        { headers: { 'content-type': 'text/html' } }
      );
    }
    return new Response('Unavailable', { status: 503 });
  });
  const profile = {
    level: 'bachelors',
    field: 'Computer Science',
    skills: 'coding private-example',
    support: 'full',
    email: 'student@example.invalid',
  };
  const results = await searchForStudent(profile);
  assert.equal(results.ids[0], 'outreachy');
  assert.ok(calls.length > 0 && calls.length <= 5);
  assert.doesNotMatch(JSON.stringify(calls), /private-example|student@example|skills|support/);
  assert.equal(results.sources.length, 1);
  assert.equal(results.sources[0].links[0].url, 'https://www.outreachy.org/apply/project-selection/');
});

test('includeAll ranks all four active categories with normalized fitScore', () => {
  const all = globalThis.rankMauqa(catalogue, { level: 'bachelors', field: 'Computer Science', skills: 'Python', support: 'full' }, { includeAll: true });
  const cats = new Set(all.map(x => x.p.category));
  assert.deepEqual([...cats].sort(), ['competitions', 'courses', 'internships', 'scholarships']);
  assert.ok(all.every(x => x.p.id !== 'sbp-summer'));
  assert.ok(all.every(x => Number.isInteger(x.fitScore) && x.fitScore >= 18 && x.fitScore <= 98));
});

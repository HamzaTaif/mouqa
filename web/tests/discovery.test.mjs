import { test } from 'node:test';
import assert from 'node:assert/strict';
import { discover } from '../server/discovery.mjs';

test('discover extracts official links, KP deadlines, and excludes archived/expired KP listings', async () => {
  const fetcher = async url => {
    if (url.includes('internships.kp.gov.pk')) {
      return new Response(
        `<h1>KP Internship</h1>
         <a href="/view-internship/101">Peshawar IT Intern</a><span>Apply before: 2099-05-01</span>
         <a href="/view-internship/102">Old Expired Intern</a><span>Apply before: 2020-01-01</span>
         <a href="/view-internship/103">Archived Post</a><span>Closed</span>`,
        { headers: { 'content-type': 'text/html' } }
      );
    }
    if (url.includes('usefp.org')) {
      return new Response(
        `<h1>USEFP Fulbright</h1><a href="/scholarships/fulbright/">Fulbright Scholarship</a><a href="https://evil.example/phish">Phish</a>`,
        { headers: { 'content-type': 'text/html' } }
      );
    }
    return new Response('Not found', { status: 404 });
  };

  const out = await discover([{ id: 'kp-internships' }, { id: 'usefp' }], fetcher);
  assert.equal(out.sources.length, 2);
  const kp = out.sources.find(s => s.id === 'kp-internships');
  assert.equal(kp.deadline, '2099-05-01');
  assert.deepEqual(kp.links, [{ name: 'Peshawar IT Intern', url: 'https://internships.kp.gov.pk/view-internship/101' }]);

  const us = out.sources.find(s => s.id === 'usefp');
  assert.deepEqual(us.links, [{ name: 'Fulbright Scholarship', url: 'https://www.usefp.org/scholarships/fulbright/' }]);
});

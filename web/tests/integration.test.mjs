import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';

process.env.MAUQA_DB_PATH = ':memory:';
process.env.MAUQA_OFFLINE = '1';
for (const key of ['VERCEL', 'VERCEL_ENV', 'TURSO_DATABASE_URL', 'TURSO_AUTH_TOKEN', 'OPENAI_API_KEY', 'RESEND_API_KEY', 'MAIL_FROM']) {
  delete process.env[key];
}

const { makeServer } = await import('../start.mjs');
const server = makeServer();
let origin;

before(async () => {
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  origin = 'http://127.0.0.1:' + server.address().port;
});
after(async () => {
  if (server.listening) await new Promise(resolve => server.close(resolve));
});

async function post(payload, cookie, expected = 200, from = origin) {
  const headers = { 'Content-Type': 'application/json; charset=utf-8' };
  if (from) headers.Origin = from;
  if (cookie) headers.Cookie = cookie;
  const response = await fetch(origin + '/api/mauqa', {
    method: 'POST',
    headers,
    body: JSON.stringify(payload),
    redirect: 'error',
  });
  const data = await response.json();
  assert.equal(response.status, expected);
  const set = response.headers.get('set-cookie');
  return { data, cookie: set?.split(';')[0], headers: response.headers };
}

test('static server serves client, /feed, and ../assets while blocking private server/blender paths', async () => {
  for (const path of ['/', '/feed', '/styles.css', '/app.js', '/feed.js', '/agents/finder.js', '/agents/scam.js', '/assets/Mauqa-Sparrow.glb', '/assets/Mauqa-Constellation.glb']) {
    const res = await fetch(origin + path);
    assert.equal(res.status, 200, path);
  }
  const feedRes = await fetch(origin + '/feed');
  const feedHtml = await feedRes.text();
  assert.match(feedHtml, /id="feed-app"/);
  assert.match(feedHtml, /src="feed\.js"/);

  const redir = await fetch(origin + '/feed/', { redirect: 'manual' });
  assert.equal(redir.status, 302);
  assert.equal(redir.headers.get('location'), '/feed');

  const presRedir = await fetch(origin + '/presentation/', { redirect: 'manual' });
  assert.equal(presRedir.status, 302);
  assert.equal(presRedir.headers.get('location'), '/presentation');

  const presRes = await fetch(origin + '/presentation');
  assert.equal(presRes.status, 200);
  assert.match(presRes.headers.get('content-security-policy') || '', /script-src 'self' 'unsafe-inline'/);
  const presHtml = await presRes.text();
  assert.match(presHtml, /Mauqa \| Hackathon pitch/);

  const homeRes = await fetch(origin + '/');
  assert.equal(homeRes.status, 200);
  assert.match(homeRes.headers.get('content-security-policy') || '', /script-src 'self';/);

  for (const blocked of ['/server/accounts.mjs', '/database/schema.sql', '/api/mauqa.js', '/.env', '/.env.example', '/package.json', '/tests/auth.test.mjs', '/blender/bird.py']) {
    const res = await fetch(origin + blocked);
    assert.equal(res.status, 404, blocked);
  }
});

test('full student journey over HTTP: register, profile, discover, save reminder, forgot/reset password, delete', async () => {
  const reg = await post({
    op: 'register',
    name: 'Ahmad Ali',
    email: 'ahmad@example.test',
    password: 'strong password 123',
  });
  assert.ok(reg.data.user.id);

  const prof = await post(
    {
      op: 'update_profile',
      accountId: reg.data.user.id,
      version: reg.data.version,
      name: 'Ahmad Ali',
      state: {
        profile: { level: 'bachelors', field: 'Computer Science', skills: 'Python', support: 'full' },
        saved: ['usefp'],
        steps: { usefp: 1 },
        alerts: {},
        checklist: {},
      },
    },
    reg.cookie
  );
  assert.equal(prof.data.version, reg.data.version + 1);

  const disc = await post({ op: 'discover', accountId: reg.data.user.id }, reg.cookie);
  assert.ok(disc.data.ids.includes('usefp'));
  assert.equal(disc.data.mode, 'offline_directory');

  const rem = await post(
    {
      op: 'save_reminder',
      accountId: reg.data.user.id,
      programId: 'usefp',
      remindAt: new Date(Date.now() + 86400_000).toISOString(),
      offsetDays: 3,
      emailEnabled: true,
    },
    reg.cookie
  );
  assert.equal(rem.data.reminder.programId, 'usefp');

  const list = await post({ op: 'list_reminders', accountId: reg.data.user.id }, reg.cookie);
  assert.equal(list.data.reminders.length, 1);

  const forgot = await post({ op: 'forgot_password', email: 'ahmad@example.test' });
  assert.ok(forgot.data.demoCode);

  const reset = await post({
    op: 'reset_password',
    email: 'ahmad@example.test',
    code: forgot.data.demoCode,
    newPassword: 'new strong password 456',
  });
  assert.equal(reset.data.user.id, reg.data.user.id);

  // Origin check rejects foreign origin
  await post({ op: 'session' }, reset.cookie, 403, 'https://evil.example');

  await post(
    { op: 'delete_account', accountId: reg.data.user.id, password: 'new strong password 456' },
    reset.cookie
  );
});

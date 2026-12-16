import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openDatabase } from '../database/database.mjs';
import { handleAccount, authenticate, allowAI } from '../server/accounts.mjs';

const request = (cookie = '') =>
  new Request('https://mauqa.example/api/mauqa', {
    method: 'POST',
    headers: { cookie },
  });

async function setup(t) {
  const db = await openDatabase({ MAUQA_DB_PATH: ':memory:' });
  t.after(() => db.close());
  const send = async (op, body = {}, cookie = '', url = 'https://mauqa.example/api/mauqa') => {
    const req = new Request(url, { method: 'POST', headers: { cookie } });
    const response = await handleAccount(req, { ...body, op }, db);
    const set = response.headers.get('set-cookie') || '';
    assert.match(response.headers.get('cache-control'), /no-store/);
    return { ...(await response.json()), status: response.status, set, cookie: set.split(';')[0] };
  };
  return { db, send };
}

const alice = { name: 'Alice Khan', email: 'Alice@example.com', password: 'test password 01!' };
const bob = { name: 'Bob Afridi', email: 'Bob@example.com', password: 'test password 02!' };

test('accounts are isolated, support 6-field profile and prevent stale overwrites', async t => {
  const { db, send } = await setup(t);
  const a = await send('register', alice);
  const b = await send('register', bob);
  assert.equal(a.status, 200);
  assert.equal(a.user.email, 'alice@example.com');
  assert.match(a.set, /^__Host-mauqa=.*HttpOnly.*SameSite=Lax.*Secure/);
  assert.deepEqual(await authenticate(request(a.cookie), db), a.user);
  assert.equal(await authenticate(request(), db), null);

  const row = (await db.execute('SELECT * FROM students JOIN sessions ON students.id=sessions.student_id')).rows[0];
  assert.notEqual(row.token_hash, a.cookie.split('=')[1]);
  assert.ok(!JSON.stringify(row).includes(alice.password));

  const state = {
    profile: {
      level: 'masters',
      field: 'Computer Science',
      skills: 'Python, AI',
      support: 'full',
      reminderPrefs: { emailOptIn: true, defaultOffset: 7 },
    },
    saved: ['daad', 'usefp'],
    steps: { daad: 2 },
    alerts: { daad: new Date('2030-01-01T09:00:00.000Z').toISOString() },
    checklist: { 'daad-0': true },
  };
  const body = { state, accountId: a.user.id, version: a.version };
  assert.equal((await send('sync', body, b.cookie)).error, 'account_changed');
  assert.equal((await send('sync', body)).error, 'auth_required');
  assert.equal((await send('sync', { ...body, state: { ...state, saved: ['__proto__'] } }, a.cookie)).error, 'invalid_state');

  const writes = await Promise.all([send('sync', body, a.cookie), send('sync', body, a.cookie)]);
  assert.deepEqual(writes.map(x => x.status).sort(), [200, 409]);
  assert.equal(writes.find(x => x.status === 409).error, 'conflict');

  const updatedProfile = await send(
    'update_profile',
    { name: 'Alice Ahmad', state, accountId: a.user.id, version: a.version + 1 },
    a.cookie
  );
  assert.equal(updatedProfile.status, 200);
  assert.equal(updatedProfile.user.name, 'Alice Ahmad');

  assert.deepEqual((await send('session', {}, b.cookie)).state.saved, []);
  assert.deepEqual((await send('session', {}, a.cookie)).state, state);
  assert.equal((await send('logout', {}, a.cookie)).user, null);
  assert.equal((await send('session', {}, a.cookie)).user, null);
  assert.deepEqual((await send('login', alice)).state, state);
});

test('forgot password and reset password rotate auth_epoch and invalidate old sessions', async t => {
  const { db, send } = await setup(t);
  const a = await send('register', alice);

  // On localhost without email credentials, demoCode is issued for testing; on https non-local it is withheld.
  const prodForgot = await send('forgot_password', { email: alice.email });
  assert.equal(prodForgot.ok, true);
  assert.equal(prodForgot.demoCode, undefined);

  const localForgot = await send('forgot_password', { email: alice.email }, '', 'http://127.0.0.1:3000/api/mauqa');
  assert.equal(localForgot.ok, true);
  assert.equal(localForgot.delivery, 'local_demo');
  assert.ok(localForgot.demoCode);

  const badReset = await send('reset_password', {
    email: alice.email,
    code: 'wrong-code',
    newPassword: bob.password,
  });
  assert.equal(badReset.error, 'invalid_reset_code');

  const okReset = await send('reset_password', {
    email: alice.email,
    code: localForgot.demoCode,
    newPassword: bob.password,
  });
  assert.equal(okReset.status, 200);
  assert.equal(await authenticate(request(a.cookie), db), null);
  assert.equal((await send('login', alice)).error, 'invalid_credentials');
  const logged = await send('login', { email: alice.email, password: bob.password });
  assert.equal(logged.user.id, a.user.id);
});

test('password rotation invalidates sessions and deletion requires password', async t => {
  const { db, send } = await setup(t);
  const a = await send('register', alice);
  const other = await send('login', alice);
  assert.equal((await send('login', { ...alice, password: bob.password })).error, 'invalid_credentials');
  assert.equal((await send('register', alice)).error, 'email_taken');
  assert.equal((await send('delete_account', bob, a.cookie)).error, 'invalid_credentials');
  const updated = await send('change_password', { ...alice, newPassword: bob.password }, a.cookie);
  assert.equal(updated.status, 200);
  for (const session of [a, other]) assert.equal(await authenticate(request(session.cookie), db), null);
  assert.equal((await send('delete_account', { password: bob.password }, updated.cookie)).status, 200);
  assert.deepEqual((await db.execute('SELECT id FROM students')).rows, []);
  assert.deepEqual((await db.execute('SELECT token_hash FROM sessions')).rows, []);
});

test('expiry, limits, input checks and no serverless SQLite fallback', async t => {
  const { db, send } = await setup(t);
  await assert.rejects(openDatabase({ VERCEL: '1' }), /unavailable/);
  await assert.rejects(openDatabase({ TURSO_DATABASE_URL: 'libsql://test.invalid' }), /unavailable/);
  assert.equal((await send('register', { ...alice, password: '1234' })).error, 'weak_password');
  assert.equal((await send('register', { ...alice, email: 'wrong' })).error, 'invalid_email');
  const a = await send('register', alice);
  await db.execute('UPDATE sessions SET expires_at=0');
  assert.equal(await authenticate(request(a.cookie), db), null);
  for (let n = 0; n < 20; n++) assert.equal(await allowAI(db, a.user.id), true);
  assert.equal(await allowAI(db, a.user.id), false);
  for (let n = 0; n < 12; n++) await send('login', { email: bob.email, password: 'x' });
  assert.equal((await send('login', bob)).error, 'rate_limited');
});

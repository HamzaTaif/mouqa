import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openDatabase } from '../database/database.mjs';
import { handleAccount } from '../server/accounts.mjs';
import { saveReminder, listReminders, deleteReminder, dispatchDueReminders } from '../server/reminders.mjs';

const req = () => new Request('https://mauqa.example/api/mauqa', { method: 'POST' });

test('reminders prevent duplicates, enforce ownership, and dispatch email once when configured', async t => {
  const db = await openDatabase({ MAUQA_DB_PATH: ':memory:' });
  t.after(() => db.close());

  const aRes = await (await handleAccount(req(), { op: 'register', name: 'Ali', email: 'ali@example.com', password: 'password 12345' }, db)).json();
  const bRes = await (await handleAccount(req(), { op: 'register', name: 'Sana', email: 'sana@example.com', password: 'password 12345' }, db)).json();

  const future = new Date(Date.now() + 3600_000).toISOString();
  const first = await saveReminder(db, aRes.user, { programId: 'hec-need', remindAt: future, offsetDays: 3, emailEnabled: true });
  assert.equal(first.duplicate, false);

  const dup = await saveReminder(db, aRes.user, { programId: 'hec-need', remindAt: future, offsetDays: 7, emailEnabled: true });
  assert.equal(dup.duplicate, true);
  assert.equal((await listReminders(db, aRes.user.id)).length, 1);
  assert.equal((await listReminders(db, bRes.user.id)).length, 0);

  // Bob cannot delete Ali's reminder
  assert.equal(await deleteReminder(db, bRes.user.id, first.reminder.id), false);
  assert.equal((await listReminders(db, aRes.user.id)).length, 1);

  // Unconfigured email returns configured=false without sending
  assert.deepEqual(await dispatchDueReminders(db, {}), { processed: 0, sent: 0, configured: false });

  // Force reminder due in past and mock Resend API
  await db.execute('UPDATE reminders SET remind_at = 100 WHERE id=?', [first.reminder.id]);
  const calls = [];
  t.mock.method(globalThis, 'fetch', async (url, init) => {
    calls.push({ url, body: JSON.parse(init.body) });
    return Response.json({ id: 'email_123' }, { status: 200 });
  });

  const env = { RESEND_API_KEY: 'test-key', MAIL_FROM: 'noreply@mauqa.example' };
  const sent1 = await dispatchDueReminders(db, env);
  assert.deepEqual(sent1, { processed: 1, sent: 1, configured: true });
  assert.equal(calls.length, 1);
  assert.deepEqual(calls[0].body.to, ['ali@example.com']);

  // Second run must not duplicate notification
  const sent2 = await dispatchDueReminders(db, env);
  assert.deepEqual(sent2, { processed: 0, sent: 0, configured: true });
  assert.equal(calls.length, 1);
});

import { randomUUID } from 'node:crypto';
import { catalogue } from './catalogue.mjs';

const byId = new Map(catalogue.map(p => [p.id, p]));

export async function sendMail({ to, subject, text, html }, env = process.env) {
  const apiKey = (env.RESEND_API_KEY || '').trim();
  const from = (env.MAIL_FROM || '').trim();
  if (!apiKey || !from) return { sent: false, reason: 'email_unconfigured' };
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    signal: AbortSignal.timeout(8000),
    headers: {
      Authorization: 'Bearer ' + apiKey,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ from, to: [to], subject, text, html }),
  });
  return { sent: res.ok, status: res.status };
}

export async function saveReminder(db, student, body) {
  const programId = typeof body?.programId === 'string' ? body.programId : '';
  const program = byId.get(programId);
  if (!program) return { error: 'invalid_program', status: 400 };

  const rawWhen = typeof body?.remindAt === 'string' ? body.remindAt : '';
  const ts = Date.parse(rawWhen);
  if (!Number.isFinite(ts) || ts <= Date.now()) {
    return { error: 'invalid_time', status: 400 };
  }
  const remindAt = Math.floor(ts / 1000);
  const offsetDays =
    body?.offsetDays == null ? null : Number.isInteger(body.offsetDays) && [0, 1, 3, 7].includes(body.offsetDays) ? body.offsetDays : null;
  const emailEnabled = body?.emailEnabled === true ? 1 : 0;

  const id = randomUUID();
  const now = Math.floor(Date.now() / 1000);
  const existing = (
    await db.execute(
      'SELECT id, program_id, remind_at, offset_days, email_enabled, sent_at FROM reminders WHERE student_id=? AND program_id=? AND remind_at=?',
      [student.id, programId, remindAt]
    )
  ).rows[0];

  if (existing) {
    await db.execute(
      'UPDATE reminders SET email_enabled=?, offset_days=? WHERE id=? AND student_id=?',
      [emailEnabled, offsetDays, existing.id, student.id]
    );
    return {
      reminder: {
        id: existing.id,
        programId,
        remindAt: new Date(remindAt * 1000).toISOString(),
        offsetDays,
        emailEnabled: !!emailEnabled,
        sentAt: existing.sent_at ? new Date(existing.sent_at * 1000).toISOString() : null,
      },
      duplicate: true,
    };
  }

  await db.execute(
    `INSERT INTO reminders(id, student_id, program_id, remind_at, offset_days, email_enabled, created_at)
     VALUES(?,?,?,?,?,?,?)`,
    [id, student.id, programId, remindAt, offsetDays, emailEnabled, now]
  );

  return {
    reminder: {
      id,
      programId,
      remindAt: new Date(remindAt * 1000).toISOString(),
      offsetDays,
      emailEnabled: !!emailEnabled,
      sentAt: null,
    },
    duplicate: false,
  };
}

export async function listReminders(db, studentId) {
  const rows = (
    await db.execute(
      'SELECT id, program_id, remind_at, offset_days, email_enabled, sent_at FROM reminders WHERE student_id=? ORDER BY remind_at ASC LIMIT 100',
      [studentId]
    )
  ).rows;
  return rows.map(r => ({
    id: r.id,
    programId: r.program_id,
    remindAt: new Date(r.remind_at * 1000).toISOString(),
    offsetDays: r.offset_days,
    emailEnabled: !!r.email_enabled,
    sentAt: r.sent_at ? new Date(r.sent_at * 1000).toISOString() : null,
  }));
}

export async function deleteReminder(db, studentId, reminderId) {
  if (typeof reminderId !== 'string' || !reminderId) return false;
  const res = await db.execute('DELETE FROM reminders WHERE id=? AND student_id=?', [
    reminderId,
    studentId,
  ]);
  return res.changes > 0;
}

export async function dispatchDueReminders(db, env = process.env) {
  if (!(env.RESEND_API_KEY || '').trim() || !(env.MAIL_FROM || '').trim()) {
    return { processed: 0, sent: 0, configured: false };
  }
  const now = Math.floor(Date.now() / 1000);
  const due = (
    await db.execute(
      `SELECT r.id, r.program_id, r.remind_at, u.email, u.name
       FROM reminders r
       JOIN students u ON u.id = r.student_id
       WHERE r.email_enabled = 1 AND r.sent_at IS NULL AND r.remind_at <= ?
       ORDER BY r.remind_at ASC LIMIT 25`,
      [now]
    )
  ).rows;

  let sent = 0;
  for (const row of due) {
    const program = byId.get(row.program_id);
    if (!program) continue;
    // Claim atomically before sending to prevent duplicate notifications.
    const claimed = await db.execute(
      'UPDATE reminders SET sent_at=? WHERE id=? AND sent_at IS NULL',
      [now, row.id]
    );
    if (!claimed.changes) continue;

    const first = row.name.split(/\s+/)[0] || 'Student';
    const res = await sendMail(
      {
        to: row.email,
        subject: `Mauqa Reminder: ${program.name}`,
        text: `Hi ${first},\n\nThis is your scheduled reminder to review ${program.name} (${program.org}).\nOfficial page: ${program.url}\n\nConfirm current deadlines and eligibility directly with the provider.`,
      },
      env
    ).catch(() => ({ sent: false }));

    if (res.sent) {
      sent++;
    } else {
      await db.execute('UPDATE reminders SET sent_at=NULL WHERE id=?', [row.id]);
    }
  }
  return { processed: due.length, sent, configured: true };
}

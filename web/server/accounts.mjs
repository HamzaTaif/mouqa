import { createHash, randomBytes, randomUUID, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { sendMail } from './reminders.mjs';

const kdf = promisify(scrypt);
const sha = value => createHash('sha256').update(value).digest('hex');
const ttl = 14 * 86400;
const resetTtl = 15 * 60;
const now = () => Math.floor(Date.now() / 1000);
const one = async (db, sql, args) => (await db.execute(sql, args)).rows[0];
const defaults = () => ({
  profile: { level: '', field: '', skills: '', support: 'self', reminderPrefs: { emailOptIn: false, defaultOffset: 3 } },
  saved: [],
  steps: {},
  alerts: {},
  checklist: {},
});
const plain = x => !!x && typeof x === 'object' && Object.getPrototypeOf(x) === Object.prototype;
const id = x => typeof x === 'string' && /^[a-z0-9][a-z0-9-]{0,63}$/.test(x) && x !== 'constructor';
const text = (s, max) => typeof s === 'string' && s.length <= max && !/[\x00-\x1f\x7f<>]/u.test(s);

const validLevels = new Set(['', 'school', 'college', 'bachelors', 'masters', 'phd', 'postgrad']);
const validSupport = new Set(['full', 'partial', 'self', 'either', 'help']);

export function cleanState(state) {
  if (!plain(state) || !plain(state.profile)) return null;
  const {
    profile: { level = '', field = '', skills = '', support = 'either', reminderPrefs },
    saved,
    steps,
    alerts,
    checklist,
  } = state;

  if (
    !validLevels.has(level) ||
    !text(field, 80) ||
    !text(skills, 120) ||
    !validSupport.has(support) ||
    !Array.isArray(saved) ||
    saved.length > 100 ||
    !saved.every(id) ||
    new Set(saved).size !== saved.length
  ) {
    return null;
  }

  let cleanPrefs;
  if (reminderPrefs !== undefined) {
    if (!plain(reminderPrefs)) return null;
    const emailOptIn = Boolean(reminderPrefs.emailOptIn);
    const defaultOffset = [0, 1, 3, 7].includes(reminderPrefs.defaultOffset)
      ? reminderPrefs.defaultOffset
      : 3;
    cleanPrefs = { emailOptIn, defaultOffset };
  }

  const entries = (o, limit, ok) =>
    plain(o) &&
    Object.keys(o).length <= limit &&
    Object.entries(o).every(([key, val]) => ok(key, val));

  if (
    !entries(steps, 100, (k, v) => id(k) && Number.isInteger(v) && v >= 0 && v <= 4) ||
    !entries(
      alerts,
      100,
      (k, v) =>
        id(k) &&
        typeof v === 'string' &&
        v.length === 24 &&
        Number.isFinite(Date.parse(v)) &&
        new Date(v).toISOString() === v
    ) ||
    !entries(checklist, 300, (k, v) => /-[012]$/.test(k) && id(k.slice(0, -2)) && typeof v === 'boolean')
  ) {
    return null;
  }

  const unique = new Set([
    ...saved,
    ...Object.keys(steps),
    ...Object.keys(alerts),
    ...Object.keys(checklist).map(k => k.slice(0, -2)),
  ]);
  if (unique.size > 100) return null;

  const cleanedProfile = { level, skills, support };
  if (field) cleanedProfile.field = field;
  if (cleanPrefs) cleanedProfile.reminderPrefs = cleanPrefs;

  return { profile: cleanedProfile, saved, steps, alerts, checklist };
}

const validPass = p => typeof p === 'string' && p.length >= 10 && p.length <= 128 && p.trim() !== '';

async function derive(password, salt = randomBytes(16).toString('hex')) {
  const digest = await kdf(password, salt, 32, { N: 32768, r: 8, p: 3, maxmem: 64 * 1024 ** 2 });
  return salt + ':' + digest.toString('hex');
}

async function verify(password, existing) {
  if (!validPass(password)) return false;
  const actual = await derive(password, existing?.split(':')[0]);
  return !!existing && actual.length === existing.length && timingSafeEqual(Buffer.from(actual), Buffer.from(existing));
}

async function limit(db, key, max, seconds) {
  const t = now();
  const count = await one(
    db,
    `INSERT INTO account_limits(bucket, hits, reset_at) VALUES(?,1,?)
    ON CONFLICT(bucket) DO UPDATE SET
      hits = CASE WHEN reset_at <= ? THEN 1 ELSE hits + 1 END,
      reset_at = CASE WHEN reset_at <= ? THEN excluded.reset_at ELSE reset_at END
    RETURNING hits`,
    [sha(key), t + seconds, t, t]
  );
  return count.hits <= max;
}

export const allowAI = (db, userId) => limit(db, 'ai:' + userId, 20, 600);
const secure = req => new URL(req.url).protocol === 'https:' || !!process.env.VERCEL;
const cookieName = req => (secure(req) ? '__Host-mauqa' : 'mauqa_local');

function tokenHash(req) {
  const prefix = cookieName(req) + '=';
  const value = (req.headers.get('cookie') || '')
    .split(';')
    .map(s => s.trim())
    .find(s => s.startsWith(prefix))
    ?.slice(prefix.length);
  return /^[A-Za-z0-9_-]{43}$/.test(value || '') ? sha(value) : '';
}

function cookie(req, value) {
  return (
    cookieName(req) +
    '=' +
    value +
    '; Path=/; HttpOnly; SameSite=Lax; Max-Age=' +
    (value ? ttl : 0) +
    (secure(req) ? '; Secure' : '')
  );
}

const publicUser = row => (row ? { id: row.id, name: row.name, email: row.email } : null);
const headers = { 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff' };

function success(row, set) {
  return Response.json(
    {
      user: publicUser(row),
      state: row ? JSON.parse(row.state) : null,
      version: row?.version ?? 0,
    },
    { headers: set ? { ...headers, 'Set-Cookie': set } : headers }
  );
}

function error(code, status = 400) {
  return Response.json({ error: code }, { status, headers });
}

async function current(req, db) {
  const hash = tokenHash(req);
  return hash
    ? one(
        db,
        `SELECT u.* FROM students u JOIN sessions s ON s.student_id=u.id
         WHERE s.token_hash=? AND s.auth_epoch=u.auth_epoch AND s.expires_at>?`,
        [hash, now()]
      )
    : null;
}

export async function authenticate(req, db) {
  return publicUser(await current(req, db));
}

async function start(req, db, row) {
  const token = randomBytes(32).toString('base64url');
  const t = now();
  await db.execute(
    `DELETE FROM sessions WHERE expires_at <= ? OR token_hash = ?
     OR (student_id=? AND auth_epoch < ?)`,
    [t, tokenHash(req), row.id, row.auth_epoch]
  );
  await db.execute('DELETE FROM account_limits WHERE reset_at <= ?', [t]);
  const inserted = await one(
    db,
    `INSERT INTO sessions(token_hash, student_id, auth_epoch, expires_at)
     SELECT ?, id, auth_epoch, ? FROM students WHERE id=? AND auth_epoch=? RETURNING student_id`,
    [sha(token), t + ttl, row.id, row.auth_epoch]
  );
  return inserted ? success(row, cookie(req, token)) : error('auth_required', 401);
}

async function processAccount(req, body, db) {
  const { op, password, newPassword } = body || {};
  const ip =
    (process.env.VERCEL
      ? req.headers.get('x-vercel-forwarded-for')
      : req.headers.get('x-mauqa-ip')
    )
      ?.split(',')[0]
      .trim() || 'local';
  if (!(await limit(db, 'all:' + ip, 300, 60))) return error('rate_limited', 429);
  if (op === 'session') return success(await current(req, db));
  if (op === 'logout') {
    await db.execute('DELETE FROM sessions WHERE token_hash=?', [tokenHash(req)]);
    return success(null, cookie(req, ''));
  }

  if (op === 'forgot_password') {
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    if (!text(email, 254) || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return error('invalid_email');
    if (
      !(await limit(db, 'reset:' + ip, 20, 300)) ||
      !(await limit(db, 'reset_email:' + email, 6, 300))
    ) {
      return error('rate_limited', 429);
    }
    const t = now();
    await db.execute('DELETE FROM password_resets WHERE expires_at <= ? OR used = 1', [t]);
    const row = await one(db, 'SELECT id, name, email FROM students WHERE email=?', [email]);
    const emailConfigured =
      !!(process.env.RESEND_API_KEY || '').trim() && !!(process.env.MAIL_FROM || '').trim();
    const isLocalHost =
      !process.env.VERCEL &&
      !process.env.VERCEL_ENV &&
      ['localhost', '127.0.0.1'].includes(new URL(req.url).hostname);

    let demoCode;
    if (row) {
      const code = randomBytes(9).toString('base64url');
      await db.execute('DELETE FROM password_resets WHERE student_id=?', [row.id]);
      await db.execute(
        'INSERT INTO password_resets(token_hash, student_id, expires_at, used) VALUES(?,?,?,0)',
        [sha(code), row.id, t + resetTtl]
      );
      if (emailConfigured) {
        await sendMail({
          to: row.email,
          subject: 'Mauqa password reset code',
          text: `Hi ${row.name.split(/\s+/)[0]},\n\nYour Mauqa password reset code is: ${code}\nIt expires in 15 minutes.`,
        }).catch(() => {});
      } else if (isLocalHost) {
        demoCode = code;
      }
    }
    return Response.json(
      {
        ok: true,
        delivery: emailConfigured ? 'email' : isLocalHost ? 'local_demo' : 'none',
        ...(demoCode ? { demoCode } : {}),
      },
      { headers }
    );
  }

  if (op === 'reset_password') {
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const code = typeof body.code === 'string' ? body.code.trim() : '';
    if (!text(email, 254) || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return error('invalid_email');
    if (!validPass(newPassword)) return error('weak_password');
    if (!code || code.length > 128) return error('invalid_reset_code');
    if (
      !(await limit(db, 'reset:' + ip, 20, 300)) ||
      !(await limit(db, 'reset_email:' + email, 10, 300))
    ) {
      return error('rate_limited', 429);
    }
    const t = now();
    const match = await one(
      db,
      `SELECT u.*, r.token_hash AS reset_hash
       FROM password_resets r
       JOIN students u ON u.id = r.student_id
       WHERE r.token_hash=? AND u.email=? AND r.used=0 AND r.expires_at>?`,
      [sha(code), email, t]
    );
    if (!match) return error('invalid_reset_code', 400);
    await db.execute('UPDATE password_resets SET used=1 WHERE token_hash=?', [match.reset_hash]);
    const updated = await one(
      db,
      `UPDATE students SET password_hash=?, auth_epoch=auth_epoch+1 WHERE id=? AND auth_epoch=? RETURNING *`,
      [await derive(newPassword), match.id, match.auth_epoch]
    );
    return updated ? start(req, db, updated) : error('invalid_reset_code', 400);
  }

  if (op === 'register' || op === 'login') {
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    if (!text(email, 254) || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return error('invalid_email');
    if (
      !(await limit(db, 'password:' + ip, 50, 300)) ||
      !(await limit(db, 'email:' + email, 12, 300))
    ) {
      return error('rate_limited', 429);
    }
    if (op === 'login') {
      const row = await one(db, 'SELECT * FROM students WHERE email=?', [email]);
      if (!(await verify(password, row?.password_hash))) return error('invalid_credentials', 401);
      return start(req, db, row);
    }
    if (!text(body.name, 80) || !body.name.trim()) return error('invalid_name');
    if (!validPass(password)) return error('weak_password');
    const state = cleanState(body.state ?? defaults());
    if (!state) return error('invalid_state');
    const row = await one(
      db,
      `INSERT INTO students(id,name,email,password_hash,state,created_at)
       VALUES(?,?,?,?,?,?) ON CONFLICT(email) DO NOTHING RETURNING *`,
      [randomUUID(), body.name.trim(), email, await derive(password), JSON.stringify(state), now()]
    );
    return row ? start(req, db, row) : error('email_taken', 409);
  }

  if (!['sync', 'update_profile', 'change_password', 'delete_account'].includes(op)) {
    return error('invalid_op');
  }
  const row = await current(req, db);
  if (!row) return error('auth_required', 401);
  if ((op === 'sync' || op === 'update_profile' || body.accountId !== undefined) && body.accountId !== row.id) {
    return error('account_changed', 409);
  }

  const guard = `id=? AND auth_epoch=? AND EXISTS(SELECT 1 FROM sessions
    WHERE token_hash=? AND student_id=students.id AND auth_epoch=students.auth_epoch AND expires_at>?)`;
  const args = () => [row.id, row.auth_epoch, tokenHash(req), now()];

  if (op === 'sync' || op === 'update_profile') {
    const state = cleanState(body.state);
    if (!state || !Number.isSafeInteger(body.version)) return error('invalid_state');
    const nextName =
      typeof body.name === 'string' && body.name.trim()
        ? text(body.name.trim(), 80)
          ? body.name.trim()
          : null
        : row.name;
    if (!nextName) return error('invalid_name');
    const updated = await one(
      db,
      `UPDATE students SET name=?, state=?, version=version+1
       WHERE version=? AND ${guard} RETURNING *`,
      [nextName, JSON.stringify(state), body.version, ...args()]
    );
    return updated ? success(updated) : error('conflict', 409);
  }

  if (!(await limit(db, 'change:' + row.id, 8, 300))) return error('rate_limited', 429);
  if (!(await verify(password, row.password_hash))) return error('invalid_credentials', 401);

  if (op === 'delete_account') {
    const deleted = await one(db, `DELETE FROM students WHERE ${guard} RETURNING id`, args());
    if (!deleted) return error('auth_required', 401);
    await db.execute('DELETE FROM sessions WHERE student_id=?', [row.id]);
    return success(null, cookie(req, ''));
  }

  if (!validPass(newPassword) || password === newPassword) return error('weak_password');
  const updated = await one(
    db,
    `UPDATE students SET password_hash=?,auth_epoch=auth_epoch+1
     WHERE ${guard} RETURNING *`,
    [await derive(newPassword), ...args()]
  );
  return updated ? start(req, db, updated) : error('auth_required', 401);
}

export async function handleAccount(req, body, db) {
  try {
    if (req.method !== 'POST') return error('invalid_op', 405);
    return await processAccount(req, body, db);
  } catch {
    return error('unavailable', 503);
  }
}

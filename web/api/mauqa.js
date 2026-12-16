// Web-standard handler shared by Vercel Functions and the local Node server.
import { searchForStudent } from '../server/search.mjs';
import { getDb } from '../database/database.mjs';
import { handleAccount, authenticate, allowAI } from '../server/accounts.mjs';
import { saveReminder, listReminders, deleteReminder } from '../server/reminders.mjs';
import { planWithAI } from '../ai/planner.mjs';
import { catalogue } from '../server/catalogue.mjs';

const MAX = 32768;
const reply = (value, status = 200) =>
  Response.json(value, {
    status,
    headers: { 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff' },
  });
const fail = (error, status) => reply({ error }, status);
const validId = id => catalogue.some(p => p.id === id && id !== 'sbp-summer');
const ids = x => (Array.isArray(x) ? [...new Set(x.filter(validId))].slice(0, 20) : []);
const clip = (v, n) => (typeof v === 'string' ? v.trim().slice(0, n) : '');

export async function POST(req) {
  try {
    const origin = new URL(req.url).origin;
    if (
      req.headers.get('origin') !== origin ||
      !/^application\/json(?:;|$)/i.test(req.headers.get('content-type') || '')
    ) {
      return fail('invalid_request', 403);
    }
    if (Number(req.headers.get('content-length') || 0) > MAX) return fail('too_large', 413);
    const raw = await req.text();
    if (Buffer.byteLength(raw) > MAX) return fail('too_large', 413);
    let b;
    try {
      b = JSON.parse(raw);
    } catch {
      return fail('invalid_request', 400);
    }
    if (!b || typeof b.op !== 'string') return fail('invalid_request', 400);

    const db = await getDb();

    if (b.op === 'discover') {
      const session = await handleAccount(req, { op: 'session' }, db);
      if (!session.ok) return session;
      const { user, state } = await session.json();
      if (!user || user.id !== b.accountId) return fail('auth_required', 401);
      if (!state.profile.level) return fail('profile_required', 400);
      return reply(await searchForStudent(state.profile, process.env.MAUQA_OFFLINE === '1'));
    }

    if (b.op === 'plan') {
      const user = await authenticate(req, db);
      if (!user || user.id !== b.accountId) return fail('auth_required', 401);
      if (!process.env.OPENAI_API_KEY?.trim()) return reply({ plan: null });
      if (!(await allowAI(db, user.id))) return fail('rate_limited', 429);
      const text = clip(b.text, 450);
      if (!text) return fail('invalid_request', 400);
      const history = (Array.isArray(b.history) ? b.history : [])
        .slice(-3)
        .map(h => ({ question: clip(h?.question, 350), answer: '', ids: ids(h?.ids) }));
      const profile = {
        level: clip(b.profile?.level, 30),
        field: clip(b.profile?.field, 80),
        skills: clip(b.profile?.skills, 120),
        support: clip(b.profile?.support, 12),
      };
      const plan = await planWithAI({
        text,
        ur: b.ur === true,
        programs: catalogue.filter(p => validId(p.id)),
        profile,
        saved: ids(b.saved),
        history,
      });
      return reply({ plan });
    }

    if (['save_reminder', 'list_reminders', 'delete_reminder'].includes(b.op)) {
      const user = await authenticate(req, db);
      if (!user || user.id !== b.accountId) return fail('auth_required', 401);
      if (b.op === 'list_reminders') {
        return reply({ reminders: await listReminders(db, user.id) });
      }
      if (b.op === 'delete_reminder') {
        const deleted = await deleteReminder(db, user.id, b.reminderId);
        return reply({ deleted });
      }
      const saved = await saveReminder(db, user, b);
      if (saved.error) return fail(saved.error, saved.status);
      return reply(saved);
    }

    const response = await handleAccount(req, b, db);
    if (['session', 'register', 'login', 'change_password', 'reset_password'].includes(b.op)) {
      response.headers.set('X-Mauqa-AI', process.env.OPENAI_API_KEY?.trim() ? 'available' : 'off');
      const emailReady = !!(process.env.RESEND_API_KEY || '').trim() && !!(process.env.MAIL_FROM || '').trim();
      response.headers.set('X-Mauqa-Email', emailReady ? 'available' : 'off');
    }
    response.headers.set('Cache-Control', 'private, no-store');
    return response;
  } catch {
    return fail('unavailable', 503);
  }
}

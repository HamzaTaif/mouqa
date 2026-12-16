import { readFile, mkdir, chmod } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, resolve, sep } from 'node:path';

const schema = new URL('./schema.sql', import.meta.url);
const webRoot = fileURLToPath(new URL('../', import.meta.url));
const unavailable = () => new Error('Database unavailable');

function encode(value) {
  if (value == null) return { type: 'null' };
  if (typeof value === 'string') return { type: 'text', value };
  if (Number.isSafeInteger(value)) return { type: 'integer', value: String(value) };
  if (Number.isFinite(value)) return { type: 'float', value };
  throw new TypeError('Unsupported SQL parameter');
}

function decode(cell) {
  if (cell.type === 'null') return null;
  if (cell.type === 'integer') return Number(cell.value);
  return cell.value;
}

function hosted(uri, token) {
  const endpoint = new URL(uri.replace(/^(libsql|turso):\/\//i, 'https://'));
  if (
    endpoint.protocol !== 'https:' ||
    endpoint.username ||
    endpoint.password ||
    endpoint.pathname !== '/' ||
    endpoint.search ||
    endpoint.hash
  ) {
    throw unavailable();
  }
  endpoint.pathname = '/v2/pipeline';

  async function pipeline(statements) {
    const requests = statements.map(([sql, args = []]) => ({
      type: 'execute',
      stmt: { sql, args: args.map(encode) },
    }));
    requests.push({ type: 'close' });
    const res = await fetch(endpoint, {
      method: 'POST',
      redirect: 'error',
      cache: 'no-store',
      signal: AbortSignal.timeout(8000),
      headers: { authorization: 'Bearer ' + token, 'content-type': 'application/json' },
      body: JSON.stringify({ requests }),
    });
    if (!res.ok) throw unavailable();
    const { results } = await res.json();
    if (
      !Array.isArray(results) ||
      results.length !== requests.length ||
      results.some(r => r.type !== 'ok')
    ) {
      throw unavailable();
    }
    return results.slice(0, -1).map(({ response: { result } }) => ({
      rows: result.rows.map(values =>
        Object.fromEntries(result.cols.map((col, i) => [col.name, decode(values[i])]))
      ),
      changes: result.affected_row_count,
    }));
  }

  return {
    async init(sql) {
      const statements = sql.split(';').map(s => s.trim()).filter(Boolean);
      await pipeline(statements.map(s => [s]));
    },
    async execute(sql, args = []) {
      return (await pipeline([[sql, args]]))[0];
    },
  };
}

export async function openDatabase(env = process.env) {
  const { TURSO_DATABASE_URL: uri, TURSO_AUTH_TOKEN: token, MAUQA_DB_PATH: path } = env;
  const init = await readFile(schema, 'utf8');
  if (uri || token || env.VERCEL || env.VERCEL_ENV) {
    if (!uri || !token) throw unavailable();
    const db = hosted(uri, token);
    await db.init(init);
    return db;
  }

  const { DatabaseSync } = await import('node:sqlite');
  const location = path === ':memory:' ? path : resolve(path || resolve(webRoot, '.data/mauqa.sqlite'));
  if (location !== ':memory:') {
    if (location.startsWith(resolve(webRoot, 'public') + sep)) throw unavailable();
    await mkdir(dirname(location), { recursive: true, mode: 0o700 });
  }
  const db = new DatabaseSync(location, { timeout: 5000 });
  if (location !== ':memory:') await chmod(location, 0o600);
  db.exec('PRAGMA foreign_keys=ON; PRAGMA journal_mode=WAL;');
  db.exec(init);
  return {
    async execute(sql, args = []) {
      const query = db.prepare(sql);
      if (query.columns().length) {
        const rows = query.all(...args).map(row => ({ ...row }));
        return { rows, changes: /^\s*(UPDATE|INSERT|DELETE)/i.test(sql) ? rows.length : 0 };
      }
      return { rows: [], changes: Number(query.run(...args).changes) };
    },
    close() {
      db.close();
    },
  };
}

let pending;
export function getDb() {
  pending ??= openDatabase().catch(() => {
    pending = undefined;
    throw unavailable();
  });
  return pending;
}

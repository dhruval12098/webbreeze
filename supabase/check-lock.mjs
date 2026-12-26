// Proves that the public key can no longer reach the data, and that images still show.
//   node --env-file=.env.development.local supabase/check-lock.mjs
// It only tries to read, list, and write one throwaway image. The writes must be refused.
const url = process.env.NEXT_PUBLIC_SUPABASE_URL, anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY, service = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !anon || !service) throw new Error('Settings missing');
const as = (key, path, init = {}) => fetch(url + path, { ...init, headers: { apikey: key, authorization: `Bearer ${key}`, 'content-type': 'application/json', ...init.headers } });

const spec = await (await as(service, '/rest/v1/')).json();
const tables = Object.keys(spec.definitions || {});
let bad = tables.length ? 0 : 1;
const check = (name, ok, detail) => { if (!ok) bad++; console.log(ok ? 'ok ' : 'BAD', name, detail); };

const open = [];
for (const t of tables) { const r = await as(anon, `/rest/v1/${t}?select=*&limit=1`); if (r.status < 400) open.push(t); }
check('public key cannot read any table', !open.length, open.join(', ') || `${tables.length} tables refused`);
const w = await as(anon, '/rest/v1/enquiries', { method: 'POST', body: JSON.stringify({ name: 'lock check', email: 'x@example.test', message: 'x' }) });
check('public key cannot write', w.status >= 400, w.status);
const f = await as(anon, '/rest/v1/rpc/hit_rate_limit', { method: 'POST', body: JSON.stringify({ p_key: 'x', p_max: 1, p_seconds: 1 }) });
check('public key cannot call functions', f.status >= 400, f.status);
const l = await as(anon, '/storage/v1/object/list/homestay-images', { method: 'POST', body: JSON.stringify({ prefix: '', limit: 5 }) });
const names = await l.json();
check('public key cannot list images', !Array.isArray(names) || !names.length, l.status);
const u = await as(anon, '/storage/v1/object/homestay-images/lock-check.png', { method: 'POST', headers: { 'content-type': 'image/png' }, body: 'x' });
check('public key cannot upload images', u.status >= 400, u.status);
const [room] = await (await as(service, '/rest/v1/rooms?select=image1_url&image1_url=not.is.null&limit=1')).json();
if (room) check('images still open for visitors', (await fetch(room.image1_url)).status === 200, '');
process.exitCode = bad ? 1 : 0;

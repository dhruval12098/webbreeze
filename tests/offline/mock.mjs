// Local stand-ins for Supabase (PostgREST), Razorpay and SMTP. No real keys, data or network.
// Column names come from supabase/migrations, so writing an unknown column fails as it does for real.
// Of the database rules only these are simulated: no two active bookings for the same nights, and the unique
// rules on payments and booking_emails. The real ones are checked by supabase/check-bookings.mjs.
import http from 'http'; import net from 'net'; import crypto from 'crypto';
export const PORT = +process.env.MOCK_PORT || 54399, SMTP = +process.env.MOCK_SMTP || 54325;
import fs from 'fs';
const COLS = {};
const migrations = new URL('../../supabase/migrations/', import.meta.url);
for (const file of fs.readdirSync(migrations).filter(f => f.endsWith('.sql')).sort()) {
  const sql = fs.readFileSync(new URL(file, migrations), 'utf8').replace(/--.*$/gm, '');
  for (const [, table, cols] of sql.matchAll(/create table (?:if not exists )?(?:public\.)?(\w+) \(([\s\S]*?)\n\);/gi))
    COLS[table] = [...cols.matchAll(/^\s+(\w+) /gm)].map(c => c[1]).filter(c => !['constraint', 'primary', 'unique', 'check', 'foreign', 'exclude'].includes(c.toLowerCase()));
  for (const [, table, rest] of sql.matchAll(/alter table (?:only )?(?:public\.)?(\w+)([^;]*);/gi))
    for (const [, col] of rest.matchAll(/add column (?:if not exists )?(\w+)/gi)) COLS[table]?.push(col);
}
export const columns = COLS;
const DEF={payments:{status:'created',currency:'INR'},booking_emails:{status:'sending',attempts:1},users:{auth_method:'password',is_verified:false,is_active:true},newsletter_subscribers:{confirmed_at:null}};
const active = b => ['pending', 'confirmed'].includes(b.booking_status);
const clash = (t, r) => {
  const has = f => db[t].some(o => o.id !== r.id && f(o)), dup = { code: '23505', message: 'duplicate key' };
  if (t === 'bookings' && active(r) && has(o => active(o) && o.room_id === r.room_id && o.check_in_date < r.check_out_date && o.check_out_date > r.check_in_date)) return { code: '23P01', message: 'conflicting key value violates exclusion constraint' };
  if (t === 'payments' && has(o => o.razorpay_order_id === r.razorpay_order_id || (o.razorpay_payment_id && o.razorpay_payment_id === r.razorpay_payment_id) || (o.booking_id === r.booking_id && o.status === 'created' && r.status === 'created'))) return dup;
  if (t === 'booking_emails' && has(o => o.booking_id === r.booking_id && o.kind === r.kind)) return dup;
};
let db, rz, ctl, mails, calls, files, hits;
const refused = [];
export const refusedTotal = () => refused;
export const reset = () => { db = Object.fromEntries(Object.keys(COLS).map(t => [t, []]));
  rz = { orders: {}, payments: [], refunds: [] }; ctl = { failWebhookDb: false, delay: 0 }; mails = []; calls = []; files = {}; hits = {}; };
reset();
const body = r => new Promise(k => { const s = []; r.on('data', d => s.push(d)); r.on('end', () => k(Buffer.concat(s))); });
const send = (res, c, o) => { res.writeHead(c, { 'content-type': 'application/json', 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*', 'access-control-expose-headers': '*', 'content-range': `0-0/${Array.isArray(o) ? o.length : 0}` }); res.end(o === null ? '' : JSON.stringify(o)); };
const match = (row, q) => { for (const [k, v] of q) { if (['select', 'order', 'limit', 'columns', 'offset'].includes(k)) continue;
  if (v === 'is.null') { if (row[k] != null) return false; continue; }
  const i = v.indexOf('.'), op = v.slice(0, i), x = v.slice(i + 1), a = row[k];
  if (op === 'eq' && String(a) !== x) return false; if (op === 'lt' && !(a < x)) return false; if (op === 'gt' && !(a > x)) return false;
  if (op === 'gte' && !(a >= x)) return false; if (op === 'lte' && !(a <= x)) return false;
  if (op === 'in' && !x.slice(1, -1).split(',').map(s => s.replace(/"/g, '')).includes(String(a))) return false; } return true; };
const embed = (t, sel, r) => { const o = { ...r }; if (/\busers\s*\(/.test(sel)) o.users = db.users.find(u => u.id === r.user_id) || null; if (/\brooms\s*\(/.test(sel)) o.rooms = db.rooms.find(u => u.id === r.room_id) || null; return o; };
const server = http.createServer(async (req, res) => { const u = new URL(req.url, 'http://x'), buf = await body(req), role = req.headers.apikey;
  // As after the Phase 1 lock: the public key can do nothing at all.
  if (req.method !== 'OPTIONS' && /^\/(rest|storage)\//.test(u.pathname) && role !== 'mock-service') { refused.push(req.method + ' ' + u.pathname); return send(res, 401, { code: '42501', message: 'permission denied' }); }
  if (req.method === 'POST' && u.pathname.startsWith('/storage/v1/object/homestay-images/')) { const name = decodeURIComponent(u.pathname.slice('/storage/v1/object/homestay-images/'.length)); files[name] = { size: buf.length, type: req.headers['content-type'] }; return send(res, 200, { Key: 'homestay-images/' + name, Id: 'x' }); }
  const raw = buf.toString(), j = raw && !u.pathname.startsWith('/google/') ? JSON.parse(raw) : null;
  if (req.method === 'DELETE' && u.pathname === '/storage/v1/object/homestay-images') { const gone = j.prefixes.filter(n => files[n]); gone.forEach(n => delete files[n]); return send(res, 200, gone.map(name => ({ name }))); }
  if (u.pathname === '/rest/v1/rpc/hit_rate_limit') { hits[j.p_key] = (hits[j.p_key] || 0) + 1; return send(res, 200, hits[j.p_key] <= j.p_max); }
  if (req.method === 'OPTIONS') return send(res, 200, {});
  // Google sign-in: the code says who is signing in, for example "new@example.test"
  if (u.pathname === '/google/token') { const f = new URLSearchParams(raw); if (crypto.createHash('sha256').update(f.get('code_verifier') || '').digest('base64url') !== ctl.challenge) return send(res, 400, { error: 'invalid_grant' }); return send(res, 200, { access_token: f.get('code'), token_type: 'Bearer', expires_in: 3600 }); }
  if (u.pathname === '/google/userinfo') { const email = (req.headers.authorization || '').slice(7); return send(res, 200, { email, verified_email: !email.startsWith('unverified'), name: 'G', picture: null }); }
  if (u.pathname === '/__state') return send(res, 200, { db, rz, mails, calls });
  if (u.pathname.startsWith('/v1/')) { calls.push(req.method + ' ' + u.pathname); const bad = d => send(res, 400, { error: { code: 'BAD_REQUEST_ERROR', description: d } });
    if (ctl.razorpayDown) return send(res, 503, { error: { code: 'SERVER_ERROR', description: 'down' } });
    const p = u.pathname.split('/').slice(2);
    if (req.method === 'POST' && p[0] === 'orders') { if (!Number.isInteger(j.amount)) return bad('The amount must be an integer.'); if (j.amount < 100) return bad('The amount must be at least INR 1.00.');
      const o = { id: 'order_' + crypto.randomBytes(7).toString('hex'), entity: 'order', amount: j.amount, amount_paid: 0, amount_due: j.amount, currency: j.currency, receipt: j.receipt, status: 'created' }; rz.orders[o.id] = o; return send(res, 200, o); }
    if (p[0] === 'payments' && /^refunds?$/.test(p[2])) { const pay = rz.payments.find(x => x.id === p[1]); if (!pay) return bad('The id provided does not exist');
      if (req.method === 'GET') return send(res, 200, { items: rz.refunds.filter(x => x.payment_id === pay.id) });
      if (ctl.refund === 'refuse') return bad('Your account does not have enough balance to carry out the refund operation.');
      if (j.amount > pay.amount - rz.refunds.filter(x => x.payment_id === pay.id).reduce((n, x) => n + x.amount, 0)) return bad('The refund amount is more than what is left');
      const r = { id: 'rfnd_' + crypto.randomBytes(7).toString('hex'), entity: 'refund', payment_id: pay.id, amount: j.amount, currency: 'INR', status: ctl.refund === 'pending' ? 'pending' : 'processed', notes: j.notes }; rz.refunds.push(r);
      return ctl.refund === 'lost' ? send(res, 503, { error: { code: 'SERVER_ERROR', description: 'down' } }) : send(res, 200, r); }
    const o = rz.orders[p[1]]; if (!o) return bad('The id provided does not exist'); return p[2] === 'payments' ? send(res, 200, { items: rz.payments.filter(x => x.order_id === o.id) }) : send(res, 200, o); }
  const t = u.pathname.replace('/rest/v1/', ''), q = [...u.searchParams], single = /vnd.pgrst.object/.test(req.headers.accept || '');
  if (role === 'mock-service' && t === 'bookings') { if (ctl.delay) await new Promise(k => setTimeout(k, ctl.delay)); if (ctl.failWebhookDb) return send(res, 503, { message: 'database unavailable', code: '57P03' }); }
  if (!db[t]) return send(res, 404, { message: 'no table ' + t }); const sel = u.searchParams.get('select') || ''; let rows;
  if (['POST','PATCH'].includes(req.method) && COLS[t]) { const ks=COLS[t]; const badc=(Array.isArray(j)?j:[j]).flatMap(o=>Object.keys(o)).find(k=>!ks.includes(k)); if (badc) return send(res,400,{code:'PGRST204',message:"Could not find the '"+badc+"' column of '"+t+"' in the schema cache"}); }
  if (req.method === 'GET' || req.method === 'HEAD') { if (ctl.hang) return; rows = db[t].filter(r => match(r, q)); const by = (u.searchParams.get('order') || '').split(',').filter(Boolean).map(x => x.split('.')); if (by.length) rows.sort((a, b) => { for (const [k, d] of by) if (a[k] !== b[k]) return (a[k] < b[k] ? -1 : 1) * (d === 'desc' ? -1 : 1); return 0; }); const from = +u.searchParams.get('offset') || 0; if (u.searchParams.get('limit')) rows = rows.slice(from, from + +u.searchParams.get('limit')); }
  else if (req.method === 'POST') { await new Promise(k => setTimeout(k, 15)); const now = new Date().toISOString(); rows = (Array.isArray(j) ? j : [j]).map(r => ({ id: crypto.randomUUID(), ...(t === 'newsletter_subscribers' ? { token: crypto.randomUUID() } : {}), created_at: now, updated_at: now, ...(DEF[t]||{}), ...r })); for (const r of rows) { const no = clash(t, r); if (no) return send(res, 409, no); db[t].push(r); } }
  else if (req.method === 'PATCH') { rows = db[t].filter(r => match(r, q)); for (const r of rows) { const no = clash(t, { ...r, ...j }); if (no) return send(res, 409, no); } rows.forEach(r => Object.assign(r, j)); calls.push(`PATCH ${t} as ${role}`); }
  else if (req.method === 'DELETE') { rows = db[t].filter(r => match(r, q)); db[t] = db[t].filter(r => !rows.includes(r)); }
  rows = rows.map(r => embed(t, sel, r));
  if (single) return rows.length === 1 ? send(res, 200, rows[0]) : send(res, 406, { code: 'PGRST116', message: 'JSON object requested, multiple (or no) rows returned' });
  send(res, req.method === 'POST' ? 201 : 200, rows); });
const smtp = net.createServer(s => { let data = false, buf = ''; s.on('error', () => {}); if (ctl.mailDown) return s.destroy(); s.write('220 mock\r\n'); s.on('data', d => { buf += d; if (data) { if (buf.includes('\r\n.\r\n')) { mails.push({ to: (buf.match(/^To: (.*)$/m) || [])[1], subject: (buf.match(/^Subject: (.*)$/m) || [])[1], raw: buf }); data = false; buf = ''; s.write('250 ok\r\n'); } return; }
  let i; while ((i = buf.indexOf('\r\n')) >= 0) { const l = buf.slice(0, i); buf = buf.slice(i + 2); if (/^EHLO/i.test(l)) s.write('250-mock\r\n250 AUTH PLAIN LOGIN\r\n'); else if (/^AUTH/i.test(l)) s.write('235 ok\r\n'); else if (/^DATA/i.test(l)) { data = true; s.write('354 go\r\n'); return; } else if (/^QUIT/i.test(l)) { s.write('221 bye\r\n'); s.end(); } else s.write('250 ok\r\n'); } }); });
export const start = () => Promise.all([new Promise(k => server.listen(PORT, '127.0.0.1', k)), new Promise(k => smtp.listen(SMTP, '127.0.0.1', k))]);
export const stop = () => { server.close(); server.closeAllConnections(); smtp.close(); };
export const S = { get db() { return db; }, get rz() { return rz; }, get ctl() { return ctl; }, get mails() { return mails; }, get calls() { return calls; }, get files() { return files; } };
export const pay = (orderId, status = 'captured', method = 'upi') => { const o = rz.orders[orderId]; const p = { id: 'pay_' + crypto.randomBytes(7).toString('hex'), entity: 'payment', amount: o.amount, currency: o.currency, status, order_id: orderId, method, captured: status === 'captured' }; rz.payments.push(p); if (status === 'captured') Object.assign(o, { status: 'paid', amount_paid: o.amount, amount_due: 0 }); else o.status = 'attempted'; return p; };

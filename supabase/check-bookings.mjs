// Checks the booking and payment rules inside the real TEST database: npm test only imitates them.
//   node --env-file=.env.development.local supabase/check-bookings.mjs
// Makes a few rows marked example.test and removes them again.
import crypto from 'crypto';
import { createClient } from '@supabase/supabase-js';

const url = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
if (!url.includes('ddwwpsyazrwifgfpsyjb')) throw new Error('This check only runs on the test project');
const db = createClient(url, process.env.SUPABASE_SERVICE_ROLE_KEY);
let bad = 0;
const ok = (name, pass, detail = '') => { if (!pass) bad++; console.log(pass ? 'ok ' : 'BAD', name, detail); };

const { data: room } = await db.from('rooms').select('id').limit(1).single();
const { data: user, error } = await db.from('users').insert({ email: `check-${Date.now()}@example.test`, name: 'Check' }).select().single();
if (error) throw error;
try {
  const book = (from, to, status = 'pending') =>
    db.from('bookings').insert({ user_id: user.id, room_id: room.id, check_in_date: from, check_out_date: to, total_amount: 1, booking_status: status }).select().single();
  const all = await Promise.all(Array.from({ length: 10 }, () => book('2031-03-01', '2031-03-04')));
  ok('10 bookings at the same moment: one accepted', all.filter((r) => r.data).length === 1 && all.filter((r) => r.error?.code === '23P01').length === 9);
  const b = all.find((r) => r.data).data;
  ok('part of the same nights refused', (await book('2031-03-03', '2031-03-05')).error?.code === '23P01');
  const next = await book('2031-03-04', '2031-03-05');
  ok('next guest can arrive on the check-out day', !!next.data);
  ok('an unpaid booking gets a 15-minute hold', Math.abs(new Date(b.hold_expires_at) - new Date(b.created_at) - 9e5) < 5000);
  await db.from('bookings').update({ booking_status: 'cancelled' }).eq('id', b.id);
  ok('cancelled dates can be booked again', !!(await book('2031-03-01', '2031-03-04', 'confirmed')).data);
  ok('a cancelled booking cannot come back on taken dates', (await db.from('bookings').update({ booking_status: 'confirmed' }).eq('id', b.id)).error?.code === '23P01');
  ok('check-out before check-in refused', (await book('2031-04-02', '2031-04-01')).error?.code === '23514' || (await book('2031-04-02', '2031-04-01')).error?.code === '22000');
  const pay = (order) => db.from('payments').insert({ booking_id: b.id, razorpay_order_id: order, amount_paise: 100 });
  const id = 'order_check_' + crypto.randomUUID();
  const orders = await Promise.all([1, 2, 3].map((n) => pay(id + n)));
  ok('one open order per booking', orders.filter((r) => !r.error).length === 1 && orders.filter((r) => r.error?.code === '23505').length === 2);
  const mails = await Promise.all([1, 2, 3].map(() => db.from('booking_emails').insert({ booking_id: b.id, kind: 'confirmed_guest' })));
  ok('each email is claimed once', mails.filter((r) => !r.error).length === 1 && mails.filter((r) => r.error?.code === '23505').length === 2);
} finally {
  const { data: mine } = await db.from('bookings').select('id').eq('user_id', user.id);
  await db.from('payments').delete().in('booking_id', mine.map((x) => x.id));
  await db.from('bookings').delete().eq('user_id', user.id);
  await db.from('users').delete().eq('id', user.id);
  const left = await db.from('bookings').select('*', { count: 'exact', head: true });
  console.log('bookings left behind:', left.count);
}
process.exitCode = bad ? 1 : 0;

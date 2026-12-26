# Database

- `migrations/`: every change to the database, in order. Change the database only through a new file here.
- `seed.sql`: invented data and open access for an **empty test project only**.

## Set up the test project
1. Create a new, empty Supabase project.
2. In its SQL Editor, run `migrations/20261226000000_baseline.sql`, then `seed.sql`,
   then the later migrations in order. `node --env-file=.env.development.local supabase/check-lock.mjs` checks the result.
3. Create `.env.development.local` in the project root with the three `SUPABASE` values from `.env.example`.
   `npm run dev` uses this file ahead of `.env.local`.
4. Create a test admin, using a password you use nowhere else:
   `insert into admins (email, name, password_hash) values ('admin@example.test', 'Test Admin', extensions.crypt('YOUR-TEST-PASSWORD', extensions.gen_salt('bf', 10)));`

## Live project
The baseline is inferred and must not be run on the live project. Take a backup before any live change.

## Who can reach the data
Only the server, through `server/db.js` with the service role key. The public (anon) key has no access and the
site no longer uses it. A new table needs `enable row level security` in its migration.

## Order on the live project
1. `20261228…`, `20261229…`, `20261230…` (they only add things; the old site keeps working)
2. Publish the new code
3. `20261227…_lock_down.sql`, straight after

The `20261226…` baseline is never run there.

## Releasing the lock (`20261227000000_lock_down.sql`) on the live project
1. Take a fresh backup and a schema dump. The dump must include the `storage.objects` policies, because this
   migration removes them, and any other functions, because their permissions are not changed.
2. Check that `SUPABASE_SERVICE_ROLE_KEY`, and `SMTP_HOST` with `SMTP_PORT` (or `EMAIL_SERVICE`), are set in Vercel.
3. Publish the new code, check the site, then run the migration straight away. The new code works before and after
   the lock; the old code works only before it. Until it runs, attempt limits are not active.
4. Run `check-lock.mjs` with the live settings. Everyone has to log in again once.

### Going back
To return to the old code, first give the public key its access back, then publish the old code:
`grant all on all tables in schema public to anon, authenticated; grant all on all sequences in schema public to anon, authenticated;`
then `alter table public.<name> disable row level security;` for each table, and restore the storage policies from
the dump. This makes customer data public again, so use it only in an emergency.

## Releasing bookings and payments (`20261228000000_bookings_and_payments.sql`) on the live project
This one only adds things, so run it **before** publishing the new code (the new code needs the new columns).
Then publish the code, then run `20261227000000_lock_down.sql` as described above.
1. Take a fresh backup and a schema dump. Look in the dump for rules already on `bookings` (status checks, a rule
   against overlapping dates). The code uses booking_status pending, confirmed, cancelled and payment_status
   pending, success, failed, refunded.
2. Set `CRON_SECRET` in Vercel. It protects the daily check in `vercel.json`.
3. In Razorpay, point the webhook at `/api/webhooks/razorpay` and turn on: payment.captured, payment.failed,
   order.paid, refund.processed, refund.failed. Use a new webhook secret, also in `RAZORPAY_WEBHOOK_SECRET`.
4. The live site and the webhook must both use live keys, or both use test keys.

`supabase/check-bookings.mjs` checks these rules on the test project. Prices, guest limit, hold time and refund
percentages are in `app/lib/booking-rules.js`.

If the new code has to be taken back, leave this migration in place; the older code works with it.

## Releasing accounts and privacy (`20261229000000_accounts_and_privacy.sql`) on the live project
This one only adds things too, so run it **before** publishing the new code, after the bookings migration.
1. It stops, changing nothing, if two accounts have the same email address in different capitals. Merge those first.
2. Everyone is logged out once, because the login moves into a cookie.
3. `NEXT_PUBLIC_APP_URL` must be the exact address visitors use (with `https://`, and with `www.` only if the site
   uses it). Links in emails and Google login depend on it. The Google Cloud console must allow
   `<that address>/api/auth/callback/google`.
4. The old code can run on the new database. Newsletter sign-ups made by the old code count as not confirmed.
   After publishing, set `confirmed_at` for sign-ups made between this migration and the release, or let those people
   sign up again: unconfirmed addresses are deleted by the daily check after seven days.
5. Change the admin password on the admin Profile page. The old one is in the Git history.

## Releasing the About text and faster lists (`20261230000000_about_text_and_indexes.sql`)
Only adds a table and indexes. Run it before publishing the new code. The About page keeps its standard text until
something is saved in the admin panel.

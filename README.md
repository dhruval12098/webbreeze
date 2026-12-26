# Breeze & Grains

The website and booking system of a homestay in Kerala: public pages, guest accounts, bookings paid through Razorpay,
and an admin panel. Built with Next.js (App Router, JavaScript), Supabase (Postgres and images) and Vercel.

## Start on your computer
You need Node.js 20.9 or newer.

1. `npm install`
2. Copy `.env.example` to `.env.development.local` and fill it in with **test** services only: the test Supabase
   project (see [supabase/README.md](supabase/README.md)) and Razorpay keys that start with `rzp_test_`.
3. `npm run dev`, then open http://localhost:3000. If that port is taken, use `npx next dev -p 3055` and set
   `NEXT_PUBLIC_APP_URL` to the same address, or links in emails and Google login will not work.

Emails are really sent, also from your computer. Set `SMTP_HOST=127.0.0.1` to switch that off.

First admin login: `node --env-file=.env.development.local scripts/create-admin.js` (the settings are listed in the file).

## Before you publish
| Command | What it does |
|---|---|
| `npm test` | Builds a copy and runs every test against stand-ins. Contacts nothing real. About two minutes. |
| `npm run lint` | Checks the code. There must be no errors. |
| `npm run build` | The same build as on Vercel. |
| `npm audit` | Known security problems in packages. |

Vercel publishes every commit on `main`, but only if its author is the owner of the Vercel account. That person's GitHub account must also be linked in Vercel, under Account Settings, Authentication.

## Where things are
| Folder | Contents |
|---|---|
| `app/` | Pages. `app/(admin)` is the admin panel, `app/api` the server's addresses. |
| `app/components/`, `components/` | Parts of pages. |
| `app/lib/` | Code for the browser. `booking-rules.js` and `password-rules.js` are used by browser and server. |
| `server/` | Database, login, payments and email. Never import it from browser code. |
| `supabase/` | Database changes in order, checks, and how to release them. |
| `tests/offline/` | The tests. |
| `scripts/` | Small tools run by hand. |

## Rules to keep
- Only `server/` talks to the database. The public key can read nothing.
- Every admin address uses `adminRoute` and every guest address `userRoute` (`server/session.js`).
- The server works out prices, and only Razorpay's own answer makes a booking paid. Never trust the browser for either.
- GST, times, guest limits and refund rules are in `app/lib/booking-rules.js`.
- A list that can grow uses `listPage` (`server/list.js`) on the server and `loadAll` (`app/lib/apiClient.js`) in the admin panel.
- Public pages are made on the server from `server/site-content.js` and kept: they are renewed when an admin saves
  something, and otherwise every 5 minutes. A change made directly in Supabase therefore shows after a few minutes.
- `npm run build` reads the database to make those pages. If it cannot, the build stops and the site online stays as it is.
- Show pictures with `components/common/Photo.jsx` and say in `sizes` how wide they are, so phones get small files.
- Every new page needs `pageMeta` (public, and add it to `PUBLIC_PAGES`) or `privatePage` (kept out of Google), both in
  `app/lib/site.js`. Phone, email and address are there too, and must be true: Google reads them.
- The backwaters scene (`app/components/canal`) loads only near its place on the home page. Weak phones and slow connections get `public/3d/canal-1/still.webp`. Its boat and plants are made by the Blender scripts in `scripts/scene`.
- A new outside service has to be added to the security rules in `next.config.mjs`, or browsers block it. Name it in
  `app/privacy/page.js` too. If it sets cookies that are not needed for the site to work (statistics, advertising), ask visitors first.
- When a booking rule or the text of the terms or the cancellation page changes, change `TERMS_VERSION` in `booking-rules.js`.
  Every booking stores the version the guest accepted.
- A window over the page uses `components/common/Dialog.jsx`, and anything that moves by itself uses
  `components/common/slideshow.jsx` (pause button, and still for people who asked for less movement).
  `npm run lint` checks that fields have labels and that everything works with the keyboard.
- Never change the live database by hand. Add a file to `supabase/migrations` and try it on the test project first.

## When a guest asks for their data
The privacy policy promises this. Requests arrive by email. Only act if the email comes from the address used on the site.
1. In Supabase, look for the address in `users`, `bookings` (`guest_email`), `enquiries` and `newsletter_subscribers`.
   Reviews have no address: ask which one is theirs.
2. **Copy:** send the rows found, without `password_hash`.
3. **Delete:** remove the rows in `enquiries`, `newsletter_subscribers` and `guest_reviews` (and the picture of the review), and
   those in `user_sessions` and `account_tokens` of this user. Without bookings, delete the row in `users`. With bookings,
   keep them for the tax records; in `users`, empty `name`, `full_name`, `avatar_url` and `password_hash`, set `is_active` to
   false, and change `email` to `deleted-` and the user's id.
4. Tell the guest that it is done, and what you had to keep.

## Release
Follow [supabase/README.md](supabase/README.md) step by step. In short:
1. Back up the live database and set every name in `.env.example` in Vercel.
2. In Vercel, under Domains, make `www.breezeandgrains.com` the main address and let the one without www redirect to it
   permanently (308). The site tells Google that www is the right one.
3. Run the migrations that only add things: `20261228…`, `20261229…`, `20261230…`. The build in the next step reads them.
4. Publish the code (a push to `main` publishes it) and check the site.
5. Run `20261227…_lock_down.sql` straight away, then `check-lock.mjs`.

Before step 5 you can go back by promoting the previous deployment in Vercel. After it, the old code no longer works:
read "Going back" in supabase/README.md first.

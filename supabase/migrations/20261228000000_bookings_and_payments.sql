-- Phase 2: bookings and payments. Only adds things, so the older code keeps working after it has run.
-- Can run before or after 20261227000000_lock_down.sql. See "Releasing bookings and payments" in supabase/README.md.

create extension if not exists btree_gist with schema extensions;

-- 1. What the server records about a booking
alter table public.bookings
  add column if not exists guest_name text,
  add column if not exists guest_email text,
  add column if not exists nights integer,
  add column if not exists room_price numeric,
  add column if not exists gst_percent numeric,
  add column if not exists terms_version text,
  add column if not exists terms_accepted_at timestamptz,
  add column if not exists hold_expires_at timestamptz default now() + interval '15 minutes',
  add column if not exists cancel_reason text,
  add column if not exists cancelled_at timestamptz,
  add column if not exists payment_method text,
  add column if not exists payment_amount numeric,
  add column if not exists payment_date timestamptz,
  add column if not exists refund_amount numeric;

update public.bookings set hold_expires_at = created_at + interval '15 minutes';
update public.bookings set payment_amount = total_amount, payment_date = created_at
where payment_status in ('success', 'refunded') and payment_amount is null;

-- 2. The database refuses two active bookings for the same nights, however close together they arrive.
--    The check-out day itself is free for the next guest.
alter table public.bookings
  add constraint bookings_dates_in_order check (check_out_date > check_in_date),
  add constraint bookings_no_double_booking exclude using gist (
    room_id with =,
    daterange(check_in_date, check_out_date) with &&
  ) where (booking_status in ('pending', 'confirmed'));
create index if not exists bookings_user_id_idx on public.bookings (user_id);

-- 3. One row for every Razorpay order, so no payment is lost when a guest tries again
create table public.payments (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.bookings (id),
  razorpay_order_id text not null unique,
  razorpay_payment_id text unique,
  amount_paise integer not null check (amount_paise > 0),
  currency text not null default 'INR',
  status text not null default 'created' check (status in
    ('created', 'paid', 'refund_due', 'refunding', 'refund_pending', 'refunded', 'refund_failed')),
  refund_reason text,
  refund_id text unique,
  refund_amount_paise integer check (refund_amount_paise > 0 and refund_amount_paise <= amount_paise),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index payments_booking_id_idx on public.payments (booking_id);
create unique index payments_one_open_order on public.payments (booking_id) where status = 'created';

insert into public.payments (booking_id, razorpay_order_id, razorpay_payment_id, amount_paise, status)
select id, razorpay_order_id, case when payment_status = 'success' then transaction_id end,
       round(total_amount * 100), case when payment_status = 'success' then 'paid' else 'created' end
from public.bookings
where razorpay_order_id is not null and booking_status in ('pending', 'confirmed') and total_amount > 0
on conflict do nothing;

-- 4. Each email about a booking is sent once, and tried again if the mail server was down
create table public.booking_emails (
  booking_id uuid not null references public.bookings (id) on delete cascade,
  kind text not null,
  status text not null default 'sending' check (status in ('sending', 'sent', 'failed')),
  attempts integer not null default 1,
  updated_at timestamptz not null default now(),
  primary key (booking_id, kind)
);

alter table public.payments enable row level security;
alter table public.booking_emails enable row level security;
revoke all on public.payments, public.booking_emails from anon, authenticated;
grant all on public.payments, public.booking_emails to service_role;

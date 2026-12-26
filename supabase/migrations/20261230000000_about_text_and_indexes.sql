-- Phase 4: the About text can be edited in the admin panel, and long lists and login checks stay fast.
-- Only adds things. Run it before publishing the code that uses it.

create table public.about_section (
  id integer primary key default 1 check (id = 1),
  heading text,
  subheading text,
  updated_at timestamptz default now()
);
alter table public.about_section enable row level security;
revoke all on public.about_section from anon, authenticated;
grant all on public.about_section to service_role;

create index if not exists user_sessions_token_idx on public.user_sessions (token);
create index if not exists admin_sessions_token_idx on public.admin_sessions (session_token);

create index if not exists bookings_newest_idx on public.bookings (created_at desc, id desc);
create index if not exists enquiries_newest_idx on public.enquiries (created_at desc, id desc);
create index if not exists guest_reviews_newest_idx on public.guest_reviews (created_at desc, id desc);
create index if not exists newsletter_subscribers_newest_idx on public.newsletter_subscribers (created_at desc, id desc);

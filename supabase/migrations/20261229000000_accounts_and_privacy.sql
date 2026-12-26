-- Phase 3: one-time email links, one account per email address, newsletter confirmation.
-- It only adds to the database, so run it BEFORE publishing the code that uses it.

-- 1. One-time links sent by email. Only a hash is stored, so reading this table does not let anyone use a link.
create table public.account_tokens (
  token_hash text primary key,
  user_id uuid not null references public.users (id) on delete cascade,
  purpose text not null check (purpose in ('verify', 'email', 'reset')),
  email text not null,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);
create index account_tokens_user_idx on public.account_tokens (user_id, purpose);
alter table public.account_tokens enable row level security;
revoke all on public.account_tokens from anon, authenticated;
grant all on public.account_tokens to service_role;

-- 2. The same address in capitals is the same person. This stops, changing nothing, if two accounts already share one.
update public.users set email = lower(trim(email)) where email <> lower(trim(email));
create unique index if not exists users_email_lower_key on public.users (lower(email));
update public.users set is_verified = true where auth_method = 'google' and is_verified is not true;

-- 3. Newsletter: an address counts only once its owner has confirmed it. Existing subscribers stay subscribed.
alter table public.newsletter_subscribers
  add column if not exists confirmed_at timestamptz,
  add column if not exists token uuid not null default gen_random_uuid();
update public.newsletter_subscribers set confirmed_at = coalesce(created_at, now()) where confirmed_at is null;
create unique index if not exists newsletter_subscribers_token_key on public.newsletter_subscribers (token);

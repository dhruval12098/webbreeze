-- TEST PROJECT ONLY. Never run this on the live project.
-- It copies the live project's current open access, so today's code works before Phase 1 locks it down.
-- All people and content below are invented.

do $$ begin
  if exists (select 1 from public.users) or exists (select 1 from public.bookings) then
    raise exception 'Stopped: this database already has users or bookings. seed.sql is for an empty test project.';
  end if;
end $$;

grant usage on schema public to anon, authenticated, service_role;
grant all on all tables in schema public to anon, authenticated, service_role;
grant all on all sequences in schema public to anon, authenticated, service_role;

insert into storage.buckets (id, name, public)
values ('homestay-images', 'homestay-images', true)
on conflict (id) do nothing;

create policy "test only: open images" on storage.objects
  for all to anon, authenticated
  using (bucket_id = 'homestay-images') with check (bucket_id = 'homestay-images');

insert into public.rooms (title, label, price, description)
values ('Test Homestay', 'Entire Homestay', 24000, 'Invented room for local testing.');

insert into public.hero_section (title, subtitle, image_urls)
values ('Test site', 'This is the test database', '{}');
insert into public.descriptions (content) values ('Invented description for local testing.');
insert into public.our_story_section (title, description) values ('Our story', 'Invented story.');
insert into public.meet_hosts_section (title, description) values ('Your hosts', 'Invented hosts.');
insert into public.amenities (title, description) values ('Wi-Fi', 'Invented'), ('Parking', 'Invented');
insert into public.nearby_places (title, description) values ('Test Beach', 'Invented');
insert into public.guest_reviews (reviewer_name, designation, review_text, rating)
values ('Test Guest', 'Traveller', 'Invented review.', 5);

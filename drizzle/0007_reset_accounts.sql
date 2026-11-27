create or replace function reset_demo() returns void
language sql security definer set search_path = '' as $$
  truncate public.audit_log, public.listing_images, public.listings, public.category_versions,
    public.category_fields, public.fields, public.categories,
    public.sessions, public.auth_throttle, public.users
    restart identity cascade;
$$;

create function reject_version_change() returns trigger
language plpgsql as $$
begin
  raise exception 'category_versions is insert-only';
end;
$$;
--> statement-breakpoint
create trigger category_versions_insert_only
before update or delete on category_versions
for each row execute function reject_version_change();
--> statement-breakpoint
create function keep_field_identity() returns trigger
language plpgsql as $$
begin
  if new.key <> old.key
    or new.kind <> old.kind
    or new.config -> 'unit' is distinct from old.config -> 'unit'
    or coalesce(new.config -> 'integer', 'false') <> coalesce(old.config -> 'integer', 'false')
  then
    raise exception 'field % cannot change its key, kind, unit or integer flag', old.key;
  end if;
  return new;
end;
$$;
--> statement-breakpoint
create trigger fields_identity_is_fixed
before update on fields
for each row execute function keep_field_identity();
--> statement-breakpoint
-- truncate skips row triggers, so this is the one way to clear published versions
create function reset_demo() returns void
language sql security definer set search_path = '' as $$
  truncate public.category_versions, public.category_fields, public.fields, public.categories
    restart identity cascade;
$$;
--> statement-breakpoint
revoke execute on function reset_demo() from public;

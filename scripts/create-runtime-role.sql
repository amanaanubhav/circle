-- RUNTIME_DB_PASSWORD=... psql -U circle -d circle -f scripts/create-runtime-role.sql
\set ON_ERROR_STOP on
\getenv password RUNTIME_DB_PASSWORD
set app.runtime_password = :'password';

do $$
begin
  if not exists (select from pg_roles where rolname = 'app_runtime') then
    execute format('create role app_runtime login password %L', current_setting('app.runtime_password'));
  end if;
end;
$$;

reset app.runtime_password;
alter role app_runtime set statement_timeout = '5s';
alter role app_runtime set idle_in_transaction_session_timeout = '10s';

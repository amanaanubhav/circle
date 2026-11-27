grant usage on schema public to app_runtime;
--> statement-breakpoint
grant select, insert, update, delete on all tables in schema public to app_runtime;
--> statement-breakpoint
revoke update, delete on category_versions, audit_log from app_runtime;
--> statement-breakpoint
alter default privileges in schema public grant select, insert, update, delete on tables to app_runtime;
--> statement-breakpoint
grant usage on all sequences in schema public to app_runtime;
--> statement-breakpoint
grant execute on function reset_demo() to app_runtime;

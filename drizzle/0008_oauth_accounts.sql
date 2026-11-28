CREATE TABLE "oauth_accounts" (
	"provider" text NOT NULL,
	"provider_user_id" text NOT NULL,
	"user_id" bigint NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "oauth_accounts_provider_provider_user_id_pk" PRIMARY KEY("provider","provider_user_id"),
	CONSTRAINT "oauth_accounts_provider_check" CHECK ("oauth_accounts"."provider" in ('google', 'facebook')),
	CONSTRAINT "oauth_accounts_provider_user_id_check" CHECK (char_length("oauth_accounts"."provider_user_id") between 1 and 255)
);
--> statement-breakpoint
ALTER TABLE "users" ALTER COLUMN "password_hash" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "oauth_accounts" ADD CONSTRAINT "oauth_accounts_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "oauth_accounts_user_idx" ON "oauth_accounts" USING btree ("user_id");--> statement-breakpoint
create or replace function reset_demo() returns void
language sql security definer set search_path = '' as $$
  truncate public.audit_log, public.listing_images, public.listings, public.category_versions,
    public.category_fields, public.fields, public.categories,
    public.oauth_accounts, public.sessions, public.auth_throttle, public.users
    restart identity cascade;
$$;

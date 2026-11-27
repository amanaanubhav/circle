CREATE TABLE "audit_log" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "audit_log_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"action" text NOT NULL,
	"entity" text NOT NULL,
	"entity_id" bigint,
	"summary" text NOT NULL,
	"at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "audit_log_summary_check" CHECK (char_length("audit_log"."summary") <= 300)
);
--> statement-breakpoint
CREATE TABLE "listing_images" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "listing_images_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"listing_id" bigint,
	"upload_key" text NOT NULL,
	"url" text NOT NULL,
	"thumb_url" text NOT NULL,
	"width" integer NOT NULL,
	"height" integer NOT NULL,
	"position" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "listing_images_upload_key_unique" UNIQUE("upload_key"),
	CONSTRAINT "listing_images_width_check" CHECK ("listing_images"."width" between 1 and 8000),
	CONSTRAINT "listing_images_height_check" CHECK ("listing_images"."height" between 1 and 8000)
);
--> statement-breakpoint
CREATE TABLE "listings" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "listings_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"number" integer NOT NULL,
	"category_id" bigint NOT NULL,
	"version_id" bigint NOT NULL,
	"title" text NOT NULL,
	"description" text DEFAULT '' NOT NULL,
	"price_paise" bigint NOT NULL,
	"original_price_paise" bigint,
	"condition" text NOT NULL,
	"buyer_note" text DEFAULT '' NOT NULL,
	"locality" text NOT NULL,
	"city" text DEFAULT 'Bengaluru' NOT NULL,
	"pin_code" text NOT NULL,
	"attributes" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"status" text DEFAULT 'active' NOT NULL,
	"client_key_hash" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "listings_number_unique" UNIQUE("number"),
	CONSTRAINT "listings_client_key_hash_unique" UNIQUE("client_key_hash"),
	CONSTRAINT "listings_number_check" CHECK ("listings"."number" between 100000 and 999999),
	CONSTRAINT "listings_title_check" CHECK (char_length("listings"."title") between 5 and 80),
	CONSTRAINT "listings_description_check" CHECK (char_length("listings"."description") <= 2000),
	CONSTRAINT "listings_price_check" CHECK ("listings"."price_paise" between 100 and 1000000000),
	CONSTRAINT "listings_original_price_check" CHECK ("listings"."original_price_paise" > "listings"."price_paise"),
	CONSTRAINT "listings_condition_check" CHECK ("listings"."condition" in ('brand-new', 'like-new', 'lightly-used', 'regularly-used', 'needs-repair')),
	CONSTRAINT "listings_buyer_note_check" CHECK (char_length("listings"."buyer_note") <= 500),
	CONSTRAINT "listings_locality_check" CHECK (char_length("listings"."locality") between 2 and 60),
	CONSTRAINT "listings_city_check" CHECK (char_length("listings"."city") between 2 and 40),
	CONSTRAINT "listings_pin_code_check" CHECK ("listings"."pin_code" ~ '^[1-9][0-9]{5}$'),
	CONSTRAINT "listings_attributes_check" CHECK (jsonb_typeof("listings"."attributes") = 'object' and octet_length("listings"."attributes"::text) <= 16384),
	CONSTRAINT "listings_status_check" CHECK ("listings"."status" in ('active', 'sold', 'removed'))
);
--> statement-breakpoint
ALTER TABLE "listing_images" ADD CONSTRAINT "listing_images_listing_id_listings_id_fk" FOREIGN KEY ("listing_id") REFERENCES "public"."listings"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "listings" ADD CONSTRAINT "listings_category_version_fk" FOREIGN KEY ("category_id","version_id") REFERENCES "public"."category_versions"("category_id","id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "listing_images_listing_idx" ON "listing_images" USING btree ("listing_id","position");--> statement-breakpoint
CREATE INDEX "listings_feed_idx" ON "listings" USING btree ("id" DESC NULLS LAST) WHERE "listings"."status" = 'active';--> statement-breakpoint
CREATE INDEX "listings_category_feed_idx" ON "listings" USING btree ("category_id","id" DESC NULLS LAST) WHERE "listings"."status" = 'active';
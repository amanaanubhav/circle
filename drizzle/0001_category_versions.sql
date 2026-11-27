CREATE TABLE "category_versions" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "category_versions_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"category_id" bigint NOT NULL,
	"version" integer NOT NULL,
	"checksum" text NOT NULL,
	"schema" jsonb NOT NULL,
	"change_report" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"note" text,
	"published_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "category_versions_category_version_unique" UNIQUE("category_id","version"),
	CONSTRAINT "category_versions_category_id_unique" UNIQUE("category_id","id"),
	CONSTRAINT "category_versions_version_check" CHECK ("category_versions"."version" > 0),
	CONSTRAINT "category_versions_checksum_check" CHECK ("category_versions"."checksum" ~ '^[0-9a-f]{64}$'),
	CONSTRAINT "category_versions_schema_check" CHECK (jsonb_typeof("category_versions"."schema") = 'object'),
	CONSTRAINT "category_versions_note_check" CHECK (char_length("category_versions"."note") <= 200)
);
--> statement-breakpoint
ALTER TABLE "category_versions" ADD CONSTRAINT "category_versions_category_id_categories_id_fk" FOREIGN KEY ("category_id") REFERENCES "public"."categories"("id") ON DELETE restrict ON UPDATE no action;
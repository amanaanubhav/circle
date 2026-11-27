CREATE TABLE "categories" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "categories_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"slug" text NOT NULL,
	"name" text NOT NULL,
	"group_label" text,
	"position" integer DEFAULT 0 NOT NULL,
	"status" text DEFAULT 'draft' NOT NULL,
	"title_pattern" text,
	"revision" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "categories_slug_unique" UNIQUE("slug"),
	CONSTRAINT "categories_slug_check" CHECK ("categories"."slug" ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length("categories"."slug") <= 60),
	CONSTRAINT "categories_name_check" CHECK (char_length("categories"."name") between 1 and 60),
	CONSTRAINT "categories_group_label_check" CHECK (char_length("categories"."group_label") <= 40),
	CONSTRAINT "categories_status_check" CHECK ("categories"."status" in ('draft', 'active', 'archived')),
	CONSTRAINT "categories_title_pattern_check" CHECK (char_length("categories"."title_pattern") <= 120)
);
--> statement-breakpoint
CREATE TABLE "category_fields" (
	"category_id" bigint NOT NULL,
	"field_id" bigint NOT NULL,
	"position" integer NOT NULL,
	"group_name" text DEFAULT 'Details' NOT NULL,
	"requirement" text DEFAULT 'optional' NOT NULL,
	"show_when" jsonb,
	"allowed_options" text[],
	"highlight" boolean DEFAULT false NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "category_fields_category_id_field_id_pk" PRIMARY KEY("category_id","field_id"),
	CONSTRAINT "category_fields_group_name_check" CHECK (char_length("category_fields"."group_name") between 1 and 40),
	CONSTRAINT "category_fields_requirement_check" CHECK ("category_fields"."requirement" in ('required', 'recommended', 'optional')),
	CONSTRAINT "category_fields_show_when_check" CHECK ("category_fields"."show_when" is null or jsonb_typeof("category_fields"."show_when") = 'object')
);
--> statement-breakpoint
CREATE TABLE "fields" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "fields_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"key" text NOT NULL,
	"label" text NOT NULL,
	"type" text NOT NULL,
	"kind" text NOT NULL,
	"config" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"retired_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "fields_key_unique" UNIQUE("key"),
	CONSTRAINT "fields_key_check" CHECK ("fields"."key" ~ '^[a-z][a-z0-9_]{0,39}$'),
	CONSTRAINT "fields_label_check" CHECK (char_length("fields"."label") between 1 and 80),
	CONSTRAINT "fields_type_kind_check" CHECK (("fields"."type", "fields"."kind") in (('text', 'string'), ('textarea', 'string'), ('number', 'number'),
        ('select', 'choice'), ('radio', 'choice'), ('multiselect', 'choices'), ('date', 'date'),
        ('boolean', 'boolean'), ('dimensions', 'dimensions'))),
	CONSTRAINT "fields_config_check" CHECK (jsonb_typeof("fields"."config") = 'object' and octet_length("fields"."config"::text) <= 8192)
);
--> statement-breakpoint
ALTER TABLE "category_fields" ADD CONSTRAINT "category_fields_category_id_categories_id_fk" FOREIGN KEY ("category_id") REFERENCES "public"."categories"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "category_fields" ADD CONSTRAINT "category_fields_field_id_fields_id_fk" FOREIGN KEY ("field_id") REFERENCES "public"."fields"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "category_fields_field_idx" ON "category_fields" USING btree ("field_id");
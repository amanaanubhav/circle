import { sql } from "drizzle-orm";
import {
  bigint,
  boolean,
  check,
  foreignKey,
  index,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  text,
  timestamp,
  unique,
} from "drizzle-orm/pg-core";
import type {
  CompiledSchema,
  Condition,
  FieldConfig,
  FieldType,
  Requirement,
  Value,
  ValueKind,
} from "@/engine/types";
import { users } from "@/server/auth/schema";

export const categories = pgTable(
  "categories",
  {
    id: bigint("id", { mode: "number" }).primaryKey().generatedAlwaysAsIdentity(),
    slug: text("slug").notNull().unique(),
    name: text("name").notNull(),
    groupLabel: text("group_label"),
    position: integer("position").notNull().default(0),
    status: text("status", { enum: ["draft", "active", "archived"] }).notNull().default("draft"),
    titlePattern: text("title_pattern"),
    revision: integer("revision").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    check("categories_slug_check", sql`${t.slug} ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(${t.slug}) <= 60`),
    check("categories_name_check", sql`char_length(${t.name}) between 1 and 60`),
    check("categories_group_label_check", sql`char_length(${t.groupLabel}) <= 40`),
    check("categories_status_check", sql`${t.status} in ('draft', 'active', 'archived')`),
    check("categories_title_pattern_check", sql`char_length(${t.titlePattern}) <= 120`),
  ],
);

export const fields = pgTable(
  "fields",
  {
    id: bigint("id", { mode: "number" }).primaryKey().generatedAlwaysAsIdentity(),
    key: text("key").notNull().unique(),
    label: text("label").notNull(),
    type: text("type").$type<FieldType>().notNull(),
    kind: text("kind").$type<ValueKind>().notNull(),
    config: jsonb("config").$type<FieldConfig>().notNull().default({}),
    retiredAt: timestamp("retired_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    check("fields_key_check", sql`${t.key} ~ '^[a-z][a-z0-9_]{0,39}$'`),
    check("fields_label_check", sql`char_length(${t.label}) between 1 and 80`),
    check(
      "fields_type_kind_check",
      sql`(${t.type}, ${t.kind}) in (('text', 'string'), ('textarea', 'string'), ('number', 'number'),
        ('select', 'choice'), ('radio', 'choice'), ('multiselect', 'choices'), ('date', 'date'),
        ('boolean', 'boolean'), ('dimensions', 'dimensions'))`,
    ),
    check(
      "fields_config_check",
      sql`jsonb_typeof(${t.config}) = 'object' and octet_length(${t.config}::text) <= 8192`,
    ),
  ],
);

export const categoryFields = pgTable(
  "category_fields",
  {
    categoryId: bigint("category_id", { mode: "number" })
      .notNull()
      .references(() => categories.id, { onDelete: "cascade" }),
    fieldId: bigint("field_id", { mode: "number" })
      .notNull()
      .references(() => fields.id, { onDelete: "restrict" }),
    position: integer("position").notNull(),
    groupName: text("group_name").notNull().default("Details"),
    requirement: text("requirement").$type<Requirement>().notNull().default("optional"),
    showWhen: jsonb("show_when").$type<Condition>(),
    allowedOptions: text("allowed_options").array(),
    highlight: boolean("highlight").notNull().default(false),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    primaryKey({ columns: [t.categoryId, t.fieldId] }),
    index("category_fields_field_idx").on(t.fieldId),
    check("category_fields_group_name_check", sql`char_length(${t.groupName}) between 1 and 40`),
    check(
      "category_fields_requirement_check",
      sql`${t.requirement} in ('required', 'recommended', 'optional')`,
    ),
    check(
      "category_fields_show_when_check",
      sql`${t.showWhen} is null or jsonb_typeof(${t.showWhen}) = 'object'`,
    ),
  ],
);

export const categoryVersions = pgTable(
  "category_versions",
  {
    id: bigint("id", { mode: "number" }).primaryKey().generatedAlwaysAsIdentity(),
    categoryId: bigint("category_id", { mode: "number" })
      .notNull()
      .references(() => categories.id, { onDelete: "restrict" }),
    version: integer("version").notNull(),
    checksum: text("checksum").notNull(),
    schema: jsonb("schema").$type<CompiledSchema>().notNull(),
    changeReport: jsonb("change_report").notNull().default([]),
    note: text("note"),
    publishedAt: timestamp("published_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    unique("category_versions_category_version_unique").on(t.categoryId, t.version),
    unique("category_versions_category_id_unique").on(t.categoryId, t.id),
    check("category_versions_version_check", sql`${t.version} > 0`),
    check("category_versions_checksum_check", sql`${t.checksum} ~ '^[0-9a-f]{64}$'`),
    check("category_versions_schema_check", sql`jsonb_typeof(${t.schema}) = 'object'`),
    check("category_versions_note_check", sql`char_length(${t.note}) <= 200`),
  ],
);

export const listings = pgTable(
  "listings",
  {
    id: bigint("id", { mode: "number" }).primaryKey().generatedAlwaysAsIdentity(),
    number: integer("number").notNull().unique(),
    categoryId: bigint("category_id", { mode: "number" }).notNull(),
    versionId: bigint("version_id", { mode: "number" }).notNull(),
    title: text("title").notNull(),
    description: text("description").notNull().default(""),
    pricePaise: bigint("price_paise", { mode: "number" }).notNull(),
    originalPricePaise: bigint("original_price_paise", { mode: "number" }),
    condition: text("condition", {
      enum: ["brand-new", "like-new", "lightly-used", "regularly-used", "needs-repair"],
    }).notNull(),
    buyerNote: text("buyer_note").notNull().default(""),
    locality: text("locality").notNull(),
    city: text("city").notNull().default("Bengaluru"),
    pinCode: text("pin_code").notNull(),
    attributes: jsonb("attributes").$type<Record<string, Value>>().notNull().default({}),
    status: text("status", { enum: ["active", "sold", "removed"] }).notNull().default("active"),
    sellerId: bigint("seller_id", { mode: "number" })
      .notNull()
      .references(() => users.id),
    clientKeyHash: text("client_key_hash").notNull().unique(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    foreignKey({
      name: "listings_category_version_fk",
      columns: [t.categoryId, t.versionId],
      foreignColumns: [categoryVersions.categoryId, categoryVersions.id],
    }).onDelete("restrict"),
    index("listings_feed_idx").on(t.id.desc()).where(sql`${t.status} = 'active'`),
    index("listings_category_feed_idx")
      .on(t.categoryId, t.id.desc())
      .where(sql`${t.status} = 'active'`),
    index("listings_seller_idx").on(t.sellerId, t.id.desc()),
    check("listings_number_check", sql`${t.number} between 100000 and 999999`),
    check("listings_title_check", sql`char_length(${t.title}) between 5 and 80`),
    check("listings_description_check", sql`char_length(${t.description}) <= 2000`),
    check("listings_price_check", sql`${t.pricePaise} between 100 and 1000000000`),
    check("listings_original_price_check", sql`${t.originalPricePaise} > ${t.pricePaise}`),
    check(
      "listings_condition_check",
      sql`${t.condition} in ('brand-new', 'like-new', 'lightly-used', 'regularly-used', 'needs-repair')`,
    ),
    check("listings_buyer_note_check", sql`char_length(${t.buyerNote}) <= 500`),
    check("listings_locality_check", sql`char_length(${t.locality}) between 2 and 60`),
    check("listings_city_check", sql`char_length(${t.city}) between 2 and 40`),
    check("listings_pin_code_check", sql`${t.pinCode} ~ '^[1-9][0-9]{5}$'`),
    check(
      "listings_attributes_check",
      sql`jsonb_typeof(${t.attributes}) = 'object' and octet_length(${t.attributes}::text) <= 16384`,
    ),
    check("listings_status_check", sql`${t.status} in ('active', 'sold', 'removed')`),
  ],
);

export const listingImages = pgTable(
  "listing_images",
  {
    id: bigint("id", { mode: "number" }).primaryKey().generatedAlwaysAsIdentity(),
    listingId: bigint("listing_id", { mode: "number" }).references(() => listings.id, {
      onDelete: "cascade",
    }),
    uploadKey: text("upload_key").notNull().unique(),
    url: text("url").notNull(),
    thumbUrl: text("thumb_url").notNull(),
    width: integer("width").notNull(),
    height: integer("height").notNull(),
    position: integer("position").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("listing_images_listing_idx").on(t.listingId, t.position),
    check("listing_images_width_check", sql`${t.width} between 1 and 8000`),
    check("listing_images_height_check", sql`${t.height} between 1 and 8000`),
  ],
);

export const auditLog = pgTable(
  "audit_log",
  {
    id: bigint("id", { mode: "number" }).primaryKey().generatedAlwaysAsIdentity(),
    action: text("action").notNull(),
    entity: text("entity").notNull(),
    entityId: bigint("entity_id", { mode: "number" }),
    actorId: bigint("actor_id", { mode: "number" }).references(() => users.id),
    summary: text("summary").notNull(),
    at: timestamp("at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [check("audit_log_summary_check", sql`char_length(${t.summary}) <= 300`)],
);

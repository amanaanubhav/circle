import "server-only";
import { createHash } from "node:crypto";
import { eq, sql } from "drizzle-orm";
import { z } from "zod";
import { compile, validate } from "@/engine";
import { todayInIndia } from "@/lib/today";
import type { Tx } from "@/server/admin/admin-action";
import { setCategoryFields, setCategoryFieldsInput } from "@/server/admin/assignments";
import { createCategory, createCategoryInput } from "@/server/admin/categories";
import { checksum, loadDraft } from "@/server/admin/draft";
import { createField, createFieldInput, updateField, updateFieldInput } from "@/server/admin/fields";
import { liveVersion, publish, publishInput } from "@/server/admin/publish";
import { hashPassword } from "@/server/auth/password";
import { users } from "@/server/auth/schema";
import { db } from "@/server/db";
import { categories as categoryRows, listingImages, listings as listingRows } from "@/server/db/schema";
import { categories } from "./data/categories";
import { fields, type SeedField } from "./data/fields";
import { listings } from "./data/listings";
import { sellers } from "./data/sellers";
import { story } from "./data/story";

type Account = { email: string; displayName: string; passwordHash: string; role: "admin" | "seller" };

const DAY_MS = 24 * 60 * 60 * 1000;

const password = z.string().min(10).max(128);

async function accounts(): Promise<Account[]> {
  const secrets = z
    .object({ ADMIN_EMAIL: z.email().toLowerCase(), ADMIN_PASSWORD: password, SEED_SELLER_PASSWORD: password })
    .parse(process.env);
  const result: Account[] = [
    {
      email: secrets.ADMIN_EMAIL,
      displayName: "Circle admin",
      passwordHash: await hashPassword(secrets.ADMIN_PASSWORD),
      role: "admin",
    },
  ];
  for (const seller of sellers) {
    const passwordHash = await hashPassword(secrets.SEED_SELLER_PASSWORD);
    result.push({ email: seller.email, displayName: seller.name, passwordHash, role: "seller" });
  }
  return result;
}

function idOf(ids: Map<string, number>, kind: string, key: string): number {
  const id = ids.get(key);
  if (id === undefined) throw new Error(`The seed data has no ${kind} ${key}`);
  return id;
}

async function relabel(tx: Tx, id: number, field: SeedField, label: string) {
  const config = Object.fromEntries(
    Object.entries(field.config).filter(([key]) => !["options", "unit", "integer"].includes(key)),
  );
  await updateField(tx, updateFieldInput.parse({ id, label, config }));
}

async function seed(tx: Tx, people: Account[]) {
  const userIds = new Map<string, number>();
  for (const person of people) {
    const [row] = await tx.insert(users).values(person).returning({ id: users.id });
    userIds.set(person.email, row.id);
  }

  const fieldIds = new Map<string, number>();
  for (const field of fields) {
    const { options = [], ...config } = field.config;
    // createField names the key after the label, so create it under the key and then relabel.
    const created = await createField(
      tx,
      createFieldInput.parse({ label: field.key, type: field.type, config, options: options.map((o) => o.label) }),
    );
    await relabel(tx, created.id, field, field.label);
    fieldIds.set(field.key, created.id);
  }

  const categoryIds = new Map<string, number>();
  for (const category of categories) {
    const created = await createCategory(tx, createCategoryInput.parse({ name: category.name, groupLabel: category.group }));
    // The admin services have no title pattern setting.
    if (category.titlePattern) {
      await tx.update(categoryRows).set({ titlePattern: category.titlePattern }).where(eq(categoryRows.id, created.id));
    }
    categoryIds.set(category.slug, created.id);
  }
  const categoryId = (slug: string) => idOf(categoryIds, "category", slug);

  for (const step of story) {
    if (step.action === "draft") {
      const category = categories.find((c) => c.slug === step.category);
      const rows = (category?.assignments ?? [])
        .filter((a) => !step.omit?.includes(a.field))
        .map((a) => ({ ...a, ...step.change?.[a.field] }));
      const [{ revision }] = await tx
        .select({ revision: categoryRows.revision })
        .from(categoryRows)
        .where(eq(categoryRows.id, categoryId(step.category)));
      await setCategoryFields(
        tx,
        setCategoryFieldsInput.parse({
          categoryId: categoryId(step.category),
          expectedRevision: revision,
          rows: rows.map((row) => ({
            fieldId: idOf(fieldIds, "field", row.field),
            group: row.group,
            requirement: row.requirement,
            showWhen: row.showWhen ?? null,
            allowedOptions: row.allowedOptions ?? null,
            highlight: row.highlight ?? false,
          })),
        }),
      );
    } else if (step.action === "publish") {
      // reviewPublish reads outside this transaction, so compute the checksum it would give here.
      const { schema } = compile(await loadDraft(tx, categoryId(step.category)));
      await publish(
        tx,
        publishInput.parse({ categoryId: categoryId(step.category), expectedChecksum: checksum(schema), note: step.note }),
      );
    } else if (step.action === "relabel") {
      const field = fields.find((f) => f.key === step.field);
      if (!field) throw new Error(`The story relabels ${step.field}, which is not in the field data`);
      await relabel(tx, idOf(fieldIds, "field", field.key), field, step.label);
    } else {
      for (const number of step.listings) {
        const listing = listings.find((l) => l.number === number);
        if (!listing) throw new Error(`The story lists ${number}, which is not in the listing data`);
        const version = await liveVersion(tx, categoryId(listing.category));
        if (!version) throw new Error(`Listing ${number} comes before its category is published`);
        const listedAt = new Date(Date.now() - listing.listedDaysAgo * DAY_MS);
        const result = validate(version.schema, listing.attributes, todayInIndia(listedAt));
        if (!result.ok) throw new Error(`Listing ${number} is not valid: ${JSON.stringify(result.errors)}`);
        const [row] = await tx
          .insert(listingRows)
          .values({
            number,
            categoryId: version.categoryId,
            versionId: version.id,
            title: listing.title,
            description: listing.description,
            pricePaise: listing.price * 100,
            originalPricePaise: listing.originalPrice === undefined ? null : listing.originalPrice * 100,
            condition: listing.condition,
            buyerNote: listing.buyerNote,
            locality: listing.locality,
            city: listing.city,
            pinCode: listing.pinCode,
            attributes: result.values,
            sellerId: idOf(userIds, "seller", listing.sellerEmail),
            clientKeyHash: createHash("sha256").update(`seed-${number}`).digest("hex"),
            createdAt: listedAt,
            updatedAt: listedAt,
          })
          .returning({ id: listingRows.id });
        const photos = Array.from({ length: listing.photos ?? 0 }, (_, i) => ({
          listingId: row.id,
          uploadKey: `seed-${number}-${i + 1}`,
          url: `/seed/${number}-${i + 1}.webp`,
          thumbUrl: `/seed/${number}-${i + 1}-thumb.webp`,
          width: 1200,
          height: 1200,
          position: i,
        }));
        if (photos.length > 0) await tx.insert(listingImages).values(photos);
      }
    }
  }
}

export async function resetDemo() {
  // scrypt is slow on purpose, so hash before the reset takes its table locks.
  const people = await accounts();
  await db.transaction(async (tx) => {
    await tx.execute(sql`select reset_demo()`);
    await seed(tx, people);
  });
}

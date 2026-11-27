import type { Metadata } from "next";
import { CategoryEditor } from "@/features/admin/CategoryEditor";
import { findCategory } from "@/features/admin/find-category";
import { statusText } from "@/features/admin/status-text";
import { loadDraft } from "@/server/admin/draft";
import { listFields } from "@/server/admin/fields";
import { fillRate } from "@/server/admin/versions";
import { requireAdmin } from "@/server/auth/current-user";
import { db } from "@/server/db";

export const metadata: Metadata = { title: "Edit category" };

export default async function CategoryPage({ params }: PageProps<"/admin/categories/[id]">) {
  await requireAdmin();
  const category = await findCategory((await params).id);
  const [library, draft, filled] = await Promise.all([
    listFields(),
    loadDraft(db, category.id),
    fillRate(category.id),
  ]);
  const ids = new Map(library.map((field) => [field.key, field.id]));
  const rates = Object.fromEntries(
    filled.total === 0 ? [] : filled.fields.map((f) => [f.key, Math.round((f.filled / filled.total) * 100)]),
  );

  return (
    <CategoryEditor
      categoryId={category.id}
      name={category.name}
      status={statusText(category)}
      revision={category.revision}
      initialRows={draft.map((row) => ({ ...row, fieldId: ids.get(row.key)! }))}
      library={library.map((field) => ({
        id: field.id,
        key: field.key,
        label: field.label,
        type: field.type,
        config: field.config,
        retired: field.retiredAt !== null,
      }))}
      fillRates={rates}
    />
  );
}

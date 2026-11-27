import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CategoryEditor } from "@/features/admin/CategoryEditor";
import { statusText } from "@/features/admin/status-text";
import { fillRates, listCategoriesForAdmin } from "@/server/admin/categories";
import { loadDraft } from "@/server/admin/draft";
import { listFields } from "@/server/admin/fields";
import { requireAdmin } from "@/server/auth/current-user";
import { db } from "@/server/db";

export const metadata: Metadata = { title: "Edit category" };

export default async function CategoryPage({ params }: PageProps<"/admin/categories/[id]">) {
  await requireAdmin();
  const { id } = await params;
  if (!/^\d{1,9}$/.test(id)) notFound();
  const categoryId = Number(id);
  const [categories, library, draft, rates] = await Promise.all([
    listCategoriesForAdmin(),
    listFields(),
    loadDraft(db, categoryId),
    fillRates(categoryId),
  ]);
  const category = categories.find((c) => c.id === categoryId);
  if (!category) notFound();
  const ids = new Map(library.map((field) => [field.key, field.id]));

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

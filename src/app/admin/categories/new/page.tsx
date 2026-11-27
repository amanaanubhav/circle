import type { Metadata } from "next";
import { NewCategoryForm } from "@/features/admin/NewCategoryForm";
import { listCategoriesForAdmin } from "@/server/admin/categories";
import { requireAdmin } from "@/server/auth/current-user";

export const metadata: Metadata = { title: "New category" };

export default async function NewCategoryPage() {
  await requireAdmin();
  const categories = await listCategoriesForAdmin();
  return (
    <>
      <h1 className="mb-6 text-title">New category</h1>
      <NewCategoryForm
        sources={categories.filter((c) => c.fieldCount > 0).map((c) => ({ id: c.id, name: c.name }))}
      />
    </>
  );
}

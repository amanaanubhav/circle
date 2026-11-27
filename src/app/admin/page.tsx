import type { Metadata } from "next";
import Link from "next/link";
import { CategoryTable } from "@/features/admin/CategoryTable";
import { listCategoriesForAdmin } from "@/server/admin/categories";
import { requireAdmin } from "@/server/auth/current-user";

export const metadata: Metadata = { title: "Categories" };

export default async function CategoriesPage() {
  await requireAdmin();
  const categories = await listCategoriesForAdmin();
  return (
    <>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-title">Categories</h1>
        <Link
          href="/admin/categories/new"
          className="inline-flex h-12 items-center rounded bg-ruling px-5 font-medium text-paper hover:bg-ink md:h-10"
        >
          New category
        </Link>
      </div>
      <CategoryTable categories={categories} />
    </>
  );
}

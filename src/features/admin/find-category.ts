import "server-only";
import { notFound } from "next/navigation";
import { listCategoriesForAdmin } from "@/server/admin/categories";

export async function findCategory(id: string) {
  const category = /^\d{1,9}$/.test(id) ? (await listCategoriesForAdmin()).find((c) => c.id === Number(id)) : undefined;
  if (!category) notFound();
  return category;
}

import type { Metadata } from "next";
import Link from "next/link";
import { FieldTable } from "@/features/admin/FieldTable";
import { listFields } from "@/server/admin/fields";
import { requireAdmin } from "@/server/auth/current-user";

export const metadata: Metadata = { title: "Field library" };

export default async function FieldsPage() {
  await requireAdmin();
  const fields = await listFields();
  return (
    <>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-title">Field library</h1>
        <Link
          href="/admin/fields/new"
          className="inline-flex h-12 items-center rounded bg-ruling px-5 font-medium text-paper hover:bg-ink md:h-10"
        >
          New field
        </Link>
      </div>
      <FieldTable fields={fields} />
    </>
  );
}

import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { EditFieldForm } from "@/features/admin/EditFieldForm";
import { listFields } from "@/server/admin/fields";
import { requireAdmin } from "@/server/auth/current-user";

export const metadata: Metadata = { title: "Edit field" };

export default async function EditFieldPage({ params }: PageProps<"/admin/fields/[id]">) {
  await requireAdmin();
  const { id } = await params;
  const field = (await listFields()).find((row) => String(row.id) === id);
  if (!field) notFound();
  return (
    <>
      <h1 className="mb-6 text-title">
        {field.label}
        {field.retiredAt && <span className="font-normal text-muted"> (retired)</span>}
      </h1>
      <EditFieldForm field={field} />
    </>
  );
}

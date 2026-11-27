import type { Metadata } from "next";
import { CreateFieldForm } from "@/features/admin/CreateFieldForm";
import { listFields } from "@/server/admin/fields";
import { requireAdmin } from "@/server/auth/current-user";

export const metadata: Metadata = { title: "New field" };

export default async function NewFieldPage() {
  await requireAdmin();
  const fields = await listFields();
  return (
    <>
      <h1 className="mb-6 text-title">New field</h1>
      <CreateFieldForm takenKeys={fields.map((field) => field.key)} />
    </>
  );
}

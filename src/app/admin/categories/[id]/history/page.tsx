import type { Metadata } from "next";
import Link from "next/link";
import { findCategory } from "@/features/admin/find-category";
import { VersionList } from "@/features/admin/VersionList";
import { versionHistory } from "@/server/admin/versions";
import { requireAdmin } from "@/server/auth/current-user";

export const metadata: Metadata = { title: "Version history" };

export default async function HistoryPage({ params }: PageProps<"/admin/categories/[id]/history">) {
  await requireAdmin();
  const category = await findCategory((await params).id);
  const versions = await versionHistory(category.id);

  return (
    <>
      <h1 className="text-title">Version history of {category.name}</h1>
      <p className="mt-2 mb-8 max-w-form text-muted">
        Each listing stays on the version it was published with. Restoring copies an old version into a new one and
        leaves the draft as it is.
      </p>
      {versions.length === 0 ? <p>Not published yet.</p> : <VersionList versions={versions} />}
      <p className="mt-10">
        <Link href={`/admin/categories/${category.id}`} className="text-ruling underline hover:text-ink">
          Back to {category.name}
        </Link>
      </p>
    </>
  );
}

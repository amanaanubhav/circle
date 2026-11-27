import type { Metadata } from "next";
import Link from "next/link";
import { ChangeGroups } from "@/features/admin/ChangeGroups";
import { findCategory } from "@/features/admin/find-category";
import { plural } from "@/features/admin/plural";
import { PublishForm } from "@/features/admin/PublishForm";
import { reviewPublish } from "@/server/admin/publish";
import { requireAdmin } from "@/server/auth/current-user";

export const metadata: Metadata = { title: "Review changes" };

export default async function ReviewPage({ params }: PageProps<"/admin/categories/[id]/review">) {
  await requireAdmin();
  const category = await findCategory((await params).id);
  const review = await reviewPublish(category.id);
  const blocked = review.diagnostics.length > 0 || review.changes.some((change) => change.class === "blocked");

  return (
    <>
      <div className="mb-8 flex flex-wrap items-baseline justify-between gap-4">
        <h1 className="text-title">Review changes to {category.name}</h1>
        <p className="text-muted">
          {review.liveVersion === null
            ? "Not published yet"
            : `Live: version ${review.liveVersion}, ${plural(category.listingCount, "live listing", "live listings")}`}
        </p>
      </div>
      {review.unchanged ? (
        <p>Nothing has changed since version {review.liveVersion}.</p>
      ) : (
        <div className="space-y-10">
          <ChangeGroups changes={review.changes} diagnostics={review.diagnostics} />
          <PublishForm
            categoryId={category.id}
            checksum={review.checksum}
            nextVersion={(review.liveVersion ?? 0) + 1}
            blocked={blocked}
          />
        </div>
      )}
      <p className="mt-10">
        <Link href={`/admin/categories/${category.id}`} className="text-ruling underline hover:text-ink">
          Back to {category.name}
        </Link>
      </p>
    </>
  );
}

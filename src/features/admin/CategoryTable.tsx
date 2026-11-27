import Link from "next/link";
import type { listCategoriesForAdmin } from "@/server/admin/categories";
import { statusText } from "./status-text";

type Props = { categories: Awaited<ReturnType<typeof listCategoriesForAdmin>> };

export function CategoryTable({ categories }: Props) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-small">
        <thead className="bg-ledger">
          <tr>
            <th scope="col" className="px-3 py-2 font-medium">Name</th>
            <th scope="col" className="px-3 py-2 text-right font-medium">Fields</th>
            <th scope="col" className="px-3 py-2 text-right font-medium">Listings</th>
            <th scope="col" className="px-3 py-2 font-medium">Status</th>
          </tr>
        </thead>
        <tbody>
          {categories.map((category) => {
            const status = statusText(category);
            const settled = status.startsWith("Live") && !category.hasUnpublishedChanges;
            return (
              <tr key={category.id} className="border-b border-rule">
                <td className="px-3 py-3">
                  <Link href={`/admin/categories/${category.id}`} className="text-ruling underline hover:text-ink">
                    {category.name}
                  </Link>
                  {category.groupLabel && <span className="block text-meta text-muted">{category.groupLabel}</span>}
                </td>
                <td className="px-3 py-3 text-right">{category.fieldCount}</td>
                <td className="px-3 py-3 text-right">{category.listingCount}</td>
                <td className={`px-3 py-3 ${settled ? "text-passed" : ""}`}>{status}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

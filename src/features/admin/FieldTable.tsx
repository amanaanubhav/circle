import Link from "next/link";
import type { listFields } from "@/server/admin/fields";
import { typeLabels } from "./type-labels";

type Props = { fields: Awaited<ReturnType<typeof listFields>> };

export function FieldTable({ fields }: Props) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-small">
        <thead className="bg-ledger">
          <tr>
            <th scope="col" className="px-3 py-2 font-medium">Label</th>
            <th scope="col" className="px-3 py-2 font-medium">Key</th>
            <th scope="col" className="px-3 py-2 font-medium">Type</th>
            <th scope="col" className="px-3 py-2 font-medium">Where used</th>
          </tr>
        </thead>
        <tbody>
          {fields.map((field) => (
            <tr key={field.id} className="border-b border-rule">
              <td className="px-3 py-3">
                <Link href={`/admin/fields/${field.id}`} className="text-ruling underline hover:text-ink">
                  {field.label}
                </Link>
                {field.retiredAt && <span className="text-muted"> (retired)</span>}
              </td>
              <td className="px-3 py-3 font-mono">{field.key}</td>
              <td className="px-3 py-3">{typeLabels[field.type]}</td>
              <td className="px-3 py-3">
                {field.usedIn.length === 0 ? (
                  <span className="text-muted">Not used</span>
                ) : (
                  field.usedIn.map((use) => use.name).join(", ")
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

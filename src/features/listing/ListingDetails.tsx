import { formatValue } from "@/engine";
import type { CompiledField, Value } from "@/engine";

type Props = { fields: CompiledField[]; values: Record<string, Value> };

export function ListingDetails({ fields, values }: Props) {
  const groups = Map.groupBy(fields, (field) => field.group);

  return (
    <section aria-labelledby="all-details">
      <h2 id="all-details" className="text-title">
        All details
      </h2>
      {[...groups].map(([group, rows]) => (
        <div key={group} className="mt-6">
          <h3 className="text-lead">{group}</h3>
          <dl className="mt-2 border-t border-rule">
            {rows.map((field) => (
              <div key={field.key} className="grid grid-cols-2 gap-4 border-b border-rule py-3">
                <dt className="text-muted">{field.label}</dt>
                <dd className="tabular-nums">{formatValue(field, values[field.key])}</dd>
              </div>
            ))}
          </dl>
        </div>
      ))}
    </section>
  );
}

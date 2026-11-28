import type { ComponentProps } from "react";
import { formatInr, formatValue } from "@/engine";
import type { CompiledField, Value } from "@/engine";
import { conditions } from "@/features/listing/conditions";
import { ListingCard } from "@/features/listing/ListingCard";
import { rupees } from "@/lib/check-common";
import { Button } from "@/ui/Button";
import { CITY, type Common, type CommonErrors } from "./common";

type Row = { id: string; label: string; answer: string; error?: string };

type Props = {
  fields: CompiledField[];
  visible: Set<string>;
  values: Record<string, Value>;
  common: Common;
  errors: { attributes: Record<string, string>; common: CommonErrors };
  card: ComponentProps<typeof ListingCard> | null;
  publishing: boolean;
  onChange: (step: 1 | 2) => void;
};

const NOT_ADDED = "Not added";

function money(text: string): string {
  const value = rupees(text);
  return value === undefined ? text.trim() || NOT_ADDED : formatInr(value * 100);
}

function Group({ title, rows, onChange }: { title: string; rows: Row[]; onChange: () => void }) {
  return (
    <section className="border-t border-rule pt-4">
      <div className="flex items-baseline justify-between gap-4">
        <h2 className="text-lead">{title}</h2>
        <Button type="button" variant="quiet" onClick={onChange}>
          Change<span className="sr-only"> {title}</span>
        </Button>
      </div>
      <dl className="mt-2">
        {rows.map((row) => (
          <div
            key={row.id}
            // A row has the id of its control on the earlier steps, so the error summary's links land here too.
            id={row.id}
            className={`grid gap-1 py-2 md:grid-cols-[14rem_minmax(0,1fr)] md:gap-4 ${row.error ? "border-l-2 border-serial pl-3" : ""}`}
          >
            <dt className="text-muted">{row.label}</dt>
            <dd className="break-words whitespace-pre-line">
              {row.answer}
              {row.error && <span className="block font-medium text-serial">{row.error}</span>}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

export function CheckStep({ fields, visible, values, common, errors, card, publishing, onChange }: Props) {
  const shown = fields.filter((field) => visible.has(field.key));
  const groups = Map.groupBy(shown, (field) => field.group);
  const commonRow = (id: keyof Common, label: string, answer: string): Row => ({
    id: `common-${id}`,
    label,
    answer: answer || NOT_ADDED,
    error: errors.common[id],
  });

  return (
    <div className="space-y-8">
      {[...groups].map(([group, items]) => (
        <Group
          key={group}
          title={group}
          onChange={() => onChange(1)}
          rows={items.map((field) => ({
            id: `f-${field.key}`,
            label: field.label,
            answer: values[field.key] === undefined ? NOT_ADDED : formatValue(field, values[field.key]),
            error: errors.attributes[field.key],
          }))}
        />
      ))}
      <Group
        title="Condition and notes"
        onChange={() => onChange(1)}
        rows={[
          commonRow("condition", "Overall condition", conditions.find((grade) => grade.value === common.condition)?.label ?? ""),
          commonRow("buyerNote", "Anything a buyer should know?", common.buyerNote.trim()),
        ]}
      />
      <Group
        title="Price and pickup"
        onChange={() => onChange(2)}
        rows={[
          commonRow("title", "Title", common.title.trim()),
          commonRow("description", "Description", common.description.trim()),
          commonRow("priceRupees", "Price", money(common.priceRupees)),
          commonRow("originalPriceRupees", "Original price", money(common.originalPriceRupees)),
          commonRow("locality", "Locality", common.locality.trim()),
          { id: "common-city", label: "City", answer: CITY },
          commonRow("pinCode", "PIN code", common.pinCode.trim()),
        ]}
      />
      {card && (
        <section className="border-t border-rule pt-4">
          <h2 className="text-lead">How buyers will see it</h2>
          <div className="mt-4 max-w-72">
            <ListingCard {...card} />
          </div>
        </section>
      )}
      <Button type="submit" disabled={publishing}>
        Publish listing
      </Button>
    </div>
  );
}

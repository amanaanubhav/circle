import type { CompiledSchema } from "@/engine";
import { SchemaForm } from "@/features/schema-form/SchemaForm";
import { useSchemaForm } from "@/features/schema-form/use-schema-form";

export function SellerPreview({ schema }: { schema: CompiledSchema }) {
  const form = useSchemaForm(schema);
  if (schema.fields.length === 0) return <p className="text-muted">Add a field to see the seller form.</p>;
  return <SchemaForm schema={schema} raw={form.raw} errors={form.errors} onChange={form.onChange} onBlur={form.onBlur} />;
}

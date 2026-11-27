import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/ui/Button";
import { Field } from "@/ui/Field";
import { Select } from "@/ui/Select";
import { CreateFieldForm } from "./CreateFieldForm";

type Props = {
  available: { id: number; label: string }[];
  takenKeys: string[];
  onAdd: (fieldId: number) => void;
};

export function AddField({ available, takenKeys, onAdd }: Props) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [picked, setPicked] = useState("");

  if (!open) {
    return (
      <Button type="button" variant="secondary" onClick={() => setOpen(true)}>
        Add field
      </Button>
    );
  }

  return (
    <section aria-labelledby="add-field-title" className="space-y-4 border-t border-rule pt-6">
      <h2 id="add-field-title" className="text-lead">
        Add field
      </h2>
      <Field id="add-field-existing" label="Choose an existing field" requirement="required">
        {(control) => (
          <Select
            {...control}
            value={picked}
            onChange={setPicked}
            options={available.map((field) => ({ value: String(field.id), label: field.label }))}
          />
        )}
      </Field>
      <div className="flex gap-4">
        <Button
          type="button"
          disabled={!picked}
          onClick={() => {
            onAdd(Number(picked));
            setPicked("");
            setOpen(false);
          }}
        >
          Add
        </Button>
        <Button type="button" variant="quiet" onClick={() => setOpen(false)}>
          Cancel
        </Button>
      </div>
      {creating ? (
        <div className="space-y-4 pt-4">
          <h3 className="text-label">Create new</h3>
          <CreateFieldForm
            takenKeys={takenKeys}
            onCreated={(id) => {
              setPicked(String(id));
              setCreating(false);
              router.refresh();
            }}
          />
        </div>
      ) : (
        <Button type="button" variant="quiet" onClick={() => setCreating(true)}>
          Create new
        </Button>
      )}
    </section>
  );
}

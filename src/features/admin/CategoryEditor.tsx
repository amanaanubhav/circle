"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";
import { flushSync } from "react-dom";
import { compile, type DraftField } from "@/engine";
import { setCategoryFields } from "@/server/admin/actions";
import { Button } from "@/ui/Button";
import { AddField } from "./AddField";
import { AssignmentPanel } from "./AssignmentPanel";
import { AssignmentTable } from "./AssignmentTable";
import { groupRows, moveRow, removeRow, rowErrors, toSaveRows, type EditorRow } from "./draft-rows";
import { SellerPreview } from "./SellerPreview";

type LibraryField = Omit<DraftField, "group" | "requirement" | "showWhen" | "allowedOptions" | "highlight"> & {
  id: number;
};

type Props = {
  categoryId: number;
  name: string;
  status: string;
  revision: number;
  initialRows: EditorRow[];
  library: LibraryField[];
  fillRates: Record<string, number>;
};

export function CategoryEditor({ categoryId, name, status, revision: initialRevision, initialRows, library, fillRates }: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [rows, setRows] = useState(() => groupRows(initialRows));
  const [saved, setSaved] = useState(() => JSON.stringify(toSaveRows(groupRows(initialRows))));
  const [revision, setRevision] = useState(initialRevision);
  const [selected, setSelected] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
  const [failure, setFailure] = useState("");
  const [tab, setTab] = useState<"fields" | "preview">("fields");

  const { schema, diagnostics } = useMemo(() => compile(rows), [rows]);
  const dirty = JSON.stringify(toSaveRows(rows)) !== saved;
  const index = rows.findIndex((row) => row.key === selected);
  const groups = [...new Set(rows.map((row) => row.group))];
  const available = library.filter((field) => !field.retired && !rows.some((row) => row.fieldId === field.id));

  function move(at: number, step: -1 | 1) {
    const result = moveRow(rows, at, step);
    if ("error" in result) {
      setNotice(result.error);
    } else {
      setNotice("");
      setRows(result.rows);
    }
  }

  function change(patch: Partial<EditorRow>) {
    const next = rows.map((row, i) => (i === index ? { ...row, ...patch } : row));
    setRows(patch.group === undefined ? next : groupRows(next));
  }

  function add(fieldId: number) {
    const field = library.find((f) => f.id === fieldId);
    if (!field) return;
    const { id, ...rest } = field;
    const group = rows.at(-1)?.group ?? "Details";
    setRows([...rows, { ...rest, fieldId: id, group, requirement: "optional", showWhen: null, allowedOptions: null, highlight: false }]);
    setSelected(field.key);
  }

  function save() {
    setFailure("");
    const invalid = rows.find((row) => Object.keys(rowErrors(row)).length > 0);
    if (invalid) {
      // The panel holds the message, so it has to be on screen before focus can move to the field.
      flushSync(() => {
        setTab("fields");
        setSelected(invalid.key);
      });
      document.getElementById(rowErrors(invalid).group ? "panel-group" : "panel-options")?.focus();
      return;
    }
    const body = toSaveRows(rows);
    startTransition(async () => {
      const result = await setCategoryFields({ categoryId, expectedRevision: revision, rows: body });
      if (!result.ok) {
        setFailure(result.message);
        return;
      }
      setRevision(result.data.revision);
      setSaved(JSON.stringify(body));
      router.refresh();
    });
  }

  return (
    <>
      <div className="mb-8 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-title">{name}</h1>
          <p className="text-muted">{dirty ? `${status}. Changes not saved yet` : status}</p>
        </div>
        <div className="flex flex-wrap items-center gap-4">
          <Button type="button" variant={dirty ? "primary" : "secondary"} disabled={!dirty || pending} onClick={save}>
            Save draft
          </Button>
          {!dirty && (
            <Link
              href={`/admin/categories/${categoryId}/review`}
              className="inline-flex h-12 items-center rounded border border-control px-5 font-medium text-ruling hover:bg-ledger md:h-10"
            >
              Review and publish
            </Link>
          )}
          <Link href={`/admin/categories/${categoryId}/history`} className="py-3 text-ruling underline hover:text-ink">
            Version history
          </Link>
        </div>
      </div>
      {failure && (
        <p role="alert" className="mb-6 font-medium text-serial">
          {failure}
        </p>
      )}
      {diagnostics.length > 0 && (
        <section aria-labelledby="diagnostics-title" className="mb-6 border-l-2 border-serial pl-4">
          <h2 id="diagnostics-title" className="text-label">
            Fix these before you publish
          </h2>
          <ul className="mt-2 space-y-1 text-small">
            {diagnostics.map((d, i) => (
              <li key={i}>{d.message}</li>
            ))}
          </ul>
        </section>
      )}
      <div className="mb-6 flex gap-2 lg:hidden">
        {(["fields", "preview"] as const).map((name) => (
          <Button
            key={name}
            type="button"
            variant={tab === name ? "primary" : "secondary"}
            aria-pressed={tab === name}
            onClick={() => setTab(name)}
          >
            {name === "fields" ? "Fields" : "Seller preview"}
          </Button>
        ))}
      </div>
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_18rem_22rem]">
        <div className={`space-y-6 lg:block ${tab === "fields" ? "" : "hidden"}`}>
          <p aria-live="polite" className="font-medium text-serial">
            {notice}
          </p>
          <AssignmentTable rows={rows} selected={selected} fillRates={fillRates} onSelect={setSelected} onMove={move} />
          <AddField available={available} takenKeys={library.map((f) => f.key)} onAdd={add} />
        </div>
        <div className={`lg:block ${tab === "fields" ? "" : "hidden"}`}>
          {index === -1 ? (
            <p className="text-small text-muted">Select a field to edit how it appears in this category.</p>
          ) : (
            <AssignmentPanel
              key={rows[index].key}
              row={rows[index]}
              earlier={rows.slice(0, index).filter((row) => !row.retired)}
              groups={groups}
              onChange={change}
              onRemove={() => {
                const result = removeRow(rows, index);
                if ("error" in result) return result.error;
                setRows(result.rows);
                setSelected(null);
              }}
            />
          )}
        </div>
        <section
          aria-labelledby="preview-title"
          className={`lg:block lg:border-l lg:border-rule lg:pl-8 ${tab === "preview" ? "" : "hidden"}`}
        >
          <h2 id="preview-title" className="mb-4 text-small text-muted">
            Seller preview
          </h2>
          <SellerPreview schema={schema} />
        </section>
      </div>
    </>
  );
}

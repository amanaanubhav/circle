import { Button } from "@/ui/Button";
import { canMove, ruleText, type EditorRow } from "./draft-rows";
import { typeLabels } from "./type-labels";

type Props = {
  rows: EditorRow[];
  selected: string | null;
  fillRates: Record<string, number>;
  onSelect: (key: string) => void;
  onMove: (index: number, step: -1 | 1) => void;
};

const requirementWords = { required: "Required", recommended: "Recommended", optional: "Optional" };

export function AssignmentTable({ rows, selected, fillRates, onSelect, onMove }: Props) {
  const groups = [...new Set(rows.map((row) => row.group))];
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-small">
        <thead className="bg-ledger">
          <tr>
            <th scope="col" className="px-3 py-2 font-medium">Field</th>
            <th scope="col" className="px-3 py-2 font-medium">Type</th>
            <th scope="col" className="px-3 py-2 font-medium">Requirement</th>
            <th scope="col" className="px-3 py-2 font-medium">
              <span className="sr-only">Order</span>
            </th>
          </tr>
        </thead>
        {groups.map((group) => (
          <tbody key={group}>
            <tr>
              <th scope="colgroup" colSpan={4} className="px-3 pt-5 pb-1 text-label">
                {group}
              </th>
            </tr>
            {rows.map((row, index) =>
              row.group !== group ? null : (
                <tr key={row.key} className={`border-b border-rule align-top ${row.key === selected ? "bg-ledger" : ""}`}>
                  <td className="px-3 py-2">
                    <button
                      type="button"
                      aria-pressed={row.key === selected}
                      onClick={() => onSelect(row.key)}
                      className="min-h-11 text-left font-medium text-ruling underline hover:text-ink"
                    >
                      {row.label}
                    </button>
                    {row.retired && <span className="block text-meta text-muted">Retired from the library</span>}
                    {row.showWhen && row.showWhen.rules.length > 0 && (
                      <span className="block text-meta text-muted">{ruleText(row.showWhen, rows)}</span>
                    )}
                    {row.highlight && <span className="block text-meta text-muted">Highlight</span>}
                    {fillRates[row.key] !== undefined && (
                      <span className="block text-meta text-muted">{fillRates[row.key]}% of live listings have it</span>
                    )}
                  </td>
                  <td className="px-3 py-2 leading-11">{typeLabels[row.type]}</td>
                  <td className="px-3 py-2 leading-11">{requirementWords[row.requirement]}</td>
                  <td className="px-3 py-2 whitespace-nowrap">
                    <div className="flex flex-col items-start">
                      <Button
                        type="button"
                        variant="quiet"
                        disabled={!canMove(rows, index, -1)}
                        onClick={() => onMove(index, -1)}
                      >
                        Move up<span className="sr-only"> {row.label}</span>
                      </Button>
                      <Button
                        type="button"
                        variant="quiet"
                        disabled={!canMove(rows, index, 1)}
                        onClick={() => onMove(index, 1)}
                      >
                        Move down<span className="sr-only"> {row.label}</span>
                      </Button>
                    </div>
                  </td>
                </tr>
              ),
            )}
          </tbody>
        ))}
      </table>
    </div>
  );
}

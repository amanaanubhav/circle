import { controlClass } from "./control";

export type DimensionsText = { l: string; w: string; h: string };

type Props = {
  id: string;
  value: DimensionsText;
  onChange: (value: DimensionsText) => void;
  unit: string;
  disabled?: boolean;
  "aria-invalid"?: boolean;
};

const parts = [
  ["l", "Length"],
  ["w", "Width"],
  ["h", "Height"],
] as const;

export function DimensionsInput({ id, value, onChange, unit, disabled, "aria-invalid": invalid }: Props) {
  return (
    <div className="flex items-end gap-2">
      {parts.map(([key, label], index) => {
        const partId = index === 0 ? id : `${id}-${key}`;
        return (
          <div key={key}>
            <label htmlFor={partId} className="mb-1.5 block text-small text-muted">
              {label}
            </label>
            <input
              id={partId}
              inputMode="decimal"
              value={value[key]}
              onChange={(event) => onChange({ ...value, [key]: event.target.value })}
              disabled={disabled}
              aria-invalid={invalid}
              className={`${controlClass} w-20`}
            />
          </div>
        );
      })}
      <span aria-hidden="true" className="flex h-12 items-center md:h-10">
        {unit}
      </span>
    </div>
  );
}

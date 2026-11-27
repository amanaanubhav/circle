import type { Option } from "@/engine/types";

type Props = {
  id: string;
  options: Option[];
  value: string[];
  onChange: (value: string[]) => void;
  disabled?: boolean;
};

export function CheckboxGroup({ id, options, value, onChange, disabled }: Props) {
  return (
    <div>
      {options.map((option, index) => (
        <label key={option.value} className="flex min-h-11 items-center gap-3 has-disabled:text-muted">
          <input
            type="checkbox"
            id={index === 0 ? id : undefined}
            name={id}
            value={option.value}
            checked={value.includes(option.value)}
            onChange={(event) =>
              onChange(event.target.checked ? [...value, option.value] : value.filter((item) => item !== option.value))
            }
            disabled={disabled}
            className="size-5 shrink-0"
          />
          {option.label}
        </label>
      ))}
    </div>
  );
}

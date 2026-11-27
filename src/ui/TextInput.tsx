import type { ComponentProps } from "react";
import { controlClass } from "./control";

type Props = Omit<ComponentProps<"input">, "className" | "value" | "onChange" | "prefix"> & {
  value: string;
  onChange: (value: string) => void;
  prefix?: string;
  suffix?: string;
};

export function TextInput({ value, onChange, prefix, suffix, ...props }: Props) {
  const numeric = props.inputMode === "numeric" || props.inputMode === "decimal";
  return (
    <div className="flex items-center gap-2">
      {prefix && <span aria-hidden="true">{prefix}</span>}
      <input
        {...props}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className={`${controlClass} ${numeric ? "w-40" : "w-full min-w-0"}`}
      />
      {suffix && <span aria-hidden="true">{suffix}</span>}
    </div>
  );
}

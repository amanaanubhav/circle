import type { ComponentProps } from "react";
import type { Option } from "@/engine/types";
import { controlClass } from "./control";

type Props = Omit<ComponentProps<"select">, "className" | "value" | "onChange"> & {
  value: string;
  onChange: (value: string) => void;
  options: Option[];
};

export function Select({ value, onChange, options, ...props }: Props) {
  return (
    <select {...props} value={value} onChange={(event) => onChange(event.target.value)} className={`${controlClass} w-full`}>
      <option value="">Select one</option>
      {options.map((option) => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </select>
  );
}

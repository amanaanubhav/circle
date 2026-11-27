import type { ComponentProps } from "react";
import { controlClass } from "./control";

type Props = Omit<ComponentProps<"input">, "className" | "value" | "onChange" | "type"> & {
  value: string;
  onChange: (value: string) => void;
};

export function DateInput({ value, onChange, ...props }: Props) {
  return (
    <input
      {...props}
      type="date"
      value={value}
      onChange={(event) => onChange(event.target.value)}
      className={`${controlClass} w-48`}
    />
  );
}

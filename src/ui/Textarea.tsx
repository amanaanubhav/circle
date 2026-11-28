import type { ComponentProps } from "react";

type Props = Omit<ComponentProps<"textarea">, "className" | "value" | "onChange" | "maxLength"> & {
  value: string;
  onChange: (value: string) => void;
  limit?: number;
};

function countText(left: number) {
  const n = Math.abs(left);
  return `${n} ${n === 1 ? "character" : "characters"} ${left < 0 ? "too many" : "left"}`;
}

export function Textarea({ value, onChange, limit, rows = 5, ...props }: Props) {
  const nearLimit = limit !== undefined && value.length >= limit * 0.8;
  const left = nearLimit ? limit - value.length : 0;
  return (
    <div>
      <textarea
        {...props}
        rows={rows}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="block w-full rounded border border-control bg-paper px-3 py-2.5 text-body text-ink transition-colors duration-150 disabled:cursor-not-allowed disabled:border-rule disabled:bg-ledger disabled:text-muted aria-[invalid=true]:border-serial"
      />
      {/* Stays mounted so screen readers announce the count when it appears. */}
      <p aria-live="polite" className={`mt-1.5 text-small empty:mt-0 ${left < 0 ? "text-serial" : "text-muted"}`}>
        {nearLimit && countText(left)}
      </p>
    </div>
  );
}

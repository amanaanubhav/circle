import type { ComponentProps } from "react";

const variants = {
  primary: "bg-ruling px-5 text-paper enabled:hover:bg-ink",
  secondary: "border border-control bg-paper px-5 text-ruling enabled:hover:bg-ledger",
  quiet: "px-1 text-ruling underline enabled:hover:text-ink",
};

type Props = Omit<ComponentProps<"button">, "className"> & { variant?: keyof typeof variants };

export function Button({ variant = "primary", ...props }: Props) {
  return (
    <button
      {...props}
      className={`inline-flex h-12 items-center justify-center rounded text-body font-medium transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-50 md:h-10 ${variants[variant]}`}
    />
  );
}

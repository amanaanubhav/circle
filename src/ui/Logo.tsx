type MarkProps = { className?: string; quiet?: boolean };

// The receipt-book page from app/icon.svg. Quiet draws it in rule blue, as a stand-in where a photo is missing.
export function LogoMark({ className = "size-7", quiet = false }: MarkProps) {
  const line = quiet ? "fill-rule" : "fill-ruling";
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true" focusable="false" className={`shrink-0 ${className}`}>
      <rect x="3" y="3" width="26" height="26" rx="2" className="fill-paper" />
      <path d="M4 5C4 4.45 4.45 4 5 4H27C27.55 4 28 4.45 28 5V10H4V5Z" className="fill-ledger" />
      <rect x="4" y="10" width="24" height="2" className="fill-rule" />
      <rect x="18" y="6" width="8" height="2" className={quiet ? "fill-rule" : "fill-serial"} />
      <rect x="8" y="14" width="16" height="2" className={line} />
      <rect x="8" y="18" width="16" height="2" className={line} />
      <rect x="8" y="22" width="16" height="2" className={line} />
      <rect
        x="3"
        y="3"
        width="26"
        height="26"
        rx="2"
        fill="none"
        strokeWidth="2"
        className={quiet ? "stroke-rule" : "stroke-ruling"}
      />
    </svg>
  );
}

export function Logo() {
  return (
    <span className="flex items-center gap-2">
      <LogoMark />
      <span className="text-title leading-none">Circle</span>
    </span>
  );
}

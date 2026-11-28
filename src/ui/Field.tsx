import type { ReactNode } from "react";
import type { Requirement } from "@/engine/types";

export type ControlProps = { id: string; "aria-describedby"?: string; "aria-invalid"?: boolean };

type Props = {
  id: string;
  label: string;
  requirement: Requirement;
  help?: string;
  error?: string;
  group?: boolean;
  children: (control: ControlProps) => ReactNode;
};

export function Field({ id, label, requirement, help, error, group = false, children }: Props) {
  const helpId = `${id}-help`;
  const errorId = `${id}-error`;
  const describedBy = [help && helpId, error && errorId].filter(Boolean).join(" ") || undefined;
  const title = (
    <>
      {label} <span className="font-normal text-muted">({requirement})</span>
    </>
  );
  const body = (
    <>
      {help && (
        <p id={helpId} className="text-small text-muted">
          {help}
        </p>
      )}
      {error && (
        <p id={errorId} className="mt-1 font-medium text-serial">
          <span className="sr-only">Error: </span>
          {error}
        </p>
      )}
      <div className="mt-1.5">
        {children({ id, "aria-describedby": group ? undefined : describedBy, "aria-invalid": error ? true : undefined })}
      </div>
    </>
  );

  return (
    <div className={error ? "border-l-2 border-serial pl-4" : undefined}>
      {group ? (
        <fieldset aria-describedby={describedBy}>
          <legend className="text-label">{title}</legend>
          {body}
        </fieldset>
      ) : (
        <>
          <label htmlFor={id} className="block text-label">
            {title}
          </label>
          {body}
        </>
      )}
    </div>
  );
}

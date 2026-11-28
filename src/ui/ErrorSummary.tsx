"use client";

import { useEffect, useRef } from "react";

type Props = { errors: { id: string; message: string }[] };

export function ErrorSummary({ errors }: Props) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    ref.current?.focus();
    document.title = `Error: ${document.title}`;
    return () => {
      document.title = document.title.replace(/^Error: /, "");
    };
  }, []);

  return (
    <div ref={ref} tabIndex={-1} role="alert" aria-labelledby="error-summary-title" className="border-2 border-serial p-4 outline-none md:p-6">
      <h2 id="error-summary-title" className="text-lead">
        There is a problem
      </h2>
      <ul className="mt-3 space-y-2">
        {errors.map((error) => (
          <li key={error.id}>
            <a href={`#${error.id}`} className="font-medium text-serial underline">
              {error.message}
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}

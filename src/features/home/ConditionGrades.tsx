import { conditions } from "@/features/listing/conditions";

export function ConditionGrades() {
  return (
    <section id="condition-grades" aria-labelledby="grades-title" className="mt-16">
      <h2 id="grades-title" className="text-title">
        Condition grades
      </h2>
      <p className="mt-2 max-w-form text-muted">
        Every listing carries one of these five. This is what each one promises.
      </p>
      <dl className="mt-6 rounded-tile border border-rule lg:grid lg:grid-cols-5">
        {conditions.map((grade) => (
          <div
            key={grade.value}
            className="border-b border-rule p-4 last:border-0 sm:grid sm:grid-cols-[9rem_1fr] sm:gap-4 lg:block lg:border-r lg:border-b-0 lg:p-5"
          >
            <dt>
              <span className="inline-block rounded border border-rule px-1.5 py-0.5 text-meta font-medium">
                {grade.label}
              </span>
            </dt>
            <dd className="mt-2 text-small text-muted sm:mt-0 lg:mt-3">{grade.meaning}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

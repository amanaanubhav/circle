const steps = [
  {
    title: "Choose a category",
    text: "Pick the one your item belongs to. Each category has its own short form.",
  },
  {
    title: "Answer the questions for it",
    text: "A phone asks for storage and battery health, a sofa for seats and fabric. Then add a title, price and locality.",
  },
  {
    title: "Publish and get your listing number",
    text: "Your listing goes live straight away with its own six-digit number, like the one above.",
  },
];

export function HowSelling() {
  return (
    <section id="how-selling-works" aria-labelledby="how-title" className="mt-16">
      <div className="overflow-hidden rounded-tile border-2 border-ruling">
        <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 border-b-2 border-rule bg-ledger px-5 py-4 md:px-8">
          <h2 id="how-title" className="text-title">
            How selling works
          </h2>
          <p className="text-lead text-serial tabular-nums">
            <span className="sr-only">Sample listing number: </span>No. 418203
          </p>
        </div>
        <ol className="grid md:grid-cols-3">
          {steps.map((step, index) => (
            <li
              key={step.title}
              className="border-b border-rule p-5 last:border-0 md:border-r md:border-b-0 md:p-8"
            >
              <span
                aria-hidden="true"
                className="flex size-8 items-center justify-center rounded border border-ruling font-semibold text-ruling tabular-nums"
              >
                {index + 1}
              </span>
              <h3 className="mt-4 text-lead">{step.title}</h3>
              <p className="mt-1 text-muted">{step.text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

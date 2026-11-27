import type { ChangeClass, Diagnostic } from "@/engine";
import type { CountedChange } from "@/server/admin/publish";
import { plural } from "./plural";

type Props = { changes: CountedChange[]; diagnostics: Diagnostic[] };

const sections: { cls: ChangeClass; title: string; consequence: string }[] = [
  { cls: "safe", title: "Safe", consequence: "Live listings are not affected." },
  {
    cls: "new_only",
    title: "Applies to new listings only",
    consequence: "New listings must follow them. Live listings stay as they are.",
  },
  { cls: "blocked", title: "Blocked", consequence: "Nothing can be published until these are fixed." },
];

function affectedText({ affected: n, affects, after }: CountedChange): string {
  if (n === 0) return "No live listings are affected.";
  const one = n === 1;
  if (affects === "option") return `${plural(n, "live listing uses", "live listings use")} it. ${one ? "It keeps" : "They keep"} showing it.`;
  if (!after) return `${plural(n, "live listing has", "live listings have")} a value. ${one ? "It keeps" : "They keep"} showing it.`;
  const what = affects === "unanswered" ? (one ? "has no value" : "have no value") : "would no longer pass";
  return `${plural(n, "live listing", "live listings")} ${what}. ${one ? "It stays" : "They stay"} live.`;
}

export function ChangeGroups({ changes, diagnostics }: Props) {
  return (
    <div className="space-y-10">
      {sections.map(({ cls, title, consequence }) => {
        const items = changes.filter((change) => change.class === cls);
        const total = items.length + (cls === "blocked" ? diagnostics.length : 0);
        return (
          <section key={cls} aria-labelledby={`changes-${cls}`}>
            <h2 id={`changes-${cls}`} className="text-lead">
              {title}
            </h2>
            <p className="text-small text-muted">
              {total === 0 ? "No changes." : `${plural(total, "change", "changes")}. ${consequence}`}
            </p>
            {total > 0 && (
              <ul className="mt-3 border-t border-rule">
                {items.map((change, i) => (
                  <li key={i} className="grid gap-1 border-b border-rule py-3 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] md:gap-6">
                    <span>{change.summary}</span>
                    {cls === "new_only" && <span className="text-small text-muted">{affectedText(change)}</span>}
                  </li>
                ))}
                {cls === "blocked" &&
                  diagnostics.map((d, i) => (
                    <li key={`d${i}`} className="border-b border-rule py-3">
                      {d.message}
                    </li>
                  ))}
              </ul>
            )}
          </section>
        );
      })}
    </div>
  );
}

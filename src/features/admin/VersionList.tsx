import type { CountedChange } from "@/server/admin/publish";
import type { versionHistory } from "@/server/admin/versions";
import { plural } from "./plural";
import { RestoreButton } from "./RestoreButton";

type Props = { versions: Awaited<ReturnType<typeof versionHistory>> };

const dates = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" });

function changeCounts(report: unknown): string {
  // The column holds the CountedChange list written at publish time.
  const changes = Array.isArray(report) ? (report as CountedChange[]) : [];
  const safe = changes.filter((change) => change.class === "safe").length;
  const newOnly = changes.length - safe;
  return `${plural(safe, "safe change", "safe changes")}, ${plural(newOnly, "change", "changes")} for new listings only`;
}

export function VersionList({ versions }: Props) {
  return (
    <ol className="border-t border-rule">
      {versions.map((version, index) => (
        <li key={version.id} className="grid gap-3 border-b border-rule py-5 md:grid-cols-[minmax(0,1fr)_auto] md:gap-8">
          <div className="space-y-1">
            <h2 className="text-lead">
              Version {version.version}
              {index === 0 && <span className="font-normal text-passed"> (live)</span>}
            </h2>
            <p className="text-small text-muted">
              Published {dates.format(version.publishedAt)}. {changeCounts(version.changeReport)}.
            </p>
            {version.note && <p>{version.note}</p>}
            <p className="text-small">
              {plural(version.listingCount, "live listing uses", "live listings use")} this version.
            </p>
          </div>
          {index > 0 && <RestoreButton versionId={version.id} />}
        </li>
      ))}
    </ol>
  );
}

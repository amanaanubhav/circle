type Status = { status: "draft" | "active" | "archived"; liveVersion: number | null; hasUnpublishedChanges: boolean };

export function statusText({ status, liveVersion, hasUnpublishedChanges }: Status): string {
  if (status === "archived") return "Archived";
  if (liveVersion === null) return "Draft";
  return `Live, version ${liveVersion}${hasUnpublishedChanges ? ". Unpublished changes" : ""}`;
}

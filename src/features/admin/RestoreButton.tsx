"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { restoreVersion } from "@/server/admin/actions";
import { Button } from "@/ui/Button";

export function RestoreButton({ versionId }: { versionId: number }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [failure, setFailure] = useState("");

  return (
    <div className="space-y-2">
      <Button
        type="button"
        variant="secondary"
        disabled={pending}
        onClick={() =>
          startTransition(async () => {
            const result = await restoreVersion({ id: versionId });
            if (result.ok) router.refresh();
            else setFailure(result.message);
          })
        }
      >
        Restore this version
      </Button>
      {failure && (
        <p role="alert" className="font-medium text-serial">
          {failure}
        </p>
      )}
    </div>
  );
}

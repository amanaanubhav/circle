import "server-only";
import type { z } from "zod";
import { requireAdmin } from "@/server/auth/current-user";
import { db } from "@/server/db";
import { auditLog } from "@/server/db/schema";

export type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

export type Audit = { action: string; entity: string; entityId: number | null; summary: string };

export type ActionResult<R> = { ok: true; data: R } | { ok: false; message: string };

export class AdminError extends Error {}

export function adminAction<S extends z.ZodObject, R>(
  schema: S,
  fn: (tx: Tx, input: z.output<S>) => Promise<{ data: R; audit: Audit }>,
): (input: z.input<S>) => Promise<ActionResult<R>> {
  return async (input) => {
    const admin = await requireAdmin();
    const parsed = schema.safeParse(input);
    if (!parsed.success) return { ok: false, message: "Some details are missing or not valid. Check them and try again." };
    try {
      const data = await db.transaction(async (tx) => {
        const { data, audit } = await fn(tx, parsed.data);
        await tx.insert(auditLog).values({
          actorId: admin.id,
          action: audit.action,
          entity: audit.entity,
          entityId: audit.entityId,
          summary: audit.summary.slice(0, 300),
        });
        return data;
      });
      return { ok: true, data };
    } catch (error) {
      if (error instanceof AdminError) return { ok: false, message: error.message };
      console.error(error);
      return { ok: false, message: "That did not save. Try again." };
    }
  };
}

import type { Value } from "@/engine";
import type { commonPayload } from "./common";
import type { SellSchema } from "./Flow";

type Body = {
  categoryId: number;
  versionId: number;
  clientKey: string;
  common: ReturnType<typeof commonPayload>;
  attributes: Record<string, Value>;
};

export type PublishResult =
  | { kind: "published"; number: number }
  | { kind: "sign-in" }
  | { kind: "changed"; schema: SellSchema }
  | { kind: "invalid"; fields: Record<string, string> }
  | { kind: "failed"; message: string };

export async function publishListing(body: Body, slug: string): Promise<PublishResult> {
  try {
    const response = await fetch("/api/v1/listings", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = await response.json().catch(() => ({}));
    if (response.status === 201) return { kind: "published", number: data.number };
    if (response.status === 401) return { kind: "sign-in" };
    if (response.status === 422 && Object.keys(data.fields ?? {}).length > 0) return { kind: "invalid", fields: data.fields };
    if (response.status === 409 && data.code === "schema_changed") {
      const current = await fetch(`/api/v1/categories/${slug}/schema`);
      if (current.ok) return { kind: "changed", schema: await current.json() };
    }
    return { kind: "failed", message: typeof data.message === "string" ? data.message : "The listing was not published. Try again." };
  } catch {
    return { kind: "failed", message: "Circle could not be reached. Check your connection and try again." };
  }
}

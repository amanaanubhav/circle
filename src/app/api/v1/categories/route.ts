import { activeCategories } from "@/server/catalog";

export async function GET() {
  return Response.json({ categories: await activeCategories() });
}

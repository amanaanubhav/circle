import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SellFlow } from "@/features/sell/SellFlow";
import { publishedSchema } from "@/server/catalog";

export const metadata: Metadata = { title: "Sell an item" };

export default async function SellCategoryPage({ params, searchParams }: PageProps<"/sell/[slug]">) {
  const schema = await publishedSchema((await params).slug);
  if (!schema) notFound();

  return (
    <main className="mx-auto w-full max-w-content px-4 py-8 md:px-8">
      <SellFlow schema={schema} resume={(await searchParams).resume === "1"} />
    </main>
  );
}

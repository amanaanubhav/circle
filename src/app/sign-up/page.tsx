import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AccountForm } from "@/features/account/AccountForm";
import { AuthLayout } from "@/features/auth/AuthLayout";
import { OAuthButtons } from "@/features/auth/OAuthButtons";
import { getCurrentUser, safeNextPath } from "@/server/auth/current-user";
import { enabledProviders } from "@/server/auth/oauth";
import { categoryTiles } from "@/server/catalog";

export const metadata: Metadata = { title: "Create an account" };

export default async function SignUpPage({ searchParams }: PageProps<"/sign-up">) {
  const next = safeNextPath((await searchParams).next);
  if (await getCurrentUser()) redirect(next);
  const tiles = await categoryTiles();

  return (
    <AuthLayout covers={tiles.map((tile) => tile.coverUrl)}>
      <h1 className="text-title md:text-display">Create an account</h1>
      <p className="mt-2 text-muted">You need an account to publish a listing. Browsing needs none.</p>
      <OAuthButtons providers={enabledProviders()} next={next} />
      <div className="mt-8">
        <AccountForm mode="sign-up" next={next} />
      </div>
      <p className="mt-8 border-t border-rule pt-6">
        Already have an account? <Link href={`/sign-in?next=${encodeURIComponent(next)}`} className="text-ruling underline">Sign in</Link>
      </p>
    </AuthLayout>
  );
}

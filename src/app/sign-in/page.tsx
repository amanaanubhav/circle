import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AccountForm } from "@/features/account/AccountForm";
import { AuthLayout } from "@/features/auth/AuthLayout";
import { OAuthButtons } from "@/features/auth/OAuthButtons";
import { getCurrentUser, safeNextPath } from "@/server/auth/current-user";
import { enabledProviders } from "@/server/auth/oauth";
import { categoryTiles } from "@/server/catalog";

export const metadata: Metadata = { title: "Sign in" };

export default async function SignInPage({ searchParams }: PageProps<"/sign-in">) {
  const params = await searchParams;
  const next = safeNextPath(params.next);
  const error = typeof params.error === "string" ? params.error : undefined;
  if (await getCurrentUser()) redirect(next);
  const tiles = await categoryTiles();

  return (
    <AuthLayout covers={tiles.map((tile) => tile.coverUrl)}>
      <h1 className="text-title md:text-display">Sign in</h1>
      <p className="mt-2 text-muted">Sign in to publish a listing and manage the ones you have.</p>
      <OAuthButtons providers={enabledProviders()} next={next} error={error} />
      <div className="mt-8">
        <AccountForm mode="sign-in" next={next} />
      </div>
      <p className="mt-8 border-t border-rule pt-6">
        New to Circle? <Link href={`/sign-up?next=${encodeURIComponent(next)}`} className="text-ruling underline">Create an account</Link>
      </p>
    </AuthLayout>
  );
}

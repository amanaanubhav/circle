import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AccountForm } from "@/features/account/AccountForm";
import { getCurrentUser, safeNextPath } from "@/server/auth/current-user";

export const metadata: Metadata = { title: "Sign in" };

export default async function SignInPage({ searchParams }: PageProps<"/sign-in">) {
  const next = safeNextPath((await searchParams).next);
  if (await getCurrentUser()) redirect(next);

  return (
    <main className="mx-auto w-full max-w-content px-4 py-8 md:px-8">
      <div className="max-w-form">
        <h1 className="text-title">Sign in</h1>
        <p className="mt-2 text-muted">Sign in to publish a listing and manage the ones you have.</p>
        <div className="mt-8">
          <AccountForm mode="sign-in" next={next} />
        </div>
        <p className="mt-8">
          New to Circle? <Link href={`/sign-up?next=${encodeURIComponent(next)}`} className="text-ruling underline">Create an account</Link>
        </p>
      </div>
    </main>
  );
}

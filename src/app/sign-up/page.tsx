import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AccountForm } from "@/features/account/AccountForm";
import { getCurrentUser, safeNextPath } from "@/server/auth/current-user";

export const metadata: Metadata = { title: "Create an account" };

export default async function SignUpPage({ searchParams }: PageProps<"/sign-up">) {
  const next = safeNextPath((await searchParams).next);
  if (await getCurrentUser()) redirect(next);

  return (
    <main className="mx-auto w-full max-w-content px-4 py-8 md:px-8">
      <div className="max-w-form">
        <h1 className="text-title">Create an account</h1>
        <p className="mt-2 text-muted">You need an account to publish a listing. Browsing needs none.</p>
        <div className="mt-8">
          <AccountForm mode="sign-up" next={next} />
        </div>
        <p className="mt-8">
          Already have an account? <Link href={`/sign-in?next=${encodeURIComponent(next)}`} className="text-ruling underline">Sign in</Link>
        </p>
      </div>
    </main>
  );
}

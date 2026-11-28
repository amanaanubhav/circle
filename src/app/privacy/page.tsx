import type { Metadata } from "next";

export const metadata: Metadata = { title: "Privacy" };

const link = "text-ruling underline hover:text-ink";

export default function PrivacyPage() {
  return (
    <main className="mx-auto w-full max-w-content px-4 pt-8 pb-16 md:px-8">
      <div className="max-w-form space-y-6">
        <h1 className="text-title md:text-display">Privacy</h1>
        <p className="text-muted">Circle is a demo marketplace. This page says what it keeps about you and for how long.</p>

        <section className="space-y-3">
          <h2 className="text-lead">What Circle keeps</h2>
          <ul className="list-disc space-y-2 pl-5">
            <li>Your email address and the name you give, or the ones Google or Facebook share when you sign in with them.</li>
            <li>A scrambled form of your password if you set one. Circle never stores the password itself.</li>
            <li>If you sign in with Google or Facebook, the account number that service gives Circle for you. Circle gets no password, contacts or posts from them.</li>
            <li>The listings you publish, which anyone can read.</li>
            <li>The address your requests come from, counted for a short time to slow down repeated sign-in attempts.</li>
          </ul>
        </section>

        <section className="space-y-3">
          <h2 className="text-lead">Cookies</h2>
          <p>
            One cookie keeps you signed in. Signing in with Google or Facebook sets two or three more for up to ten minutes
            so the sign-in cannot be forged. Circle uses no analytics, advertising or tracking cookies.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-lead">Who sees it</h2>
          <p>Nobody else. Circle does not sell or share your details, and sellers&apos; names are not shown on listings.</p>
        </section>

        <section id="deleting-your-data" className="space-y-3">
          <h2 className="text-lead">Deleting your data</h2>
          <p>
            Every night at 02:30 IST Circle deletes every account, listing, session and sign-in record and puts back its
            sample data. Anything you add is gone within a day without you asking. To remove a listing sooner, use Remove
            listing on <a href="/account/listings" className={link}>Your listings</a>.
          </p>
          <p>
            You can also remove Circle from the apps connected to your Google or Facebook account at any time in that
            account&apos;s settings.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-lead">Questions</h2>
          <p>
            Open an issue on{" "}
            <a href="https://github.com/amanaanubhav/circle/issues" className={link} rel="noreferrer">
              Circle&apos;s GitHub page
            </a>
            .
          </p>
        </section>
      </div>
    </main>
  );
}

import type { Metadata } from "next";
import { credits } from "./credits";

export const metadata: Metadata = { title: "Photo credits" };

const link = "text-ruling underline hover:text-ink";

export default function CreditsPage() {
  return (
    <main className="mx-auto w-full max-w-content px-4 pt-8 pb-16 md:px-8">
      <h1 className="text-title md:text-display">Photo credits</h1>
      <p className="mt-3 max-w-form text-muted">
        Photos used on Circle that come from other people, with who made each one and the licence it is shared under.
      </p>
      {credits.length === 0 ? (
        <p className="mt-8">No outside photos are in use yet.</p>
      ) : (
        <ul className="mt-8 max-w-3xl border-t border-rule">
          {credits.map((credit) => (
            <li key={credit.file} className="border-b border-rule py-4">
              <p className="font-medium">{credit.title}</p>
              <p className="mt-1 text-small text-muted">
                {credit.author},{" "}
                <a href={credit.licenseUrl} className={link} rel="license noreferrer">
                  {credit.license}
                </a>
                .{" "}
                <a href={credit.source} className={link} rel="noreferrer">
                  Source page
                  <span className="sr-only"> for {credit.title}</span>
                </a>
              </p>
              <p className="mt-1 text-meta text-muted">{credit.file}</p>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}

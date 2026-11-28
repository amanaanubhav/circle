import type { ReactNode } from "react";
import type { Provider } from "@/server/auth/oauth";

const errors: Record<string, string> = {
  oauth: "Signing in with Google or Facebook did not finish. Try again, or use your email below.",
  "no-email": "Circle needs your email address. Allow it when you are asked, or use your email below.",
  "use-password": "An account with this email already exists. Sign in with your password below.",
  "too-many": "Too many attempts. Try again later.",
};

const logos: Record<Provider, ReactNode> = {
  google: (
    <svg viewBox="0 0 48 48" aria-hidden="true" focusable="false" className="size-5">
      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
      <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
      <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
    </svg>
  ),
  facebook: (
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" className="size-5">
      <path fill="#0866FF" d="M24 12.07C24 5.4 18.63 0 12 0S0 5.4 0 12.07C0 18.1 4.39 23.09 10.13 24v-8.44H7.08v-3.49h3.05V9.41c0-3.02 1.79-4.69 4.53-4.69 1.31 0 2.69.23 2.69.23v2.97h-1.52c-1.49 0-1.96.93-1.96 1.89v2.26h3.33l-.53 3.49h-2.8V24C19.61 23.09 24 18.1 24 12.07z" />
    </svg>
  ),
};

const names: Record<Provider, string> = { google: "Google", facebook: "Facebook" };

type Props = { providers: Provider[]; next: string; error?: string };

export function OAuthButtons({ providers, next, error }: Props) {
  const message = error ? errors[error] : undefined;
  if (providers.length === 0 && !message) return null;

  return (
    <div className="mt-8">
      {message && (
        <p role="alert" className="mb-6 border-l-4 border-serial bg-copy px-4 py-3">
          {message}
        </p>
      )}
      {providers.length > 0 && (
        <>
          <ul className="space-y-3">
            {providers.map((provider) => (
              <li key={provider}>
                <a
                  href={`/auth/${provider}?next=${encodeURIComponent(next)}`}
                  className="flex h-12 w-full items-center justify-center gap-3 rounded border border-control bg-paper px-5 font-medium transition-colors duration-150 hover:bg-ledger"
                >
                  {logos[provider]}
                  Continue with {names[provider]}
                </a>
              </li>
            ))}
          </ul>
          <p className="mt-6 flex items-center gap-4 text-small text-muted before:h-px before:flex-1 before:bg-rule after:h-px after:flex-1 after:bg-rule">
            or use your email
          </p>
        </>
      )}
    </div>
  );
}

export type AccountErrors = Partial<Record<"email" | "displayName" | "password", string>>;

const emailShape = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function checkEmail(email: string): string | undefined {
  if (!email.trim()) return "Enter your email address";
  if (!emailShape.test(email.trim())) return "Enter a valid email address";
}

export function checkSignIn(form: { email: string; password: string }): AccountErrors {
  const errors: AccountErrors = {};
  const email = checkEmail(form.email);
  if (email) errors.email = email;
  if (!form.password) errors.password = "Enter your password";
  return errors;
}

// Mirrors the server's sign-up rules so each message lands on its own field; the server still decides.
export function checkSignUp(form: { email: string; displayName: string; password: string }): AccountErrors {
  const errors: AccountErrors = {};
  const email = checkEmail(form.email);
  if (email) errors.email = email;
  const nameLength = [...form.displayName.trim()].length;
  if (nameLength === 0) errors.displayName = "Enter your name";
  else if (nameLength < 2 || nameLength > 40) errors.displayName = "Use 2 to 40 characters for your name";
  if (!form.password) errors.password = "Enter a password";
  else if (form.password.length < 10) errors.password = "Use at least 10 characters";
  else if (form.password.length > 128) errors.password = "Use at most 128 characters";
  else if (form.password.trim().toLowerCase() === form.email.trim().toLowerCase()) {
    errors.password = "Your password cannot be your email address";
  }
  return errors;
}

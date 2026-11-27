import { describe, expect, it } from "vitest";
import { checkSignIn, checkSignUp } from "./check-account";

describe("checkSignIn", () => {
  it("asks for both fields", () => {
    expect(checkSignIn({ email: " ", password: "" })).toEqual({
      email: "Enter your email address",
      password: "Enter your password",
    });
  });
});

describe("checkSignUp", () => {
  const good = { email: "asha@example.com", displayName: "Asha", password: "long enough pass" };

  it("accepts a complete form", () => {
    expect(checkSignUp(good)).toEqual({});
  });

  it("puts each rule on its own field", () => {
    expect(checkSignUp({ email: "asha@", displayName: "A", password: "short" })).toEqual({
      email: "Enter a valid email address",
      displayName: "Use 2 to 40 characters for your name",
      password: "Use at least 10 characters",
    });
  });

  it("checks the password limits at the edges", () => {
    expect(checkSignUp({ ...good, password: "a".repeat(10) })).toEqual({});
    expect(checkSignUp({ ...good, password: "a".repeat(128) })).toEqual({});
    expect(checkSignUp({ ...good, password: "a".repeat(129) }).password).toBe("Use at most 128 characters");
  });

  it("refuses the email address as the password", () => {
    expect(checkSignUp({ ...good, email: "longname@example.com", password: "LongName@Example.com" }).password).toBe(
      "Your password cannot be your email address",
    );
  });
});

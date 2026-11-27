import { describe, expect, it, vi } from "vitest";
import { chargeAttempt, EMAIL_RULE, IP_RULE } from "./throttle";

vi.mock("@/server/db", () => ({ db: {} }));

const now = new Date("2026-11-27T10:00:00Z");
const minutes = (n: number) => new Date(now.getTime() + n * 60_000);

describe("chargeAttempt", () => {
  it("counts the first attempt on a fresh key", () => {
    expect(chargeAttempt({ failures: 0, lockedUntil: null }, EMAIL_RULE, now)).toEqual({ failures: 1, lockedUntil: null });
  });

  it("locks an email for 15 minutes on the fifth failure", () => {
    expect(chargeAttempt({ failures: 4, lockedUntil: null }, EMAIL_RULE, now)).toEqual({
      failures: 5,
      lockedUntil: minutes(15),
    });
  });

  it("locks an IP for an hour on the thirtieth failure", () => {
    expect(chargeAttempt({ failures: 28, lockedUntil: null }, IP_RULE, now)?.lockedUntil).toBeNull();
    expect(chargeAttempt({ failures: 29, lockedUntil: null }, IP_RULE, now)?.lockedUntil).toEqual(minutes(60));
  });

  it("refuses every attempt while the lock holds", () => {
    expect(chargeAttempt({ failures: 5, lockedUntil: minutes(1) }, EMAIL_RULE, now)).toBeNull();
  });

  it("starts counting again once the lock has passed", () => {
    expect(chargeAttempt({ failures: 5, lockedUntil: minutes(-1) }, EMAIL_RULE, now)).toEqual({
      failures: 1,
      lockedUntil: null,
    });
  });
});

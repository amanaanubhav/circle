import { describe, expect, it } from "vitest";
import { statusText } from "./status-text";

describe("statusText", () => {
  it("says what the seller sees and whether the draft differs", () => {
    expect(statusText({ status: "draft", liveVersion: null, hasUnpublishedChanges: true })).toBe("Draft");
    expect(statusText({ status: "active", liveVersion: 1, hasUnpublishedChanges: false })).toBe("Live, version 1");
    expect(statusText({ status: "active", liveVersion: 3, hasUnpublishedChanges: true })).toBe(
      "Live, version 3. Unpublished changes",
    );
    expect(statusText({ status: "archived", liveVersion: 2, hasUnpublishedChanges: false })).toBe("Archived");
  });
});

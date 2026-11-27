import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Field } from "./Field";
import { Textarea } from "./Textarea";
import { TextInput } from "./TextInput";

const noop = () => {};

describe("Field", () => {
  it("links help and error text to the input and marks it invalid", () => {
    const html = renderToStaticMarkup(
      Field({
        id: "battery",
        label: "Battery health",
        requirement: "recommended",
        help: "Shown in Settings",
        error: "Enter the battery health",
        children: (control) => createElement(TextInput, { ...control, value: "", onChange: noop }),
      }),
    );
    expect(html).toContain('for="battery"');
    expect(html).toContain("(recommended)");
    expect(html).toContain('aria-describedby="battery-help battery-error"');
    expect(html).toContain('aria-invalid="true"');
  });

  it("puts the description on the fieldset for a group", () => {
    const html = renderToStaticMarkup(
      Field({
        id: "storage",
        label: "Storage",
        requirement: "required",
        help: "Check the box",
        group: true,
        children: ({ id }) => createElement("span", { id }),
      }),
    );
    expect(html).toContain('<fieldset aria-describedby="storage-help">');
    expect(html).toContain("<legend");
  });
});

describe("Textarea", () => {
  it("shows the count only near the limit", () => {
    const render = (value: string) =>
      renderToStaticMarkup(createElement(Textarea, { value, onChange: noop, limit: 10 }));
    expect(render("1234567")).not.toContain("left");
    expect(render("12345678")).toContain("2 characters left");
    expect(render("12345678901")).toContain("1 character too many");
  });
});

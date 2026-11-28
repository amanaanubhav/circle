"use server";

import { adminAction } from "./admin-action";
import * as assignments from "./assignments";
import * as categories from "./categories";
import * as fields from "./fields";
import * as publishing from "./publish";
import * as versions from "./versions";

export const createField = adminAction(fields.createFieldInput, async (tx, input) => {
  const field = await fields.createField(tx, input);
  return {
    data: field,
    audit: { action: "create", entity: "field", entityId: field.id, summary: `Created field ${field.key}` },
  };
});

export const updateField = adminAction(fields.updateFieldInput, async (tx, input) => {
  const field = await fields.updateField(tx, input);
  return {
    data: null,
    audit: { action: "update", entity: "field", entityId: field.id, summary: `Updated field ${field.key}` },
  };
});

export const retireField = adminAction(fields.retireFieldInput, async (tx, input) => {
  const field = await fields.retireField(tx, input);
  return {
    data: null,
    audit: { action: "retire", entity: "field", entityId: field.id, summary: `Retired field ${field.key}` },
  };
});

export const retireOption = adminAction(fields.retireOptionInput, async (tx, input) => {
  const { field, option } = await fields.retireOption(tx, input);
  return {
    data: null,
    audit: {
      action: "retire",
      entity: "field",
      entityId: field.id,
      summary: `Retired option ${option.value} of field ${field.key}`,
    },
  };
});

export const createCategory = adminAction(categories.createCategoryInput, async (tx, input) => {
  const category = await categories.createCategory(tx, input);
  const copied = input.copyFrom === null ? "" : ` from category ${input.copyFrom}`;
  return {
    data: category,
    audit: { action: "create", entity: "category", entityId: category.id, summary: `Created ${category.slug}${copied}` },
  };
});

export const setCategoryFields = adminAction(assignments.setCategoryFieldsInput, async (tx, input) => {
  const { category, revision } = await assignments.setCategoryFields(tx, input);
  return {
    data: { revision },
    audit: {
      action: "update",
      entity: "category",
      entityId: category.id,
      summary: `Saved ${input.rows.length} fields of ${category.name} as revision ${revision}`,
    },
  };
});

export const publish = adminAction(publishing.publishInput, async (tx, input) => {
  const { category, version } = await publishing.publish(tx, input);
  return {
    data: version,
    audit: { action: "publish", entity: "category", entityId: category.id, summary: `Published ${category.name} v${version.version}` },
  };
});

export const restoreVersion = adminAction(versions.restoreVersionInput, async (tx, input) => {
  const { category, restored, version } = await versions.restoreVersion(tx, input);
  return {
    data: version,
    audit: {
      action: "restore",
      entity: "category",
      entityId: category.id,
      summary: `Restored ${category.name} v${restored} as v${version.version}`,
    },
  };
});

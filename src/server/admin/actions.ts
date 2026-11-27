"use server";

import { adminAction } from "./action";
import { setCategoryFields as setCategoryFieldsService, setCategoryFieldsInput } from "./assignments";
import {
  archiveCategory as archiveCategoryService,
  archiveCategoryInput,
  createCategory as createCategoryService,
  createCategoryInput,
  moveCategory as moveCategoryService,
  moveCategoryInput,
  renameCategory as renameCategoryService,
  renameCategoryInput,
  setGroupLabel as setGroupLabelService,
  setGroupLabelInput,
} from "./categories";
import {
  createField as createFieldService,
  createFieldInput,
  retireField as retireFieldService,
  retireFieldInput,
  retireOption as retireOptionService,
  retireOptionInput,
  updateField as updateFieldService,
  updateFieldInput,
} from "./fields";
import { publish as publishService, publishInput } from "./publish";
import { restoreVersion as restoreVersionService, restoreVersionInput } from "./versions";

export const createField = adminAction(createFieldInput, async (tx, input) => {
  const field = await createFieldService(tx, input);
  return {
    data: field,
    audit: { action: "create", entity: "field", entityId: field.id, summary: `Created field ${field.key}` },
  };
});

export const updateField = adminAction(updateFieldInput, async (tx, input) => {
  const field = await updateFieldService(tx, input);
  return {
    data: null,
    audit: { action: "update", entity: "field", entityId: field.id, summary: `Updated field ${field.key}` },
  };
});

export const retireField = adminAction(retireFieldInput, async (tx, input) => {
  const field = await retireFieldService(tx, input);
  return {
    data: null,
    audit: { action: "retire", entity: "field", entityId: field.id, summary: `Retired field ${field.key}` },
  };
});

export const retireOption = adminAction(retireOptionInput, async (tx, input) => {
  const { field, option } = await retireOptionService(tx, input);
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

export const createCategory = adminAction(createCategoryInput, async (tx, input) => {
  const category = await createCategoryService(tx, input);
  const copied = input.copyFrom === null ? "" : ` from category ${input.copyFrom}`;
  return {
    data: category,
    audit: { action: "create", entity: "category", entityId: category.id, summary: `Created ${category.slug}${copied}` },
  };
});

export const renameCategory = adminAction(renameCategoryInput, async (tx, input) => {
  const category = await renameCategoryService(tx, input);
  return {
    data: null,
    audit: { action: "rename", entity: "category", entityId: category.id, summary: `Renamed ${category.name} to ${input.name}` },
  };
});

export const setGroupLabel = adminAction(setGroupLabelInput, async (tx, input) => {
  const category = await setGroupLabelService(tx, input);
  return {
    data: null,
    audit: {
      action: "update",
      entity: "category",
      entityId: category.id,
      summary: `Set the group of ${category.name} to ${input.groupLabel ?? "none"}`,
    },
  };
});

export const moveCategory = adminAction(moveCategoryInput, async (tx, input) => {
  const category = await moveCategoryService(tx, input);
  return {
    data: null,
    audit: { action: "move", entity: "category", entityId: category.id, summary: `Moved ${category.name} ${input.direction}` },
  };
});

export const archiveCategory = adminAction(archiveCategoryInput, async (tx, input) => {
  const category = await archiveCategoryService(tx, input);
  return {
    data: null,
    audit: { action: "archive", entity: "category", entityId: category.id, summary: `Archived ${category.name}` },
  };
});

export const setCategoryFields = adminAction(setCategoryFieldsInput, async (tx, input) => {
  const { category, revision } = await setCategoryFieldsService(tx, input);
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

export const publish = adminAction(publishInput, async (tx, input) => {
  const { category, version } = await publishService(tx, input);
  return {
    data: version,
    audit: { action: "publish", entity: "category", entityId: category.id, summary: `Published ${category.name} v${version.version}` },
  };
});

export const restoreVersion = adminAction(restoreVersionInput, async (tx, input) => {
  const { category, restored, version } = await restoreVersionService(tx, input);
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

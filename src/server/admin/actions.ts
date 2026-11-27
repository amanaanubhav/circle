"use server";

import { adminAction } from "./action";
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

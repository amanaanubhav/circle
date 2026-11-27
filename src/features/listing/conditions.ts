export const conditions = [
  { value: "brand-new", label: "Brand New", meaning: "Never used and still in new condition." },
  { value: "like-new", label: "Like New", meaning: "Used a few times, with little or no visible wear." },
  { value: "lightly-used", label: "Lightly Used", meaning: "Used with care and showing only minor wear." },
  { value: "regularly-used", label: "Regularly Used", meaning: "Works fully, with clear signs of everyday use." },
  { value: "needs-repair", label: "Needs Repair", meaning: "Has a known fault or damage and may need fixing." },
] as const;

export type ConditionGrade = (typeof conditions)[number]["value"];

export function conditionOf(value: ConditionGrade) {
  return conditions.find((c) => c.value === value)!;
}

export function conditionLabel(value: ConditionGrade): string {
  return conditionOf(value).label;
}

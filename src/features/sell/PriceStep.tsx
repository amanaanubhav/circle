import { MAX_DESCRIPTION } from "@/lib/limits";
import { Field } from "@/ui/Field";
import { Textarea } from "@/ui/Textarea";
import { TextInput } from "@/ui/TextInput";
import { CITY, type Common, type CommonErrors, type CommonKey } from "./common";

type Props = {
  common: Common;
  errors: CommonErrors;
  onChange: (key: CommonKey, value: string) => void;
  onBlur: (key: CommonKey) => void;
};

export function PriceStep({ common, errors, onChange, onBlur }: Props) {
  const bind = (key: CommonKey) => ({
    value: common[key],
    onChange: (value: string) => onChange(key, value),
    onBlur: () => onBlur(key),
  });

  return (
    <div className="space-y-6">
      <Field
        id="common-title"
        label="Title"
        requirement="required"
        help="Say what it is, for example Apple iPhone 13, 128 GB."
        error={errors.title}
      >
        {(control) => <TextInput {...control} {...bind("title")} />}
      </Field>
      <Field id="common-description" label="Description" requirement="optional" error={errors.description}>
        {(control) => <Textarea {...control} {...bind("description")} limit={MAX_DESCRIPTION} />}
      </Field>
      <Field id="common-priceRupees" label="Price, in rupees" requirement="required" error={errors.priceRupees}>
        {(control) => <TextInput {...control} {...bind("priceRupees")} inputMode="numeric" prefix="₹" autoComplete="off" />}
      </Field>
      <Field
        id="common-originalPriceRupees"
        label="Original price, in rupees"
        requirement="optional"
        help="What it cost new. Buyers see it struck through."
        error={errors.originalPriceRupees}
      >
        {(control) => (
          <TextInput {...control} {...bind("originalPriceRupees")} inputMode="numeric" prefix="₹" autoComplete="off" />
        )}
      </Field>
      <Field
        id="common-locality"
        label="Locality"
        requirement="required"
        help="Where a buyer can collect it, for example Indiranagar."
        error={errors.locality}
      >
        {(control) => <TextInput {...control} {...bind("locality")} autoComplete="address-level3" />}
      </Field>
      <div>
        <p className="text-label">City</p>
        <p className="mt-1.5">{CITY}</p>
        <p className="text-small text-muted">Circle is only in {CITY} for now.</p>
      </div>
      <Field id="common-pinCode" label="PIN code" requirement="required" error={errors.pinCode}>
        {(control) => (
          <TextInput {...control} {...bind("pinCode")} inputMode="numeric" autoComplete="postal-code" maxLength={6} />
        )}
      </Field>
    </div>
  );
}

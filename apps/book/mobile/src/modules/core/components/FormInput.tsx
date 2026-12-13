import {
  Controller,
  type Control,
  type FieldValues,
  type Path,
} from "react-hook-form";
import type { TextInputProps } from "react-native";
import { Field, Input } from "@/components/ui";
export function FormInput<T extends FieldValues>({
  control,
  name,
  label,
  ...props
}: { control: Control<T>; name: Path<T>; label: string } & TextInputProps) {
  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => (
        <Field label={label} error={fieldState.error?.message}>
          <Input
            {...props}
            accessibilityLabel={label}
            value={String(field.value ?? "")}
            onChangeText={field.onChange}
            onBlur={field.onBlur}
            invalid={!!fieldState.error}
          />
        </Field>
      )}
    />
  );
}

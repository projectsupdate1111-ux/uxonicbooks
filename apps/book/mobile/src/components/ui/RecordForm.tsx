import type { ReactNode } from "react";
import { Controller, useForm } from "react-hook-form";
import { z } from "zod";
import { Button, ErrorState, Text } from "./index";
import { TextField, Toggle } from "./FormFields";
import { Choice, type Option } from "./Choice";
import { useState, useEffect } from "react";
import { formatLabel } from "@/lib/format";
export type FormField = {
  key: string;
  label: string;
  type?: "number" | "boolean" | "multiline";
  options?: readonly Option[];
  optional?: boolean;
  disabled?: boolean;
};
export const options = (values: readonly string[]) =>
  values.map((value) => ({ value, label: formatLabel(value) }));
export function RecordForm({
  fields,
  defaults,
  schema,
  onSave,
  pending,
  error,
  disabled = false,
  children,
  overrides = {},
}: {
  fields: FormField[];
  defaults: Record<string, unknown>;
  schema: z.ZodType;
  onSave: (values: Record<string, unknown>) => void;
  pending: boolean;
  error: unknown;
  disabled?: boolean;
  children?: ReactNode;
  overrides?: Record<string, unknown>;
}) {
  const { control, handleSubmit, setValue } = useForm({
    defaultValues: defaults,
  });
  const overrideJson = JSON.stringify(overrides);
  useEffect(() => {
    const values: Record<string, unknown> = JSON.parse(overrideJson);
    for (const [key, value] of Object.entries(values)) setValue(key, value);
  }, [overrideJson, setValue]);
  const [validation, setValidation] = useState<string[]>([]);
  return (
    <>
      {fields.map((f) => (
        <Controller
          key={f.key}
          control={control}
          name={f.key}
          render={({ field }) =>
            f.options ? (
              <Choice
                label={f.label}
                value={String(field.value ?? "")}
                options={f.options}
                optional={f.optional}
                disabled={f.disabled || disabled}
                onChange={field.onChange}
              />
            ) : f.type === "boolean" ? (
              <Toggle
                label={f.label}
                value={!!field.value}
                onChange={field.onChange}
              />
            ) : (
              <TextField
                label={f.label}
                value={String(field.value ?? "")}
                onChange={field.onChange}
                numeric={f.type === "number"}
                multiline={f.type === "multiline"}
                disabled={f.disabled || disabled}
              />
            )
          }
        />
      ))}
      {children}
      {validation.map((v, i) => (
        <Text key={i} tone="danger">
          {v}
        </Text>
      ))}
      {error != null && <ErrorState error={error} />}
      <Button
        title="Save"
        loading={pending}
        disabled={disabled}
        onPress={() => {
          void handleSubmit((values) => {
            try {
              const parsed = schema.safeParse(values);
              if (!parsed.success) {
                setValidation(
                  parsed.error.issues.map((x) => {
                    const name =
                      fields.find((f) => f.key === x.path[0])?.label ||
                      String(x.path[0] || "Form");
                    return (
                      name +
                      ": " +
                      x.message.replace("validation.", "").replaceAll("_", " ")
                    );
                  }),
                );
                return;
              }
              setValidation([]);
              onSave(values);
            } catch {
              setValidation(["Please check dates and numbers."]);
            }
          })();
        }}
      />
    </>
  );
}

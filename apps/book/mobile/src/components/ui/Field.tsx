import { View } from "react-native";
import type { PropsWithChildren } from "react";
import { Text } from "./Text";
export function Field({
  label,
  error,
  children,
}: PropsWithChildren<{ label: string; error?: string }>) {
  return (
    <View style={{ gap: 8 }}>
      <Text size="small" medium>
        {label}
      </Text>
      {children}
      {error && (
        <Text accessibilityRole="alert" tone="danger" size="small">
          {error}
        </Text>
      )}
    </View>
  );
}

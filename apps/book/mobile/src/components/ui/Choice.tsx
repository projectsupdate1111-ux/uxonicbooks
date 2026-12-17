import { useState } from "react";
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Check, ChevronDown, Funnel, X } from "lucide-react-native";
import { useTheme } from "@/theme/ThemeProvider";
import { Input } from "./Input";
import { Text } from "./Text";

export type Option = { value: string; label: string; description?: string };

export function Choice({
  label,
  value,
  options,
  onChange,
  optional = false,
  disabled = false,
  trigger = "default",
}: {
  label: string;
  value: string;
  options: readonly Option[];
  onChange: (value: string) => void;
  optional?: boolean;
  disabled?: boolean;
  trigger?: "default" | "filter";
}) {
  const { colors, editorial } = useTheme();
  const insets = useSafeAreaInsets();
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [pending, setPending] = useState(value);
  const selected = options.find((option) => option.value === value);
  const filtered = options.filter((option) =>
    option.label.toLowerCase().includes(search.trim().toLowerCase()),
  );
  const shown = optional ? [{ value: "", label: "None", description: "No selection" }, ...filtered] : filtered;
  const close = () => setOpen(false);

  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label + ": " + (selected?.label || "Choose")}
        accessibilityState={{ disabled }}
        disabled={disabled}
        onPress={() => {
          setPending(value);
          setSearch("");
          setOpen(true);
        }}
        style={({ pressed }) => ({
          minHeight: 50,
          width: trigger === "filter" ? 50 : undefined,
          paddingHorizontal: trigger === "filter" ? 0 : 18,
          borderRadius: 25,
          borderWidth: 1,
          borderColor: colors.border,
          backgroundColor: editorial ? colors.surface2 : colors.surface,
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "center",
          gap: 8,
          opacity: disabled ? 0.45 : pressed ? 0.7 : 1,
        })}
      >
        {trigger === "filter" ? (
          <View>
            <Funnel color={value ? colors.text : colors.body} size={21} />
            {!!value && <View style={{ position: "absolute", right: -5, top: -5, width: 8, height: 8, borderRadius: 4, backgroundColor: colors.accent }} />}
          </View>
        ) : (
          <>
            <Text style={{ flex: 1, color: colors.body }} numberOfLines={1}>
              {label}: {selected?.label || (value ? "Selected" : "Choose")}
            </Text>
            <ChevronDown color={colors.body} size={18} />
          </>
        )}
      </Pressable>
      <Modal visible={open} transparent animationType="slide" onRequestClose={close}>
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          style={{ flex: 1, justifyContent: "flex-end", backgroundColor: colors.overlay }}
        >
          <Pressable accessibilityRole="button" accessibilityLabel="Close" onPress={close} style={{ flex: 1 }} />
          <View
            accessibilityViewIsModal
            style={{
              maxHeight: "86%",
              paddingTop: 12,
              paddingHorizontal: 20,
              paddingBottom: Math.max(insets.bottom, 22),
              gap: 18,
              borderTopLeftRadius: 32,
              borderTopRightRadius: 32,
              backgroundColor: colors.surface,
            }}
          >
            <View style={{ width: 54, height: 5, borderRadius: 3, alignSelf: "center", backgroundColor: colors.muted, opacity: 0.45 }} />
            <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
              <View style={{ flex: 1 }}>
                <Text size="title" medium>Choose {label}</Text>
                <Text tone="muted" size="small">Select an option below</Text>
              </View>
              <Pressable accessibilityRole="button" accessibilityLabel="Close" onPress={close} style={{ width: 42, height: 42, borderRadius: 21, backgroundColor: colors.surface2, alignItems: "center", justifyContent: "center" }}>
                <X color={colors.text} size={22} />
              </Pressable>
            </View>
            {options.length > 8 && (
              <Input accessibilityLabel={"Search " + label} value={search} onChangeText={setSearch} placeholder="Search..." />
            )}
            <ScrollView style={{ flexShrink: 1 }} keyboardShouldPersistTaps="handled" contentContainerStyle={{ flexDirection: "row", flexWrap: "wrap", gap: 10, paddingBottom: 4 }}>
              {shown.map((option) => {
                const active = option.value === pending;
                return (
                  <Pressable
                    key={option.value}
                    accessibilityRole="radio"
                    accessibilityLabel={option.label}
                    accessibilityState={{ selected: active }}
                    onPress={() => setPending(option.value)}
                    style={({ pressed }) => ({
                      width: "48%",
                      minHeight: 76,
                      padding: 12,
                      borderRadius: 20,
                      borderWidth: active ? 2 : 1,
                      borderColor: active ? colors.accent : colors.border,
                      backgroundColor: active ? colors.accent + "22" : colors.surface,
                      flexDirection: "row",
                      alignItems: "center",
                      gap: 8,
                      opacity: pressed ? 0.7 : 1,
                    })}
                  >
                    <View style={{ flex: 1 }}>
                      <Text medium numberOfLines={2}>{option.label}</Text>
                      {option.description && <Text size="caption" tone="muted" numberOfLines={2}>{option.description}</Text>}
                    </View>
                    <View style={{ width: 21, height: 21, borderRadius: 11, borderWidth: 2, borderColor: active ? colors.text : colors.muted, backgroundColor: active ? colors.text : "transparent", alignItems: "center", justifyContent: "center" }}>
                      {active && <Check color={colors.surface} size={13} />}
                    </View>
                  </Pressable>
                );
              })}
              {shown.length === 0 && <Text tone="muted">No matching options</Text>}
            </ScrollView>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={"Apply " + label}
              onPress={() => {
                onChange(pending);
                close();
              }}
              style={({ pressed }) => ({
                minHeight: 54,
                borderRadius: 28,
                backgroundColor: colors.ink,
                alignItems: "center",
                justifyContent: "center",
                opacity: pressed ? 0.8 : 1,
              })}
            >
              <Text medium style={{ color: colors.accent }}>Apply {label}</Text>
            </Pressable>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </>
  );
}

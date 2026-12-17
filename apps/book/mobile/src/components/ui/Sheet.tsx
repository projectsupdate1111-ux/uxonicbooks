import type { PropsWithChildren } from "react";
import {
  Modal,
  Pressable,
  View,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTranslation } from "react-i18next";
import { useTheme } from "@/theme/ThemeProvider";
import { radius } from "@/theme/radius";
import { Text } from "./Text";
import { Button } from "./Button";
export function Sheet({
  visible,
  title,
  onClose,
  children,
}: PropsWithChildren<{
  visible: boolean;
  title: string;
  onClose: () => void;
}>) {
  const { colors, editorial } = useTheme();
  const insets = useSafeAreaInsets();
  const { t } = useTranslation();
  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={{
          flex: 1,
          justifyContent: "flex-end",
          backgroundColor: colors.overlay,
        }}
      >
        <Pressable
          accessibilityLabel={t("close")}
          accessibilityRole="button"
          onPress={onClose}
          style={{ flex: 1 }}
        />
        <View
          accessibilityViewIsModal
          style={{
            maxHeight: "90%",
            backgroundColor: colors.surface,
            padding: 24,
            paddingBottom: Math.max(insets.bottom, 24),
            gap: 16,
            borderTopLeftRadius: editorial ? 28 : radius.card,
            borderTopRightRadius: editorial ? 28 : radius.card,
          }}
        >
          <Text accessibilityRole="header" size="title" medium>
            {title}
          </Text>
          <ScrollView
            keyboardShouldPersistTaps="handled"
            nestedScrollEnabled
            contentContainerStyle={{ gap: 16 }}
          >
            {children}
          </ScrollView>
          <Button title={t("close")} variant="secondary" onPress={onClose} />
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

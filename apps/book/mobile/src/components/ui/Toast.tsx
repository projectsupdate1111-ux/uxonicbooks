import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type PropsWithChildren,
} from "react";
import { Pressable, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTranslation } from "react-i18next";
import { useTheme } from "@/theme/ThemeProvider";
import { radius } from "@/theme/radius";
import { Text } from "./Text";
const Context = createContext<(message: string) => void>(() => {});
export function ToastProvider({ children }: PropsWithChildren) {
  const [toast, setToast] = useState<{ message: string } | null>(null);
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { t } = useTranslation();
  const show = useCallback((message: string) => setToast({ message }), []);
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 5000);
    return () => clearTimeout(timer);
  }, [toast]);
  return (
    <Context.Provider value={show}>
      {children}
      {toast && (
        <View
          style={{
            position: "absolute",
            bottom: insets.bottom + 16,
            left: 16,
            right: 16,
            backgroundColor: colors.ink,
            borderRadius: radius.control,
            padding: 16,
          }}
        >
          <Text
            accessibilityRole="alert"
            accessibilityLiveRegion="polite"
            style={{ color: colors.onInk }}
          >
            {toast.message}
          </Text>
          <Pressable
            accessibilityRole="button"
            onPress={() => setToast(null)}
            style={{ minHeight: 44, justifyContent: "center" }}
          >
            <Text style={{ color: colors.accent }}>{t("dismiss")}</Text>
          </Pressable>
        </View>
      )}
    </Context.Provider>
  );
}
export const useToast = () => useContext(Context);

import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  createContext,
  useContext,
  useEffect,
  useState,
  type PropsWithChildren,
} from "react";
import { useColorScheme } from "react-native";
import { colors, type ThemeColors } from "./tokens";
type Preference = "system" | "light" | "dark";
const Context = createContext<{
  colors: ThemeColors;
  mode: "light" | "dark";
  preference: Preference;
  setPreference: (value: Preference) => void;
} | null>(null);
export function ThemeProvider({ children }: PropsWithChildren) {
  const system = useColorScheme();
  const [preference, setValue] = useState<Preference>("system");
  useEffect(() => {
    let alive = true;
    void AsyncStorage.getItem("uxonic.theme")
      .then((value) => {
        if (
          alive &&
          (value === "light" || value === "dark" || value === "system")
        )
          setValue(value);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);
  const mode =
    preference === "system"
      ? system === "dark"
        ? "dark"
        : "light"
      : preference;
  const setPreference = (value: Preference) => {
    setValue(value);
    void AsyncStorage.setItem("uxonic.theme", value).catch(() => {});
  };
  return (
    <Context.Provider
      value={{ colors: colors[mode], mode, preference, setPreference }}
    >
      {children}
    </Context.Provider>
  );
}
export function useTheme() {
  const value = useContext(Context);
  if (!value) throw new Error("ThemeProvider is required");
  return value;
}

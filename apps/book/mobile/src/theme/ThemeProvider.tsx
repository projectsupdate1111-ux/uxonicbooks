import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  createContext,
  useContext,
  useEffect,
  useState,
  type PropsWithChildren,
} from "react";
import { useColorScheme } from "react-native";
import { usePathname } from "expo-router";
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
  const pathname = usePathname();
  const value = useContext(Context);
  if (!value) throw new Error("ThemeProvider is required");
  const editorial = !/(^|\/)(home|profile)(\/|$)/.test(pathname);
  if (!editorial || value.mode === "dark") return { ...value, editorial };
  return {
    ...value,
    editorial,
    colors: {
      ...value.colors,
      bg: "#EAF0EC",
      surface: "#F8FBF9",
      surface2: "#F0F5F1",
      text: "#17231B",
      body: "#4F5D53",
      muted: "#647269",
      border: "#CBD8CE",
      primary: "#17231B",
      ink: "#17231B",
      onInk: "#F8FBF9",
    } satisfies ThemeColors,
  };
}

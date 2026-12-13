import { createInstance } from "i18next";
import { initReactI18next } from "react-i18next";
import en from "./i18n/en.json";
import ta from "./i18n/ta.json";
const i18n = createInstance();
void i18n.use(initReactI18next).init({
  resources: { en: { translation: en }, ta: { translation: ta } },
  lng: "en",
  fallbackLng: "en",
  interpolation: { escapeValue: false },
});
export default i18n;

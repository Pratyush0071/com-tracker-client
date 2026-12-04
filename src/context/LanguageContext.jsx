import { createContext, useContext, useState } from "react";
const LANG_KEY = "commission_tracker_lang";
const LanguageContext = createContext(null);
function LanguageProvider({ children }) {
  const [lang, setLangState] = useState(() => {
    const saved = localStorage.getItem(LANG_KEY);
    return saved === "hi" ? "hi" : "en";
  });
  const setLang = (next) => {
    setLangState(next);
    localStorage.setItem(LANG_KEY, next);
  };
  const toggleLang = () => {
    setLang(lang === "en" ? "hi" : "en");
  };
  const t = (en, hi) => lang === "hi" ? hi : en;
  return <LanguageContext.Provider value={{ lang, setLang, toggleLang, t }}>
      {children}
    </LanguageContext.Provider>;
}
function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error("useLanguage must be used within LanguageProvider");
  return ctx;
}
export {
  LanguageProvider,
  useLanguage
};

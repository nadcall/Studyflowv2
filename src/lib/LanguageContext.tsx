import { createContext, useContext, useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { translations, type Language, type TranslationDict } from './i18n'

type LanguageContextValue = {
  lang: Language
  setLang: (lang: Language) => void
  t: TranslationDict
}

const LanguageContext = createContext<LanguageContextValue | null>(null)

function getInitialLanguage(): Language {
  const saved = localStorage.getItem('studyflow-language')
  return saved === 'id' || saved === 'en' ? saved : 'id'
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLang] = useState<Language>(getInitialLanguage)

  useEffect(() => {
    localStorage.setItem('studyflow-language', lang)
    document.documentElement.lang = lang
  }, [lang])

  return (
    <LanguageContext.Provider
      value={{
        lang,
        setLang,
        t: translations[lang],
      }}
    >
      {children}
    </LanguageContext.Provider>
  )
}

export function useLanguage(): LanguageContextValue {
  const context = useContext(LanguageContext)
  if (!context) {
    throw new Error('useLanguage must be used within a LanguageProvider')
  }
  return context
}

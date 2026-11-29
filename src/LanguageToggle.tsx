import { useLanguage } from './lib/LanguageContext'
import type { Language } from './lib/i18n'

export function FlagIcon({ lang }: { lang: Language }) {
  if (lang === 'id') {
    return (
      <svg
        className="flag-svg"
        viewBox="0 0 24 24"
        width="20"
        height="20"
        aria-hidden="true"
      >
        <clipPath id="flag-clip-id">
          <circle cx="12" cy="12" r="12" />
        </clipPath>
        <g clipPath="url(#flag-clip-id)">
          <rect width="24" height="12" y="0" fill="#E11D48" />
          <rect width="24" height="12" y="12" fill="#F8FAFC" />
        </g>
        <circle
          cx="12"
          cy="12"
          r="11.4"
          fill="none"
          stroke="rgba(255,255,255,0.22)"
          strokeWidth="1.2"
        />
      </svg>
    )
  }

  return (
    <svg
      className="flag-svg"
      viewBox="0 0 24 24"
      width="20"
      height="20"
      aria-hidden="true"
    >
      <clipPath id="flag-clip-en">
        <circle cx="12" cy="12" r="12" />
      </clipPath>
      <g clipPath="url(#flag-clip-en)">
        <rect width="24" height="24" fill="#1E3A8A" />
        <path d="M0 0L24 24M24 0L0 24" stroke="#FFFFFF" strokeWidth="4.2" />
        <path d="M0 0L24 24M24 0L0 24" stroke="#DC2626" strokeWidth="2.1" />
        <path d="M12 0V24M0 12H24" stroke="#FFFFFF" strokeWidth="6.4" />
        <path d="M12 0V24M0 12H24" stroke="#DC2626" strokeWidth="3.8" />
      </g>
      <circle
        cx="12"
        cy="12"
        r="11.4"
        fill="none"
        stroke="rgba(255,255,255,0.22)"
        strokeWidth="1.2"
      />
    </svg>
  )
}

export function LanguageToggle({ className = '' }: { className?: string }) {
  const { lang, setLang, t } = useLanguage()
  const nextLang: Language = lang === 'id' ? 'en' : 'id'
  const title =
    lang === 'id'
      ? 'Bahasa Indonesia (klik untuk ganti ke English)'
      : 'English (click to switch to Bahasa Indonesia)'

  return (
    <button
      type="button"
      className={`flag-toggle ${className}`.trim()}
      onClick={() => setLang(nextLang)}
      aria-label={t.topbar.languageLabel}
      title={title}
    >
      <span key={lang} className="flag-toggle-inner">
        <FlagIcon lang={lang} />
      </span>
    </button>
  )
}

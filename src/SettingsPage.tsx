import { useLanguage } from './lib/LanguageContext'
import type { Language } from './lib/i18n'
import { FlagIcon } from './LanguageToggle'
import './settings.css'

export type ThemeMode = 'dark' | 'light' | 'system'

export type AccentColor =
  | 'purple'
  | 'pink'
  | 'blue'
  | 'green'
  | 'orange'
  | 'red'
  | 'teal'

type SettingsPageProps = {
  theme: ThemeMode
  accent: AccentColor
  onThemeChange: (theme: ThemeMode) => void
  onAccentChange: (accent: AccentColor) => void
}

const themeIds: ThemeMode[] = ['dark', 'light', 'system']

const accents: { id: AccentColor; color: string }[] = [
  { id: 'purple', color: '#8B5CF6' },
  { id: 'pink', color: '#EC4899' },
  { id: 'blue', color: '#3B82F6' },
  { id: 'green', color: '#22C55E' },
  { id: 'orange', color: '#F97316' },
  { id: 'red', color: '#EF4444' },
  { id: 'teal', color: '#14B8A6' },
]

function SettingsPage({
  theme,
  accent,
  onThemeChange,
  onAccentChange,
}: SettingsPageProps) {
  const { lang, setLang, t } = useLanguage()

  const languageOptions: {
    id: Language
    code: string
    name: string
    description: string
  }[] = [
    {
      id: 'id',
      code: 'ID',
      name: t.settings.indonesianName,
      description: t.settings.indonesianDesc,
    },
    {
      id: 'en',
      code: 'EN',
      name: t.settings.englishName,
      description: t.settings.englishDesc,
    },
  ]

  return (
    <div className="settings-page">
      <div className="settings-heading">
        <span className="eyebrow">{t.settings.eyebrow}</span>
        <h1>{t.settings.title}</h1>
        <p>{t.settings.subtitle}</p>
      </div>

      <section className="settings-section">
        <div className="settings-section-heading">
          <div className="settings-section-icon">文</div>
          <div>
            <h2>{t.settings.languageTitle}</h2>
            <p>{t.settings.languageDesc}</p>
          </div>
        </div>

        <div className="language-options">
          {languageOptions.map((item) => (
            <button
              type="button"
              key={item.id}
              className={`theme-option language-option ${lang === item.id ? 'selected' : ''}`}
              onClick={() => setLang(item.id)}
              aria-pressed={lang === item.id}
            >
              <div className="language-badge">
                <FlagIcon lang={item.id} />
              </div>

              <div className="theme-option-info">
                <strong>{item.name}</strong>
                <small>{item.description}</small>
              </div>

              <span className="theme-radio">
                {lang === item.id ? '✓' : ''}
              </span>
            </button>
          ))}
        </div>
      </section>

      <section className="settings-section">
        <div className="settings-section-heading">
          <div className="settings-section-icon">◐</div>
          <div>
            <h2>{t.settings.appearanceTitle}</h2>
            <p>{t.settings.appearanceDesc}</p>
          </div>
        </div>

        <div className="theme-options">
          {themeIds.map((id) => {
            const themeText = t.settings.themes[id]
            return (
              <button
                type="button"
                key={id}
                className={`theme-option ${theme === id ? 'selected' : ''}`}
                onClick={() => onThemeChange(id)}
                aria-pressed={theme === id}
              >
                <div className={`theme-preview theme-preview-${id}`}>
                  {id === 'dark' && <span>◐</span>}
                  {id === 'light' && <span>☀</span>}
                  {id === 'system' && <span>◑</span>}
                </div>

                <div className="theme-option-info">
                  <strong>{themeText.name}</strong>
                  <small>{themeText.description}</small>
                </div>

                <span className="theme-radio">
                  {theme === id ? '✓' : ''}
                </span>
              </button>
            )
          })}
        </div>
      </section>

      <section className="settings-section">
        <div className="settings-section-heading">
          <div className="settings-section-icon">✦</div>
          <div>
            <h2>{t.settings.accentTitle}</h2>
            <p>{t.settings.accentDesc}</p>
          </div>
        </div>

        <div className="accent-options">
          {accents.map((item) => {
            const label = t.settings.accents[item.id]
            return (
              <button
                type="button"
                key={item.id}
                className={`accent-option ${accent === item.id ? 'selected' : ''}`}
                onClick={() => onAccentChange(item.id)}
                aria-label={`${label} accent color`}
                aria-pressed={accent === item.id}
              >
                <span
                  className="accent-swatch"
                  style={{ background: item.color }}
                />
                <span>{label}</span>
                {accent === item.id && <span className="accent-check">✓</span>}
              </button>
            )
          })}
        </div>

        <div className="accent-demo">
          <div>
            <strong>{t.settings.preview}</strong>
            <p>{t.settings.previewDesc}</p>
          </div>
          <button type="button" className="accent-demo-button">
            {t.settings.sampleButton}
          </button>
        </div>
      </section>

      <p className="settings-footnote">{t.settings.footnote}</p>
    </div>
  )
}

export default SettingsPage
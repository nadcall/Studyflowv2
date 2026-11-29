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

const themes: { id: ThemeMode; name: string; description: string }[] = [
  { id: 'dark', name: 'Dark', description: 'A comfortable dark workspace.' },
  { id: 'light', name: 'Light', description: 'A bright and clean workspace.' },
  { id: 'system', name: 'System', description: 'Follow your device appearance.' },
]

const accents: { id: AccentColor; name: string; color: string }[] = [
  { id: 'purple', name: 'Purple', color: '#8B5CF6' },
  { id: 'pink', name: 'Pink', color: '#EC4899' },
  { id: 'blue', name: 'Blue', color: '#3B82F6' },
  { id: 'green', name: 'Green', color: '#22C55E' },
  { id: 'orange', name: 'Orange', color: '#F97316' },
  { id: 'red', name: 'Red', color: '#EF4444' },
  { id: 'teal', name: 'Teal', color: '#14B8A6' },
]

function SettingsPage({
  theme,
  accent,
  onThemeChange,
  onAccentChange,
}: SettingsPageProps) {
  return (
    <div className="settings-page">
      <div className="settings-heading">
        <span className="eyebrow">PERSONALIZATION</span>
        <h1>Settings</h1>
        <p>Make your workspace feel like yours.</p>
      </div>

      <section className="settings-section">
        <div className="settings-section-heading">
          <div className="settings-section-icon">◐</div>
          <div>
            <h2>Appearance</h2>
            <p>Choose how StudyFlow looks on your device.</p>
          </div>
        </div>

        <div className="theme-options">
          {themes.map((item) => (
            <button
              type="button"
              key={item.id}
              className={`theme-option ${theme === item.id ? 'selected' : ''}`}
              onClick={() => onThemeChange(item.id)}
              aria-pressed={theme === item.id}
            >
              <div className={`theme-preview theme-preview-${item.id}`}>
                {item.id === 'dark' && <span>◐</span>}
                {item.id === 'light' && <span>☀</span>}
                {item.id === 'system' && <span>◑</span>}
              </div>

              <div className="theme-option-info">
                <strong>{item.name}</strong>
                <small>{item.description}</small>
              </div>

              <span className="theme-radio">
                {theme === item.id ? '✓' : ''}
              </span>
            </button>
          ))}
        </div>
      </section>

      <section className="settings-section">
        <div className="settings-section-heading">
          <div className="settings-section-icon">✦</div>
          <div>
            <h2>Accent Color</h2>
            <p>Choose the color used for interactive elements.</p>
          </div>
        </div>

        <div className="accent-options">
          {accents.map((item) => (
            <button
              type="button"
              key={item.id}
              className={`accent-option ${accent === item.id ? 'selected' : ''}`}
              onClick={() => onAccentChange(item.id)}
              aria-label={`${item.name} accent color`}
              aria-pressed={accent === item.id}
            >
              <span
                className="accent-swatch"
                style={{ background: item.color }}
              />
              <span>{item.name}</span>
              {accent === item.id && <span className="accent-check">✓</span>}
            </button>
          ))}
        </div>

        <div className="accent-demo">
          <div>
            <strong>Preview</strong>
            <p>This is how your accent color will look.</p>
          </div>
          <button type="button" className="accent-demo-button">
            Sample Button
          </button>
        </div>
      </section>

      <p className="settings-footnote">
        Your appearance preferences are saved automatically on this device.
      </p>
    </div>
  )
}

export default SettingsPage
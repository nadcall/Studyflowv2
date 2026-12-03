import { useState } from 'react'
import type { FormEvent } from 'react'
import { supabase } from './lib/supabaseClient'
import { useLanguage } from './lib/LanguageContext'
import { LanguageToggle } from './LanguageToggle'
import './auth.css'

type AuthMode = 'login' | 'register'

type Props = {
  onAuthenticated: () => void
}

const AUTH_ATELIER_IMG = '/src/assets/images/auth_study_atelier_id_1796292508076.jpg'

function getPasswordScore(pw: string): 0 | 1 | 2 | 3 {
  if (!pw) return 0
  if (pw.length < 8) return 1
  const hasMix = /[a-z]/.test(pw) && /[A-Z0-9!@#$%^&*]/.test(pw)
  if (pw.length >= 10 && hasMix) return 3
  return 2
}

function AuthPage({ onAuthenticated }: Props) {
  const { t } = useLanguage()
  const [mode, setMode] = useState<AuthMode>('login')
  const [mobileStep, setMobileStep] = useState<'welcome' | 'form'>('welcome')
  const [showPassword, setShowPassword] = useState(false)
  const [imageFailed, setImageFailed] = useState(false)

  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(false)

  const passwordScore = getPasswordScore(password)

  function changeMode(nextMode: AuthMode) {
    setMode(nextMode)
    setMessage('')
    setPassword('')
    setConfirmPassword('')
    setShowPassword(false)
  }

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>,
    submitMode: AuthMode,
  ) {
    event.preventDefault()
    setMessage('')

    if (password.length < 8) {
      setMessage(t.auth.passwordLengthErr)
      return
    }

    if (submitMode === 'register' && password !== confirmPassword) {
      setMessage(t.auth.passwordMismatchErr)
      return
    }

    setLoading(true)

    try {
      if (submitMode === 'register') {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: {
              full_name: name,
            },
          },
        })

        if (error) throw error

        if (data.session) {
          onAuthenticated()
        } else {
          setMessage(t.auth.verifyEmailMsg)
          setMode('login')
          setPassword('')
          setConfirmPassword('')
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email,
          password,
        })

        if (error) throw error

        onAuthenticated()
      }
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : t.auth.genericError

      setMessage(errorMessage)
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="auth-page">
      {/* ANIMATED TWILIGHT COLOR-GRADIENT BACKDROP */}
      <div className="auth-ambient-glow auth-glow-indigo" aria-hidden="true" />
      <div className="auth-ambient-glow auth-glow-amber" aria-hidden="true" />
      <div className="auth-ambient-glow auth-glow-rose" aria-hidden="true" />
      <div className="auth-silk-sheen" aria-hidden="true" />

      <LanguageToggle className="auth-flag-toggle" />

      <section
        className={`auth-card ${mode === 'register' ? 'register-mode' : ''} ${
          mobileStep === 'form' ? 'mobile-form-step' : 'mobile-welcome-step'
        }`}
      >
        <div
          className="auth-popup-layer"
          onClick={(event) => {
            if (event.target === event.currentTarget) setMobileStep('welcome')
          }}
        >
          <div
            className="auth-popup-dialog"
            role={mobileStep === 'form' ? 'dialog' : undefined}
            aria-modal={mobileStep === 'form' ? true : undefined}
          >
            {/* MOBILE POP-UP TOP BAR */}
            <header className="auth-mobile-topbar">
              <span className="wordmark auth-mobile-wordmark">
                <span className="wordmark-study">Study</span>
                <span className="wordmark-flow">Flow</span>
              </span>

              <button
                type="button"
                className="auth-mobile-close"
                aria-label={t.auth.backBtn}
                onClick={() => setMobileStep('welcome')}
              >
                ✕
              </button>
            </header>

            {/* LOGIN FORM */}
            <div className="auth-panel login-panel" aria-hidden={mode !== 'login'}>
          <div className="auth-mode-switch" role="tablist">
            <div
              className={`auth-mode-indicator ${mode === 'register' ? 'is-register' : ''}`}
              aria-hidden="true"
            />
            <button
              type="button"
              className={mode === 'login' ? 'active' : ''}
              onClick={() => changeMode('login')}
            >
              {t.auth.loginButton}
            </button>
            <button
              type="button"
              className={mode === 'register' ? 'active' : ''}
              onClick={() => changeMode('register')}
            >
              {t.auth.overlayRegisterBtn}
            </button>
          </div>

          <div className="auth-heading">
            <span className="auth-eyebrow">{t.auth.eyebrow}</span>
            <h1>{t.auth.loginTitle}</h1>
            <p>{t.auth.loginSubtitle}</p>
          </div>

          <form
            key={`login-${mode}-${mobileStep}`}
            className="auth-form"
            onSubmit={(event) => handleSubmit(event, 'login')}
          >
            <label className="auth-field" style={{ animationDelay: '0.05s' }}>
              <span>{t.auth.email}</span>
              <input
                type="email"
                placeholder={t.auth.emailPlaceholder}
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                autoComplete="email"
                required
              />
            </label>

            <label className="auth-field" style={{ animationDelay: '0.11s' }}>
              <span>{t.auth.password}</span>
              <div className="auth-password">
                <input
                  type={showPassword ? 'text' : 'password'}
                  placeholder={t.auth.passwordLoginPlaceholder}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  autoComplete="current-password"
                  minLength={8}
                  required
                />

                <button
                  type="button"
                  onClick={() => setShowPassword((previous) => !previous)}
                >
                  {showPassword ? t.auth.hide : t.auth.show}
                </button>
              </div>
            </label>

            <div className="auth-extra auth-field" style={{ animationDelay: '0.16s' }}>
              <span>{t.auth.extraNote}</span>
              <span className="auth-muted">{t.auth.secureAccess}</span>
            </div>

            {mode === 'login' && message && (
              <p className="auth-error">{message}</p>
            )}

            <button
              className="auth-submit auth-field"
              style={{ animationDelay: '0.2s' }}
              type="submit"
              disabled={loading}
            >
              <span>{loading ? t.auth.pleaseWait : t.auth.loginButton}</span>
              {!loading && <span className="auth-submit-arrow">→</span>}
            </button>
          </form>

          <p className="auth-footer">{t.auth.footer}</p>
        </div>

        {/* REGISTER FORM */}
        <div className="auth-panel register-panel" aria-hidden={mode !== 'register'}>
          <div className="auth-mode-switch" role="tablist">
            <div
              className={`auth-mode-indicator ${mode === 'register' ? 'is-register' : ''}`}
              aria-hidden="true"
            />
            <button
              type="button"
              className={mode === 'login' ? 'active' : ''}
              onClick={() => changeMode('login')}
            >
              {t.auth.loginButton}
            </button>
            <button
              type="button"
              className={mode === 'register' ? 'active' : ''}
              onClick={() => changeMode('register')}
            >
              {t.auth.overlayRegisterBtn}
            </button>
          </div>

          <div className="auth-heading">
            <span className="auth-eyebrow">{t.auth.eyebrow}</span>
            <h1>{t.auth.registerTitle}</h1>
            <p>{t.auth.registerSubtitle}</p>
          </div>

          <form
            key={`register-${mode}-${mobileStep}`}
            className="auth-form"
            onSubmit={(event) => handleSubmit(event, 'register')}
          >
            <label className="auth-field" style={{ animationDelay: '0.04s' }}>
              <span>{t.auth.fullName}</span>
              <input
                type="text"
                placeholder={t.auth.fullNamePlaceholder}
                value={name}
                onChange={(event) => setName(event.target.value)}
                autoComplete="name"
                required
              />
            </label>

            <label className="auth-field" style={{ animationDelay: '0.09s' }}>
              <span>{t.auth.email}</span>
              <input
                type="email"
                placeholder={t.auth.emailPlaceholder}
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                autoComplete="email"
                required
              />
            </label>

            <label className="auth-field" style={{ animationDelay: '0.14s' }}>
              <span>{t.auth.password}</span>
              <div className="auth-password">
                <input
                  type={showPassword ? 'text' : 'password'}
                  placeholder={t.auth.passwordRegisterPlaceholder}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  autoComplete="new-password"
                  minLength={8}
                  required
                />

                <button
                  type="button"
                  onClick={() => setShowPassword((previous) => !previous)}
                >
                  {showPassword ? t.auth.hide : t.auth.show}
                </button>
              </div>
              {password.length > 0 && (
                <div className="auth-strength">
                  <div className="auth-strength-bars">
                    <span className={passwordScore >= 1 ? `active lvl-${passwordScore}` : ''} />
                    <span className={passwordScore >= 2 ? `active lvl-${passwordScore}` : ''} />
                    <span className={passwordScore >= 3 ? `active lvl-${passwordScore}` : ''} />
                  </div>
                  <small>
                    {passwordScore === 1
                      ? t.auth.pwWeak
                      : passwordScore === 2
                        ? t.auth.pwGood
                        : t.auth.pwStrong}
                  </small>
                </div>
              )}
            </label>

            <label className="auth-field" style={{ animationDelay: '0.19s' }}>
              <span>{t.auth.confirmPassword}</span>
              <input
                type={showPassword ? 'text' : 'password'}
                placeholder={t.auth.confirmPasswordPlaceholder}
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
                autoComplete="new-password"
                minLength={8}
                required
              />
            </label>

            {password !== confirmPassword && confirmPassword && (
              <p className="auth-error">{t.auth.passwordMismatchErr}</p>
            )}

            {mode === 'register' && message && (
              <p className="auth-error">{message}</p>
            )}

            <button
              className="auth-submit auth-field"
              style={{ animationDelay: '0.24s' }}
              type="submit"
              disabled={loading || password !== confirmPassword}
            >
              <span>{loading ? t.auth.pleaseWait : t.auth.createAccountButton}</span>
              {!loading && <span className="auth-submit-arrow">→</span>}
            </button>
          </form>

          <p className="auth-footer">{t.auth.footer}</p>
        </div>
          </div>
        </div>

        {/* SLIDING EDITORIAL PHOTO OVERLAY */}
        <div className="auth-overlay">
          {!imageFailed && (
            <img
              src={AUTH_ATELIER_IMG}
              alt="Pendopo perpustakaan modern bernuansa Indonesia saat senja"
              className="auth-overlay-photo"
              referrerPolicy="no-referrer"
              onError={() => setImageFailed(true)}
            />
          )}
          <div className="auth-overlay-scrim" aria-hidden="true" />

          <div className="auth-overlay-content" key={mode}>
            <div className="auth-brand-mark">
              <span className="wordmark">
                <span className="wordmark-study">Study</span>
                <span className="wordmark-flow">Flow</span>
              </span>
            </div>

            <div className="auth-desktop-overlay-copy">
              {mode === 'login' ? (
                <>
                  <h2>{t.auth.overlayNewTitle}</h2>
                  <p>{t.auth.overlayNewDesc}</p>
                </>
              ) : (
                <>
                  <h2>{t.auth.overlayBackTitle}</h2>
                  <p>{t.auth.overlayBackDesc}</p>
                </>
              )}
            </div>

            <div className="auth-mobile-welcome-copy">
              <h2>{t.auth.welcomeTitle}</h2>
              <p>{t.auth.welcomeDesc}</p>
            </div>

            <ul className="auth-highlights">
              <li>{t.auth.overlayFeatureOne}</li>
              <li>{t.auth.overlayFeatureTwo}</li>
              <li>{t.auth.overlayFeatureThree}</li>
            </ul>

            <button
              type="button"
              className="auth-outline-button"
              onClick={() => changeMode(mode === 'login' ? 'register' : 'login')}
            >
              {mode === 'login' ? t.auth.overlayRegisterBtn : t.auth.overlayLoginBtn}
            </button>

            <button
              type="button"
              className="auth-mobile-start-btn"
              onClick={() => setMobileStep('form')}
            >
              <span>{t.auth.startNowBtn}</span>
              <span className="auth-submit-arrow" aria-hidden="true">→</span>
            </button>

            <p className="auth-mobile-brand-note">{t.auth.footer}</p>
          </div>
        </div>
      </section>
    </main>
  )
}

export default AuthPage

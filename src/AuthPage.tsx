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

function AuthPage({ onAuthenticated }: Props) {
  const { t } = useLanguage()
  const [mode, setMode] = useState<AuthMode>('login')
  const [showPassword, setShowPassword] = useState(false)

  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(false)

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
      <div className="auth-decoration auth-decoration-one" />
      <div className="auth-decoration auth-decoration-two" />

      <LanguageToggle className="auth-flag-toggle" />

      <section className={`auth-card ${mode === 'register' ? 'register-mode' : ''}`}>

        {/* LOGIN FORM */}
        <div className="auth-panel login-panel">
          <div className="auth-heading">
            <span className="auth-eyebrow">{t.auth.eyebrow}</span>
            <h1>{t.auth.loginTitle}</h1>
            <p>{t.auth.loginSubtitle}</p>
          </div>

          <form
            className="auth-form"
            onSubmit={(event) => handleSubmit(event, 'login')}
          >
            <label>
              {t.auth.email}
              <input
                type="email"
                placeholder={t.auth.emailPlaceholder}
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                autoComplete="email"
                required
              />
            </label>

            <label>
              {t.auth.password}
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

            <div className="auth-extra">
              <span>{t.auth.extraNote}</span>
              <span className="auth-muted">{t.auth.secureAccess}</span>
            </div>

            {mode === 'login' && message && (
              <p className="auth-error">{message}</p>
            )}

            <button
              className="auth-submit"
              type="submit"
              disabled={loading}
            >
              {loading ? t.auth.pleaseWait : t.auth.loginButton}
              {!loading && <span>→</span>}
            </button>
          </form>

          <p className="auth-footer">{t.auth.footer}</p>
        </div>

        {/* REGISTER FORM */}
        <div className="auth-panel register-panel">
          <div className="auth-heading">
            <span className="auth-eyebrow">{t.auth.eyebrow}</span>
            <h1>{t.auth.registerTitle}</h1>
            <p>{t.auth.registerSubtitle}</p>
          </div>

          <form
            className="auth-form"
            onSubmit={(event) => handleSubmit(event, 'register')}
          >
            <label>
              {t.auth.fullName}
              <input
                type="text"
                placeholder={t.auth.fullNamePlaceholder}
                value={name}
                onChange={(event) => setName(event.target.value)}
                autoComplete="name"
                required
              />
            </label>

            <label>
              {t.auth.email}
              <input
                type="email"
                placeholder={t.auth.emailPlaceholder}
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                autoComplete="email"
                required
              />
            </label>

            <label>
              {t.auth.password}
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
            </label>

            <label>
              {t.auth.confirmPassword}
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
              className="auth-submit"
              type="submit"
              disabled={loading || password !== confirmPassword}
            >
              {loading ? t.auth.pleaseWait : t.auth.createAccountButton}
              {!loading && <span>→</span>}
            </button>
          </form>

          <p className="auth-footer">{t.auth.footer}</p>
        </div>

        {/* SLIDING PURPLE PANEL */}
        <div className="auth-overlay">
          <div className="auth-overlay-content">
            {mode === 'login' ? (
              <>
                <h2>{t.auth.overlayNewTitle}</h2>
                <p>{t.auth.overlayNewDesc}</p>
                <button
                  type="button"
                  className="auth-outline-button"
                  onClick={() => changeMode('register')}
                >
                  {t.auth.overlayRegisterBtn}
                </button>
              </>
            ) : (
              <>
                <h2>{t.auth.overlayBackTitle}</h2>
                <p>{t.auth.overlayBackDesc}</p>
                <button
                  type="button"
                  className="auth-outline-button"
                  onClick={() => changeMode('login')}
                >
                  {t.auth.overlayLoginBtn}
                </button>
              </>
            )}
          </div>
        </div>
      </section>
    </main>
  )
}

export default AuthPage

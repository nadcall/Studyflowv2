
import { useState } from 'react'
import type { FormEvent } from 'react'
import { supabase } from './lib/supabaseClient'
import './auth.css'

type AuthMode = 'login' | 'register'

type Props = {
  onAuthenticated: () => void
}

function AuthPage({ onAuthenticated }: Props) {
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
      setMessage('Password must contain at least 8 characters.')
      return
    }

    if (submitMode === 'register' && password !== confirmPassword) {
      setMessage('Password confirmation does not match.')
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
          setMessage(
            'Account created! Please check your email to verify your account before signing in.',
          )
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
        error instanceof Error
          ? error.message
          : 'Something went wrong. Please try again.'

      setMessage(errorMessage)
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="auth-page">
      <div className="auth-decoration auth-decoration-one" />
      <div className="auth-decoration auth-decoration-two" />

      <section className={`auth-card ${mode === 'register' ? 'register-mode' : ''}`}>

        {/* LOGIN FORM */}
        <div className="auth-panel login-panel">
          <div className="auth-heading">
            <span className="auth-eyebrow">YOUR STUDY, YOUR FLOW.</span>
            <h1>Login</h1>
            <p>Welcome back! Continue your learning journey.</p>
          </div>

          <form
            className="auth-form"
            onSubmit={(event) => handleSubmit(event, 'login')}
          >
            <label>
              Email Address
              <input
                type="email"
                placeholder="name@example.com"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                autoComplete="email"
                required
              />
            </label>

            <label>
              Password
              <div className="auth-password">
                <input
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Enter your password"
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
                  {showPassword ? 'Hide' : 'Show'}
                </button>
              </div>
            </label>

            <div className="auth-extra">
              <span>Keep your learning on track.</span>
              <span className="auth-muted">Secure access</span>
            </div>

            {mode === 'login' && message && (
              <p className="auth-error">{message}</p>
            )}

            <button
              className="auth-submit"
              type="submit"
              disabled={loading}
            >
              {loading ? 'Please wait...' : 'Login'}
              {!loading && <span>→</span>}
            </button>
          </form>

          <p className="auth-footer">
            © 2026 StudyFlow. Your Study, Your Flow.
          </p>
        </div>

        {/* REGISTER FORM */}
        <div className="auth-panel register-panel">
          <div className="auth-heading">
            <span className="auth-eyebrow">YOUR STUDY, YOUR FLOW.</span>
            <h1>Registration</h1>
            <p>Create your account and organize your study journey.</p>
          </div>

          <form
            className="auth-form"
            onSubmit={(event) => handleSubmit(event, 'register')}
          >
            <label>
              Full Name
              <input
                type="text"
                placeholder="Enter your full name"
                value={name}
                onChange={(event) => setName(event.target.value)}
                autoComplete="name"
                required
              />
            </label>

            <label>
              Email Address
              <input
                type="email"
                placeholder="name@example.com"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                autoComplete="email"
                required
              />
            </label>

            <label>
              Password
              <div className="auth-password">
                <input
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Create a password"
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
                  {showPassword ? 'Hide' : 'Show'}
                </button>
              </div>
            </label>

            <label>
              Confirm Password
              <input
                type={showPassword ? 'text' : 'password'}
                placeholder="Confirm your password"
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
                autoComplete="new-password"
                minLength={8}
                required
              />
            </label>

            {password !== confirmPassword && confirmPassword && (
              <p className="auth-error">
                Password confirmation does not match.
              </p>
            )}

            {mode === 'register' && message && (
              <p className="auth-error">{message}</p>
            )}

            <button
              className="auth-submit"
              type="submit"
              disabled={loading || password !== confirmPassword}
            >
              {loading ? 'Please wait...' : 'Create Account'}
              {!loading && <span>→</span>}
            </button>
          </form>

          <p className="auth-footer">
            © 2026 StudyFlow. Your Study, Your Flow.
          </p>
        </div>

        {/* SLIDING PURPLE PANEL */}
        <div className="auth-overlay">
          <div className="auth-overlay-content">
            {mode === 'login' ? (
              <>
                <h2>Hello, Welcome!</h2>
                <p>Don't have an account yet?</p>
                <button
                  type="button"
                  className="auth-outline-button"
                  onClick={() => changeMode('register')}
                >
                  Register
                </button>
              </>
            ) : (
              <>
                <h2>Welcome Back!</h2>
                <p>Already have an account?</p>
                <button
                  type="button"
                  className="auth-outline-button"
                  onClick={() => changeMode('login')}
                >
                  Login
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

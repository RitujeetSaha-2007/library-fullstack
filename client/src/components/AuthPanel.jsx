import { useRef, useState } from 'react'
import { libraryApi } from '../api/libraryApi'

export function AuthPanel({ onAuthenticated }) {
  const [mode, setMode] = useState('login')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [role, setRole] = useState('student')
  const [studentId, setStudentId] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [autofillFlash, setAutofillFlash] = useState(false)
  const cardRef = useRef(null)

  function handleMouseMove(event) {
    const card = cardRef.current
    if (!card) return
    const rect = card.getBoundingClientRect()
    card.style.setProperty('--mx', `${event.clientX - rect.left}px`)
    card.style.setProperty('--my', `${event.clientY - rect.top}px`)
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setSubmitting(true)

    try {
      const result =
        mode === 'login'
          ? await libraryApi.login({ email, password })
          : await libraryApi.signup({ name, email, password, role, studentId })

      onAuthenticated(result.token, result.user)
    } catch (err) {
      setError(err.message)
    } finally {
      setSubmitting(false)
    }
  }

  function fillDemo(demoRole) {
    setMode('login')
    setError('')
    if (demoRole === 'librarian') {
      setEmail('librarian@college.edu')
      setPassword('Library@123')
    } else {
      setEmail('student@college.edu')
      setPassword('Student@123')
    }
    setAutofillFlash(false)
    requestAnimationFrame(() => {
      setAutofillFlash(true)
      setTimeout(() => setAutofillFlash(false), 750)
    })
  }

  return (
    <div className="auth-shell">
      <div className="auth-bg-grid" aria-hidden="true" />
      <div className="auth-orb auth-orb-1" aria-hidden="true" />
      <div className="auth-orb auth-orb-2" aria-hidden="true" />
      <div className="auth-orb auth-orb-3" aria-hidden="true" />

      <div className="auth-particles" aria-hidden="true">
        <span className="particle p1" />
        <span className="particle p2" />
        <span className="particle p3" />
        <span className="particle p4" />
      </div>

      <div
        ref={cardRef}
        className="auth-card"
        onMouseMove={handleMouseMove}
      >
        <div className="auth-card-glow" aria-hidden="true" />

        <div className="auth-card-content">
          <span className="eyebrow auth-stagger s1">
            CampusLib &bull; Full-Stack Portal
          </span>
          <h1 className="auth-stagger s2">
            {mode === 'login' ? 'Sign in to Library' : 'Create Account'}
          </h1>
          <p className="auth-sub auth-stagger s3">
            {mode === 'login'
              ? 'Access the college book catalog, borrow books, or manage inventory.'
              : 'Register as a Student or Librarian with bcrypt-hashed credentials.'}
          </p>

          <div
            className="auth-segmented auth-stagger s4"
            role="tablist"
            aria-label="Authentication mode"
          >
            <span
              className={`seg-slider ${mode === 'signup' ? 'is-right' : ''}`}
              aria-hidden="true"
            />
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'login'}
              className={`seg-btn ${mode === 'login' ? 'is-active' : ''}`}
              onClick={() => {
                setMode('login')
                setError('')
              }}
            >
              Login
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'signup'}
              className={`seg-btn ${mode === 'signup' ? 'is-active' : ''}`}
              onClick={() => {
                setMode('signup')
                setError('')
              }}
            >
              Sign Up
            </button>
          </div>

          <form onSubmit={handleSubmit} className="auth-form auth-stagger s5">
            {mode === 'signup' ? (
              <>
                <div className="field">
                  <label htmlFor="auth-name">Full Name</label>
                  <input
                    id="auth-name"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g., Ritujeet Saha"
                  />
                </div>

                <div className="field-row">
                  <div className="field">
                    <label htmlFor="auth-role">Role</label>
                    <select
                      id="auth-role"
                      value={role}
                      onChange={(e) => setRole(e.target.value)}
                    >
                      <option value="student">Student</option>
                      <option value="librarian">Librarian</option>
                    </select>
                  </div>

                  <div className="field">
                    <label htmlFor="auth-sid">ID (optional)</label>
                    <input
                      id="auth-sid"
                      value={studentId}
                      onChange={(e) => setStudentId(e.target.value)}
                      placeholder="CS2024-001"
                    />
                  </div>
                </div>
              </>
            ) : null}

            <div className="field">
              <label htmlFor="auth-email">Email</label>
              <input
                id="auth-email"
                type="email"
                required
                className={autofillFlash ? 'is-autofilled' : ''}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@college.edu"
              />
            </div>

            <div className="field">
              <label htmlFor="auth-password">Password</label>
              <div className="password-wrap">
                <input
                  id="auth-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={6}
                  className={autofillFlash ? 'is-autofilled' : ''}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                />
                <button
                  type="button"
                  className="eye-btn"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? (
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
                      <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
                      <line x1="1" y1="1" x2="23" y2="23" />
                    </svg>
                  ) : (
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                      <circle cx="12" cy="12" r="3" />
                    </svg>
                  )}
                </button>
              </div>
            </div>

            {error ? (
              <p className="error-text auth-error" role="alert">
                {error}
              </p>
            ) : null}

            <button
              type="submit"
              className="btn-auth-cta"
              disabled={submitting}
            >
              {submitting ? (
                <span className="cta-loading">
                  <span className="auth-spinner" aria-hidden="true" />
                  Authenticating...
                </span>
              ) : mode === 'login' ? (
                'Sign In'
              ) : (
                'Create Account'
              )}
            </button>
          </form>

          <div className="demo-box auth-stagger s6">
            <span>Quick Demo Accounts:</span>
            <div className="demo-actions">
              <button
                type="button"
                className="demo-pill"
                onClick={() => fillDemo('librarian')}
              >
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                </svg>
                Fill Librarian
              </button>
              <button
                type="button"
                className="demo-pill"
                onClick={() => fillDemo('student')}
              >
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M22 10v6M2 10l10-5 10 5-10 5z" />
                  <path d="M6 12v5c3 3 9 3 12 0v-5" />
                </svg>
                Fill Student
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

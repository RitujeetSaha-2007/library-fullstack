import { useState } from 'react'
import { libraryApi } from '../api/libraryApi'

export function AuthPanel({ onAuthenticated }) {
  const [mode, setMode] = useState('login')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [role, setRole] = useState('student')
  const [studentId, setStudentId] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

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
  }

  return (
    <div className="auth-shell">
      <div className="auth-card">
        <span className="eyebrow">CampusLib • Full-Stack Portal</span>
        <h1>{mode === 'login' ? 'Sign in to Library' : 'Create Account'}</h1>
        <p className="auth-sub">
          {mode === 'login'
            ? 'Access the college book catalog, borrow books, or manage inventory.'
            : 'Register as a Student or Librarian with bcrypt-hashed credentials.'}
        </p>

        <div className="auth-tabs" role="tablist">
          <button
            type="button"
            className={`tab-btn ${mode === 'login' ? 'is-active' : ''}`}
            onClick={() => {
              setMode('login')
              setError('')
            }}
          >
            Login
          </button>
          <button
            type="button"
            className={`tab-btn ${mode === 'signup' ? 'is-active' : ''}`}
            onClick={() => {
              setMode('signup')
              setError('')
            }}
          >
            Sign Up
          </button>
        </div>

        <form onSubmit={handleSubmit} className="auth-form">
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
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@college.edu"
            />
          </div>

          <div className="field">
            <label htmlFor="auth-password">Password</label>
            <input
              id="auth-password"
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimum 6 characters"
            />
          </div>

          {error ? (
            <p className="error-text" role="alert">
              {error}
            </p>
          ) : null}

          <button type="submit" className="btn-primary" disabled={submitting}>
            {submitting
              ? 'Please wait...'
              : mode === 'login'
                ? 'Sign In'
                : 'Create Account'}
          </button>
        </form>

        <div className="demo-box">
          <span>Quick Demo Accounts:</span>
          <div className="demo-actions">
            <button
              type="button"
              className="btn-ghost"
              onClick={() => fillDemo('librarian')}
            >
              Fill Librarian
            </button>
            <button
              type="button"
              className="btn-ghost"
              onClick={() => fillDemo('student')}
            >
              Fill Student
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

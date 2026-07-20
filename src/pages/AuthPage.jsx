import { useState } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import './AuthPage.css'

function AuthPage() {
  const { login, signup, authMode } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  // Determine starting tab from URL path
  const isSignUpDefault = location.pathname === '/signup'
  const [isSignUp, setIsSignUp] = useState(isSignUpDefault)

  // Form states
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')

  // UI feedback states
  const [errorMsg, setErrorMsg] = useState('')
  const [successMsg, setSuccessMsg] = useState('')
  const [submitting, setSubmitting] = useState(false)

  // Form switch handler
  const handleTabSwitch = (signUpTab) => {
    setIsSignUp(signUpTab)
    setErrorMsg('')
    setSuccessMsg('')
    // Update path without reload
    navigate(signUpTab ? '/signup' : '/login', { replace: true })
  }

  // Handle Form Submission
  const handleSubmit = async (e) => {
    e.preventDefault()
    setErrorMsg('')
    setSuccessMsg('')

    // Validations
    if (!email.trim() || !password.trim()) {
      setErrorMsg('Please fill in all required fields.')
      return
    }

    if (password.length < 6) {
      setErrorMsg('Password must be at least 6 characters long.')
      return
    }

    setSubmitting(true)

    if (isSignUp) {
      if (!name.trim()) {
        setErrorMsg('Please enter your name.')
        setSubmitting(false)
        return
      }
      if (password !== confirmPassword) {
        setErrorMsg('Passwords do not match.')
        setSubmitting(false)
        return
      }

      const res = await signup(name, email, password)
      if (res.success) {
        console.log("this is signup", res);
        setSuccessMsg('Account created successfully! Redirecting...')
        setTimeout(() => {
          navigate('/')
        }, 1500)
      } else {
        setErrorMsg(res.error || 'Failed to register.')
      }
    } else {
      const res = await login(email, password);
      console.log("this is login", res);
      if (res.success) {
        setSuccessMsg('Signed in successfully! Redirecting...')
        setTimeout(() => {
          navigate('/')
        }, 1500)
      } else {
        setErrorMsg(res.error || 'Invalid credentials.')
      }
    }
    setSubmitting(false)
  }

  return (
    <div className="auth-container">
      <div className="auth-card">
        {/* Mode Indicator Badge */}
        <div className={`mode-badge ${authMode}`}>
          <span className="dot"></span>
          {authMode === 'backend' ? 'Connected to Server' : 'Local Sandbox Mode (Offline)'}
        </div>

        {/* Brand header */}
        <div className="auth-header">
          <span className="auth-logo">⚡</span>
          <h2>API Tester</h2>
          <p className="auth-subtitle">
            {isSignUp ? 'Create your new developer profile' : 'Sign in to access your request dashboard'}
          </p>
        </div>

        {/* Tab Switcher */}
        <div className="auth-tabs">
          <button
            type="button"
            className={`auth-tab-btn ${!isSignUp ? 'active' : ''}`}
            onClick={() => handleTabSwitch(false)}
          >
            Sign In
          </button>
          <button
            type="button"
            className={`auth-tab-btn ${isSignUp ? 'active' : ''}`}
            onClick={() => handleTabSwitch(true)}
          >
            Sign Up
          </button>
          <span
            className="auth-tab-slider"
            style={{ transform: `translateX(${isSignUp ? '100%' : '0%'})` }}
          />
        </div>

        {/* Status Alerts */}
        {errorMsg && (
          <div className="auth-alert error" role="alert">
            <span className="alert-icon">⚠️</span>
            <div className="alert-text">{errorMsg}</div>
          </div>
        )}
        {successMsg && (
          <div className="auth-alert success" role="alert">
            <span className="alert-icon">✅</span>
            <div className="alert-text">{successMsg}</div>
          </div>
        )}

        {/* Input Form */}
        <form className="auth-form" onSubmit={handleSubmit}>
          {isSignUp && (
            <div className="form-group">
              <label htmlFor="name-input">Full Name</label>
              <input
                id="name-input"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Nikola Tesla"
                required
                disabled={submitting}
              />
            </div>
          )}

          <div className="form-group">
            <label htmlFor="email-input">Email Address</label>
            <input
              id="email-input"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="developer@example.com"
              required
              disabled={submitting}
            />
          </div>

          <div className="form-group">
            <label htmlFor="password-input">Password</label>
            <input
              id="password-input"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              required
              disabled={submitting}
            />
          </div>

          {isSignUp && (
            <div className="form-group">
              <label htmlFor="confirm-password-input">Confirm Password</label>
              <input
                id="confirm-password-input"
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="••••••••"
                required
                disabled={submitting}
              />
            </div>
          )}

          <button type="submit" className="auth-submit-btn" disabled={submitting}>
            {submitting ? (
              <span className="spinner"></span>
            ) : isSignUp ? (
              'Create Account'
            ) : (
              'Sign In'
            )}
          </button>
        </form>

        <div className="auth-footer">
          <p>
            {isSignUp ? (
              <>
                Already have an account?{' '}
                <button type="button" onClick={() => handleTabSwitch(false)}>
                  Sign In
                </button>
              </>
            ) : (
              <>
                Don't have an account yet?{' '}
                <button type="button" onClick={() => handleTabSwitch(true)}>
                  Create one
                </button>
              </>
            )}
          </p>
        </div>
      </div>
    </div>
  )
}

export default AuthPage

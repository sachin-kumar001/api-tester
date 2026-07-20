import { BrowserRouter, NavLink, Route, Routes } from 'react-router-dom'
import ApiTesterPage from './pages/ApiTesterPage'
import AuthPage from './pages/AuthPage'
import { AuthProvider, useAuth } from './context/AuthContext'
import { WorkspaceProvider } from './context/WorkspaceContext'
import './App.css'

function AppContent() {
  const { user, logout, loading } = useAuth()

  if (loading) {
    return (
      <div className="app-loading">
        <div className="app-loading-content">
          <span className="loading-logo">⚡</span>
          <p>Initializing API Tester...</p>
          <span className="spinner"></span>
        </div>
      </div>
    )
  }

  return (
    <div className="app-shell">
      <nav className="app-nav">
        <NavLink to="/" className="nav-brand" end>
          <span className="nav-logo">⚡</span>
          API Tester
        </NavLink>
        <div className="nav-links">
          <NavLink to="/" className="nav-link" end>
            Home
          </NavLink>
          {user ? (
            <div className="user-menu">
              <span className="user-avatar" title={user.email}>
                {user.name ? user.name.charAt(0).toUpperCase() : 'U'}
              </span>
              <span className="user-name">{user.name}</span>
              <button onClick={logout} className="nav-btn logout-btn">
                Logout
              </button>
            </div>
          ) : (
            <>
              <NavLink to="/login" className="nav-link">
                Sign In
              </NavLink>
              <NavLink to="/signup" className="nav-link nav-signup-btn">
                Sign Up
              </NavLink>
            </>
          )}
        </div>
      </nav>

      <main className="app-main">
        <Routes>
          <Route path="/" element={<ApiTesterPage />} />
          <Route path="/login" element={<AuthPage />} />
          <Route path="/signup" element={<AuthPage />} />
        </Routes>
      </main>
    </div>
  )
}


function App() {
  return (
    <AuthProvider>
      <WorkspaceProvider>
        <BrowserRouter>
          <AppContent />
        </BrowserRouter>
      </WorkspaceProvider>
    </AuthProvider>
  )
}

export default App


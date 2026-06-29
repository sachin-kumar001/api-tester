import { BrowserRouter, NavLink, Route, Routes } from 'react-router-dom'
import ApiTesterPage from './pages/ApiTesterPage'
import './App.css'

function App() {
  return (
    <BrowserRouter>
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
          </div>
        </nav>

        <main className="app-main">
          <Routes>
            <Route path="/" element={<ApiTesterPage />} />
          </Routes>
        </main>
      </div>
    </BrowserRouter>
  )
}

export default App

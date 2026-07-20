import { createContext, useContext, useState, useEffect } from 'react'

const AuthContext = createContext(null)

const API_BASE_URL = 'http://localhost:8000/api'

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [token, setToken] = useState(null)
  const [authMode, setAuthMode] = useState('local') // 'local' or 'backend'
  const [loading, setLoading] = useState(true)

  // Initialize and check backend connection
  useEffect(() => {
    async function initAuth() {
      // 1. Check if backend is available
      let backendActive = false
      try {
        const response = await fetch(`${API_BASE_URL}/user`, {
          method: 'GET',
          headers: {
            'Accept': 'application/json',
          },
        })
        backendActive = true
      } catch (err) {
        // Network error means backend is not running/accessible
        backendActive = false
      }

      const activeMode = backendActive ? 'backend' : 'local'
      setAuthMode(activeMode)

      // 2. Load session
      if (activeMode === 'backend') {
        const storedToken = localStorage.getItem('api_tester_backend_token')
        const storedUser = localStorage.getItem('api_tester_backend_user')
        if (storedToken && storedUser) {
          setToken(storedToken)
          setUser(JSON.parse(storedUser))
        }
      } else {
        const localUser = localStorage.getItem('api_tester_local_user')
        if (localUser) {
          setUser(JSON.parse(localUser))
          setToken('mock-local-token')
        }
      }
      setLoading(false)
    }

    initAuth()
  }, [])

  // Register function
  const signup = async (name, email, password) => {
    setLoading(true)
    try {
      if (authMode === 'backend') {
        const response = await fetch(`${API_BASE_URL}/register`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Accept': 'application/json',
          },
          body: JSON.stringify({ name, email, password, password_confirmation: password }),
        })

        const data = await response.json()
        if (!response.ok) {
          throw new Error(data.message || 'Registration failed.')
        }

        setUser(data.user)
        setToken(data.token)
        localStorage.setItem('api_tester_backend_token', data.token)
        localStorage.setItem('api_tester_backend_user', JSON.stringify(data.user))
        return { success: true }
      } else {
        // Local/Mock implementation
        const users = JSON.parse(localStorage.getItem('api_tester_users') || '[]')
        if (users.find(u => u.email === email)) {
          throw new Error('Email is already registered in local storage.')
        }

        const newUser = { name, email, password }
        users.push(newUser)
        localStorage.setItem('api_tester_users', JSON.stringify(users))

        const userSession = { name, email }
        setUser(userSession)
        setToken('mock-local-token')
        localStorage.setItem('api_tester_local_user', JSON.stringify(userSession))
        return { success: true }
      }
    } catch (err) {
      return { success: false, error: err.message }
    } finally {
      setLoading(false)
    }
  }

  // Login function
  const login = async (email, password) => {
    setLoading(true)
    try {
      if (authMode === 'backend') {
        const response = await fetch(`${API_BASE_URL}/login`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Accept': 'application/json',
          },
          body: JSON.stringify({ email, password }),
        })

        const data = await response.json()
        if (!response.ok) {
          throw new Error(data.message || 'Invalid email or password.')
        }

        setUser(data.user)
        setToken(data.token)
        localStorage.setItem('api_tester_backend_token', data.token)
        localStorage.setItem('api_tester_backend_user', JSON.stringify(data.user))
        return { success: true }
      } else {
        // Local/Mock implementation
        const users = JSON.parse(localStorage.getItem('api_tester_users') || '[]')
        const foundUser = users.find(u => u.email === email && u.password === password)

        if (!foundUser) {
          throw new Error('Invalid email or password.')
        }

        const userSession = { name: foundUser.name, email: foundUser.email }
        setUser(userSession)
        setToken('mock-local-token')
        localStorage.setItem('api_tester_local_user', JSON.stringify(userSession))
        return { success: true }
      }
    } catch (err) {
      return { success: false, error: err.message }
    } finally {
      setLoading(false)
    }
  }

  // Logout function
  const logout = async () => {
    setLoading(true)
    try {
      if (authMode === 'backend' && token) {
        await fetch(`${API_BASE_URL}/logout`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Accept': 'application/json',
          },
        })
      }
    } catch (err) {
      console.error('Logout error on backend:', err)
    } finally {
      setUser(null)
      setToken(null)
      localStorage.removeItem('api_tester_backend_token')
      localStorage.removeItem('api_tester_backend_user')
      localStorage.removeItem('api_tester_local_user')
      setLoading(false)
    }
  }

  return (
    <AuthContext.Provider value={{ user, token, authMode, loading, login, signup, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}

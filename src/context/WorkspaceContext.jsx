import { createContext, useContext, useState, useEffect, useCallback } from 'react'
import { useAuth } from './AuthContext'

const WorkspaceContext = createContext(null)
const API_BASE_URL = 'http://localhost:8000/api'

export function WorkspaceProvider({ children }) {
  const { token, authMode } = useAuth()
  const [workspaces, setWorkspaces] = useState([])
  const [activeWorkspace, setActiveWorkspace] = useState(null)
  const [activeRequest, setActiveRequest] = useState(null)
  const [loadingWorkspaces, setLoadingWorkspaces] = useState(false)

  // Initialize and load workspaces based on authMode
  const loadWorkspaces = useCallback(async () => {
    setLoadingWorkspaces(true)
    try {
      if (authMode === 'backend' && token) {
        const response = await fetch(`${API_BASE_URL}/workspaces`, {
          method: 'GET',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Accept': 'application/json',
          },
        })
        if (response.ok) {
          const data = await response.json()
          setWorkspaces(data)
          // Restore active workspace if it exists, otherwise set first
          if (data.length > 0) {
            setActiveWorkspace((prev) => {
              const stillExists = prev ? data.find((w) => w.id === prev.id) : null
              return stillExists || data[0]
            })
          } else {
            setActiveWorkspace(null)
          }
        }
      } else {
        // Local mode
        const localData = localStorage.getItem('api_tester_local_workspaces')
        let parsed = []
        if (localData) {
          parsed = JSON.parse(localData)
        } else {
          // Initialize with a default workspace
          parsed = [
            {
              id: Date.now(),
              name: 'My Workspace',
              description: 'Your default workspace for testing APIs locally.',
              saved_requests: [],
            },
          ]
          localStorage.setItem('api_tester_local_workspaces', JSON.stringify(parsed))
        }
        setWorkspaces(parsed)
        if (parsed.length > 0) {
          setActiveWorkspace((prev) => {
            const stillExists = prev ? parsed.find((w) => w.id === prev.id) : null
            return stillExists || parsed[0]
          })
        } else {
          setActiveWorkspace(null)
        }
      }
    } catch (err) {
      console.error('Error loading workspaces:', err)
    } finally {
      setLoadingWorkspaces(false)
    }
  }, [authMode, token])

  // Reload when auth details change (with deferred microtask to avoid cascading renders warning)
  useEffect(() => {
    const timer = setTimeout(() => {
      loadWorkspaces()
      setActiveRequest(null)
    }, 0)
    return () => clearTimeout(timer)
  }, [authMode, token, loadWorkspaces])

  // Create Workspace
  const createWorkspace = async (name, description) => {
    try {
      if (authMode === 'backend' && token) {
        const response = await fetch(`${API_BASE_URL}/workspaces`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`,
            'Accept': 'application/json',
          },
          body: JSON.stringify({ name, description }),
        })
        if (!response.ok) throw new Error('Failed to create workspace on server')
        const newW = await response.json()
        setWorkspaces((prev) => [...prev, newW])
        setActiveWorkspace(newW)
        return { success: true }
      } else {
        const newW = {
          id: Date.now(),
          name,
          description,
          saved_requests: [],
        }
        const updated = [...workspaces, newW]
        localStorage.setItem('api_tester_local_workspaces', JSON.stringify(updated))
        setWorkspaces(updated)
        setActiveWorkspace(newW)
        return { success: true }
      }
    } catch (err) {
      console.error(err)
      return { success: false, error: err.message }
    }
  }

  // Update Workspace
  const updateWorkspace = async (id, name, description) => {
    try {
      if (authMode === 'backend' && token) {
        const response = await fetch(`${API_BASE_URL}/workspaces/${id}`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`,
            'Accept': 'application/json',
          },
          body: JSON.stringify({ name, description }),
        })
        if (!response.ok) throw new Error('Failed to update workspace on server')
        const updatedW = await response.json()
        setWorkspaces((prev) => prev.map((w) => (w.id === id ? updatedW : w)))
        setActiveWorkspace(updatedW)
        return { success: true }
      } else {
        const updated = workspaces.map((w) =>
          w.id === id ? { ...w, name, description } : w
        )
        localStorage.setItem('api_tester_local_workspaces', JSON.stringify(updated))
        setWorkspaces(updated)
        setActiveWorkspace(updated.find((w) => w.id === id))
        return { success: true }
      }
    } catch (err) {
      console.error(err)
      return { success: false, error: err.message }
    }
  }

  // Delete Workspace
  const deleteWorkspace = async (id) => {
    try {
      if (authMode === 'backend' && token) {
        const response = await fetch(`${API_BASE_URL}/workspaces/${id}`, {
          method: 'DELETE',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Accept': 'application/json',
          },
        })
        if (!response.ok) throw new Error('Failed to delete workspace on server')
      }
      
      const updated = workspaces.filter((w) => w.id !== id)
      if (authMode !== 'backend') {
        localStorage.setItem('api_tester_local_workspaces', JSON.stringify(updated))
      }
      setWorkspaces(updated)
      if (activeWorkspace && activeWorkspace.id === id) {
        setActiveWorkspace(updated.length > 0 ? updated[0] : null)
      }
      setActiveRequest(null)
      return { success: true }
    } catch (err) {
      console.error(err)
      return { success: false, error: err.message }
    }
  }

  // Save Request
  const saveRequest = async (requestData) => {
    if (!activeWorkspace) {
      return { success: false, error: 'No active workspace selected' }
    }

    try {
      if (authMode === 'backend' && token) {
        // If it's an existing saved request, update it
        if (activeRequest && activeRequest.id) {
          const response = await fetch(`${API_BASE_URL}/requests/${activeRequest.id}`, {
            method: 'PUT',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${token}`,
              'Accept': 'application/json',
            },
            body: JSON.stringify(requestData),
          })
          if (!response.ok) throw new Error('Failed to update request on server')
          const updatedReq = await response.json()
          
          const updatedWorkspaces = workspaces.map((w) => {
            if (w.id !== activeWorkspace.id) return w
            return {
              ...w,
              saved_requests: w.saved_requests.map((r) =>
                r.id === activeRequest.id ? updatedReq : r
              ),
            }
          })
          setWorkspaces(updatedWorkspaces)
          setActiveWorkspace(updatedWorkspaces.find((w) => w.id === activeWorkspace.id))
          setActiveRequest(updatedReq)
          return { success: true, request: updatedReq }
        } else {
          // Create new request
          const response = await fetch(`${API_BASE_URL}/workspaces/${activeWorkspace.id}/requests`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${token}`,
              'Accept': 'application/json',
            },
            body: JSON.stringify(requestData),
          })
          if (!response.ok) throw new Error('Failed to save request on server')
          const newReq = await response.json()
          
          const updatedWorkspaces = workspaces.map((w) => {
            if (w.id !== activeWorkspace.id) return w
            return {
              ...w,
              saved_requests: [...w.saved_requests, newReq],
            }
          })
          setWorkspaces(updatedWorkspaces)
          setActiveWorkspace(updatedWorkspaces.find((w) => w.id === activeWorkspace.id))
          setActiveRequest(newReq)
          return { success: true, request: newReq }
        }
      } else {
        // Local storage saving
        const localWorkspaces = [...workspaces]
        const wIdx = localWorkspaces.findIndex((w) => w.id === activeWorkspace.id)
        if (wIdx === -1) throw new Error('Workspace not found locally')

        let savedReq
        if (activeRequest && activeRequest.id) {
          savedReq = { ...requestData, id: activeRequest.id }
          localWorkspaces[wIdx].saved_requests = localWorkspaces[wIdx].saved_requests.map((r) =>
            r.id === activeRequest.id ? savedReq : r
          )
        } else {
          savedReq = { ...requestData, id: Date.now() }
          localWorkspaces[wIdx].saved_requests.push(savedReq)
        }

        localStorage.setItem('api_tester_local_workspaces', JSON.stringify(localWorkspaces))
        setWorkspaces(localWorkspaces)
        setActiveWorkspace(localWorkspaces[wIdx])
        setActiveRequest(savedReq)
        return { success: true, request: savedReq }
      }
    } catch (err) {
      console.error(err)
      return { success: false, error: err.message }
    }
  }

  // Delete Request
  const deleteRequest = async (requestId) => {
    if (!activeWorkspace) return { success: false, error: 'No active workspace' }

    try {
      if (authMode === 'backend' && token) {
        const response = await fetch(`${API_BASE_URL}/requests/${requestId}`, {
          method: 'DELETE',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Accept': 'application/json',
          },
        })
        if (!response.ok) throw new Error('Failed to delete request from server')
      }

      const updated = workspaces.map((w) => {
        if (w.id !== activeWorkspace.id) return w
        return {
          ...w,
          saved_requests: w.saved_requests.filter((r) => r.id !== requestId),
        }
      })

      if (authMode !== 'backend') {
        localStorage.setItem('api_tester_local_workspaces', JSON.stringify(updated))
      }
      setWorkspaces(updated)
      setActiveWorkspace(updated.find((w) => w.id === activeWorkspace.id))

      if (activeRequest && activeRequest.id === requestId) {
        setActiveRequest(null)
      }
      return { success: true }
    } catch (err) {
      console.error(err)
      return { success: false, error: err.message }
    }
  }

  const resetActiveRequest = () => {
    setActiveRequest(null)
  }

  return (
    <WorkspaceContext.Provider
      value={{
        workspaces,
        activeWorkspace,
        setActiveWorkspace,
        activeRequest,
        setActiveRequest,
        loadingWorkspaces,
        loadWorkspaces,
        createWorkspace,
        updateWorkspace,
        deleteWorkspace,
        saveRequest,
        deleteRequest,
        resetActiveRequest,
      }}
    >
      {children}
    </WorkspaceContext.Provider>
  )
}

export function useWorkspace() {
  const context = useContext(WorkspaceContext)
  if (!context) {
    throw new Error('useWorkspace must be used within a WorkspaceProvider')
  }
  return context
}

import React, { useState, useEffect } from 'react'
import axios from 'axios'
import Login from './components/Login'
import Dashboard from './components/Dashboard'
import AdminPage from './components/AdminPage'
import UserPage from './components/UserPage'
import ReceptionistPage from './components/ReceptionistPage'

const API_URL = 'http://localhost:4000'

// LocalStorage keys
const STORAGE_KEYS = {
  USER: 'slf_user',
  SELECTED_ROLE: 'slf_selected_role',
  USER_ROLE: 'slf_user_role'
}

export default function App() {
  const [user, setUser] = useState(null)
  const [selectedRole, setSelectedRole] = useState(null)
  const [userRole, setUserRole] = useState(null)
  const [loadingRole, setLoadingRole] = useState(false)
  const [isLoading, setIsLoading] = useState(true)

  // Fetch user role from backend
  const fetchUserRole = async (srn) => {
    try {
      setLoadingRole(true)
      const res = await axios.get(`${API_URL}/auth/user/${srn}`)
      setUserRole(res.data.role)
    } catch (err) {
      setUserRole('user') // default role
    } finally {
      setLoadingRole(false)
    }
  }

  // Load user data from localStorage on mount
  useEffect(() => {
    const loadStoredUser = async () => {
      try {
        const storedUser = localStorage.getItem(STORAGE_KEYS.USER)
        const storedRole = localStorage.getItem(STORAGE_KEYS.SELECTED_ROLE)
        const storedUserRole = localStorage.getItem(STORAGE_KEYS.USER_ROLE)

        if (storedUser) {
          const userData = JSON.parse(storedUser)
          setUser(userData)
          
          if (storedRole) {
            setSelectedRole(storedRole)
          }
          
          if (storedUserRole) {
            setUserRole(storedUserRole)
          } else if (userData.srn) {
            // Fetch user role if not stored
            await fetchUserRole(userData.srn)
          }
        }
      } catch (err) {
        console.error('Error loading stored user:', err)
        // Clear corrupted data
        localStorage.removeItem(STORAGE_KEYS.USER)
        localStorage.removeItem(STORAGE_KEYS.SELECTED_ROLE)
        localStorage.removeItem(STORAGE_KEYS.USER_ROLE)
      } finally {
        setIsLoading(false)
      }
    }

    loadStoredUser()
  }, [])

  // Save user data to localStorage whenever it changes
  useEffect(() => {
    if (user) {
      localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(user))
    } else {
      localStorage.removeItem(STORAGE_KEYS.USER)
    }
  }, [user])

  useEffect(() => {
    if (selectedRole) {
      localStorage.setItem(STORAGE_KEYS.SELECTED_ROLE, selectedRole)
    } else {
      localStorage.removeItem(STORAGE_KEYS.SELECTED_ROLE)
    }
  }, [selectedRole])

  useEffect(() => {
    if (userRole) {
      localStorage.setItem(STORAGE_KEYS.USER_ROLE, userRole)
    } else {
      localStorage.removeItem(STORAGE_KEYS.USER_ROLE)
    }
  }, [userRole])

  const handleLogin = async (userData) => {
    setUser(userData)
    await fetchUserRole(userData.srn)
  }

  const handleLogout = () => {
    // Clear all stored data
    localStorage.removeItem(STORAGE_KEYS.USER)
    localStorage.removeItem(STORAGE_KEYS.SELECTED_ROLE)
    localStorage.removeItem(STORAGE_KEYS.USER_ROLE)
    
    // Clear state
    setUser(null)
    setSelectedRole(null)
    setUserRole(null)
  }

  const handleRoleSelection = (role) => {
    setSelectedRole(role)
  }

  // Show loading state while checking stored user
  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 flex items-center justify-center">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-16 w-16 border-4 border-blue-500 border-t-transparent mb-4"></div>
          <p className="text-gray-600 text-lg font-medium">Loading...</p>
        </div>
      </div>
    )
  }

  // Show role selection screen if user is logged in but hasn't selected a role
  if (user && !selectedRole) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white rounded-2xl shadow-2xl border border-gray-100 p-8">
          <div className="text-center mb-8">
            {/* <div className="inline-flex items-center justify-center w-20 h-20 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-2xl mb-4 shadow-lg">
              <span className="text-4xl">🎯</span>
            </div> */}
            <h1 className="text-3xl font-bold bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent mb-2">
              Smart Lost & Found
            </h1>
            <p className="text-gray-600 mb-2">Select your role to continue</p>
            <p className="text-sm text-gray-500">Welcome, <span className="font-semibold text-gray-700">{user.srn}</span></p>
          </div>

          <div className="space-y-3 mb-6">
            <button
              onClick={() => handleRoleSelection('user')}
              className="w-full px-6 py-4 bg-gradient-to-r from-blue-500 to-blue-600 text-white rounded-xl hover:from-blue-600 hover:to-blue-700 font-semibold shadow-md hover:shadow-lg transition-all duration-200 flex items-center justify-center gap-3"
            >
              <span className="text-2xl"></span>
              <span>User</span>
            </button>
            <button
              onClick={() => handleRoleSelection('receptionist')}
              className="w-full px-6 py-4 bg-gradient-to-r from-green-500 to-emerald-600 text-white rounded-xl hover:from-green-600 hover:to-emerald-700 font-semibold shadow-md hover:shadow-lg transition-all duration-200 flex items-center justify-center gap-3"
            >
              <span className="text-2xl"></span>
              <span>Receptionist</span>
            </button>
            <button
              onClick={() => handleRoleSelection('admin')}
              className="w-full px-6 py-4 bg-gradient-to-r from-purple-500 to-pink-600 text-white rounded-xl hover:from-purple-600 hover:to-pink-700 font-semibold shadow-md hover:shadow-lg transition-all duration-200 flex items-center justify-center gap-3"
            >
              <span className="text-2xl"></span>
              <span>Admin</span>
            </button>
          </div>

          <button
            onClick={handleLogout}
            className="w-full px-6 py-3 bg-gray-100 text-gray-700 rounded-xl hover:bg-gray-200 font-semibold transition-all duration-200"
          >
            Logout
          </button>
        </div>
      </div>
    )
  }

  // Show selected role page
  if (user && selectedRole) {
    if (selectedRole === 'admin') {
      return <AdminPage user={user} onLogout={handleLogout} />
    } else if (selectedRole === 'receptionist') {
      return <ReceptionistPage user={user} onLogout={handleLogout} />
    } else if (selectedRole === 'user') {
      return <UserPage user={user} onLogout={handleLogout} />
    }
  }

  // Show login page
  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 flex items-center justify-center p-4">
      <div className="max-w-md w-full">
        <div className="text-center mb-8">
          {/* <div className="inline-flex items-center justify-center w-24 h-24 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-3xl mb-6 shadow-2xl">
            <span className="text-5xl">🔍</span>
          </div> */}
          {/* <h1 className="text-5xl font-bold bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent mb-3">
            Smart Lost & Found
          </h1> */}
          {/* <p className="text-gray-600 text-lg">Find your lost items or report found items</p> */}
        </div>
        <Login onLogin={handleLogin} />
      </div>
    </div>
  )
}

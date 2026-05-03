import React, { useState, useEffect } from 'react'
import axios from 'axios'
import Modal from './Modal'

const API_URL = 'http://localhost:4000'

export default function AdminPage({ user, onLogout }) {
  const [activeTab, setActiveTab] = useState('stats')
  const [stats, setStats] = useState(null)
  const [lostItems, setLostItems] = useState([])
  const [foundItems, setFoundItems] = useState([])
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [modal, setModal] = useState({ isOpen: false, title: '', message: '', type: 'info', showCancel: false, onConfirm: null })

  // Fetch stats
  useEffect(() => {
    const fetchStats = async () => {
      try {
        const res = await axios.get(`${API_URL}/stats`)
        setStats(res.data)
        setError(null)
      } catch (err) {
        setError('Failed to fetch stats')
        console.error(err)
      }
    }

    if (activeTab === 'stats') {
      fetchStats()
    }
  }, [activeTab])

  // Fetch items
  useEffect(() => {
    const fetchItems = async () => {
      try {
        setLoading(true)
        if (activeTab === 'lost') {
          const res = await axios.get(`${API_URL}/items/lost`)
          setLostItems(res.data)
        } else if (activeTab === 'found') {
          const res = await axios.get(`${API_URL}/items/found`)
          setFoundItems(res.data)
        }
        setError(null)
      } catch (err) {
        setError('Failed to fetch items')
        console.error(err)
      } finally {
        setLoading(false)
      }
    }

    if (activeTab === 'lost' || activeTab === 'found') {
      fetchItems()
    }
  }, [activeTab])

  // Delete item
  const handleDeleteItem = async (id, type) => {
    setModal({
      isOpen: true,
      title: 'Confirm Delete',
      message: 'Are you sure you want to delete this item?',
      type: 'info',
      showCancel: true,
      onConfirm: async () => {
        try {
          await axios.delete(`${API_URL}/items/${id}`)
          if (type === 'lost') {
            setLostItems(lostItems.filter(item => item._id !== id))
          } else {
            setFoundItems(foundItems.filter(item => item._id !== id))
          }
          setModal({ isOpen: true, title: 'Success', message: 'Item deleted successfully', type: 'success' })
        } catch (err) {
          setModal({ isOpen: true, title: 'Error', message: 'Failed to delete item', type: 'error' })
          console.error(err)
        }
      }
    })
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Modal
        isOpen={modal.isOpen}
        onClose={() => setModal({ ...modal, isOpen: false })}
        title={modal.title}
        message={modal.message}
        type={modal.type}
        showCancel={modal.showCancel}
        onConfirm={modal.onConfirm}
      />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {/* Header */}
        <div className="bg-white rounded border border-gray-300 p-4 mb-6">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div>
              <h1 className="text-2xl font-bold text-gray-800">
                Admin Dashboard
              </h1>
              <p className="text-gray-600 mt-1 text-sm">System overview and management</p>
            </div>
            <div className="flex items-center gap-2">
              <div className="px-3 py-2 bg-gray-100 rounded text-gray-700 text-sm">
                {user.srn}
              </div>
              <button
                onClick={onLogout}
                className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded text-sm font-medium"
              >
                Logout
              </button>
            </div>
          </div>
        </div>

        {error && (
          <div className="mb-6 p-3 bg-red-50 border border-red-300 rounded">
            <p className="text-red-700 text-sm">{error}</p>
          </div>
        )}

        {/* Tabs */}
        <div className="bg-white rounded border border-gray-300 mb-4 overflow-hidden">
          <div className="flex gap-1 p-1 bg-gray-100 overflow-x-auto">
            <button
              onClick={() => setActiveTab('stats')}
              className={`px-4 py-2 font-medium rounded text-sm whitespace-nowrap ${
                activeTab === 'stats'
                  ? 'bg-purple-600 text-white'
                  : 'text-gray-700 hover:bg-gray-200'
              }`}
            >
              Statistics
            </button>
            <button
              onClick={() => setActiveTab('lost')}
              className={`px-4 py-2 font-medium rounded text-sm whitespace-nowrap ${
                activeTab === 'lost'
                  ? 'bg-purple-600 text-white'
                  : 'text-gray-700 hover:bg-gray-200'
              }`}
            >
              Lost Items
            </button>
            <button
              onClick={() => setActiveTab('found')}
              className={`px-4 py-2 font-medium rounded text-sm whitespace-nowrap ${
                activeTab === 'found'
                  ? 'bg-purple-600 text-white'
                  : 'text-gray-700 hover:bg-gray-200'
              }`}
            >
              Found Items
            </button>
          </div>
        </div>

        {/* Statistics Tab */}
        {activeTab === 'stats' && stats && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {/* Lost Items Stats */}
            <div className="bg-white p-4 rounded border border-gray-300">
              <div className="mb-3">
                <h2 className="text-lg font-bold text-gray-800">Lost Items</h2>
              </div>
              <div className="space-y-2">
                <div className="flex justify-between items-center p-2 bg-gray-50 rounded">
                  <span className="text-gray-700 text-sm">Total:</span>
                  <span className="font-bold text-lg text-red-600">{stats.lost.total}</span>
                </div>
                <div className="flex justify-between items-center p-2 bg-gray-50 rounded">
                  <span className="text-gray-700 text-sm">Open:</span>
                  <span className="font-bold text-yellow-600">{stats.lost.open}</span>
                </div>
                <div className="flex justify-between items-center p-2 bg-gray-50 rounded">
                  <span className="text-gray-700 text-sm">Claimed:</span>
                  <span className="font-bold text-green-600">{stats.lost.claimed}</span>
                </div>
              </div>
            </div>

            {/* Found Items Stats */}
            <div className="bg-white p-4 rounded border border-gray-300">
              <div className="mb-3">
                <h2 className="text-lg font-bold text-gray-800">Found Items</h2>
              </div>
              <div className="space-y-2">
                <div className="flex justify-between items-center p-2 bg-gray-50 rounded">
                  <span className="text-gray-700 text-sm">Total:</span>
                  <span className="font-bold text-lg text-green-600">{stats.found.total}</span>
                </div>
                <div className="flex justify-between items-center p-2 bg-gray-50 rounded">
                  <span className="text-gray-700 text-sm">Open:</span>
                  <span className="font-bold text-yellow-600">{stats.found.open}</span>
                </div>
                <div className="flex justify-between items-center p-2 bg-gray-50 rounded">
                  <span className="text-gray-700 text-sm">Claimed:</span>
                  <span className="font-bold text-green-600">{stats.found.claimed}</span>
                </div>
              </div>
            </div>

            {/* System Stats */}
            <div className="bg-white p-4 rounded border border-gray-300">
              <div className="mb-3">
                <h2 className="text-lg font-bold text-gray-800">System</h2>
              </div>
              <div className="space-y-2">
                <div className="flex justify-between items-center p-2 bg-gray-50 rounded">
                  <span className="text-gray-700 text-sm">Total Users:</span>
                  <span className="font-bold text-lg text-blue-600">{stats.totalUsers}</span>
                </div>
                <div className="flex justify-between items-center p-2 bg-gray-50 rounded">
                  <span className="text-gray-700 text-sm">Total Items:</span>
                  <span className="font-bold text-indigo-600">{stats.lost.total + stats.found.total}</span>
                </div>
                <div className="flex justify-between items-center p-2 bg-gray-50 rounded">
                  <span className="text-gray-700 text-sm">Pending Claims:</span>
                  <span className="font-bold text-orange-600">{stats.pendingClaims || 0}</span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Lost Items Tab */}
        {activeTab === 'lost' && (
          <div>
            <h2 className="text-xl font-bold text-gray-800 mb-4">All Lost Items ({lostItems.length})</h2>
            {loading ? (
              <div className="text-center py-8">
                <p className="text-gray-500">Loading...</p>
              </div>
            ) : lostItems.length === 0 ? (
              <div className="text-center py-12 bg-white rounded border border-gray-300">
                <p className="text-gray-500">No lost items reported</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {lostItems.map(item => (
                  <div key={item._id} className="bg-white rounded border border-gray-300 p-4">
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex-1">
                        <h3 className="text-lg font-bold text-gray-800 mb-2">{item.itemName}</h3>
                        <div className="flex flex-wrap gap-2 mb-2">
                          <span className="px-2 py-1 bg-red-100 text-red-700 rounded text-xs">
                            {item.category}
                          </span>
                          <span className={`px-2 py-1 rounded text-xs text-white ${
                            item.status === 'open' ? 'bg-yellow-500' : 'bg-green-500'
                          }`}>
                            {item.status}
                          </span>
                        </div>
                      </div>
                    </div>
                    
                    <div className="space-y-1 mb-3 text-sm text-gray-600">
                      <div>Location: {item.location}</div>
                      <div>Reported by: {item.reportedBy}</div>
                      {item.description && (
                        <p>{item.description}</p>
                      )}
                    </div>
                    
                    {item.claimedBy && (
                      <div className="mb-3 p-2 bg-green-50 border border-green-300 rounded text-sm text-green-700">
                        Claimed by {item.claimedBy}
                      </div>
                    )}
                    
                    <div className="flex items-center justify-between mt-3 pt-3 border-t border-gray-200">
                      <p className="text-xs text-gray-400">Created: {new Date(item.createdAt).toLocaleString()}</p>
                      <button
                        onClick={() => handleDeleteItem(item._id, 'lost')}
                        className="px-3 py-1 bg-red-600 hover:bg-red-700 text-white rounded text-sm font-medium"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Found Items Tab */}
        {activeTab === 'found' && (
          <div>
            <h2 className="text-xl font-bold text-gray-800 mb-4">All Found Items ({foundItems.length})</h2>
            {loading ? (
              <div className="text-center py-8">
                <p className="text-gray-500">Loading...</p>
              </div>
            ) : foundItems.length === 0 ? (
              <div className="text-center py-12 bg-white rounded border border-gray-300">
                <p className="text-gray-500">No found items reported</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {foundItems.map(item => (
                  <div key={item._id} className="bg-white rounded border border-gray-300 p-4">
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex-1">
                        <h3 className="text-lg font-bold text-gray-800 mb-2">{item.itemName}</h3>
                        <div className="flex flex-wrap gap-2 mb-2">
                          <span className="px-2 py-1 bg-green-100 text-green-700 rounded text-xs">
                            {item.category}
                          </span>
                          <span className={`px-2 py-1 rounded text-xs text-white ${
                            item.status === 'open' ? 'bg-yellow-500' : 'bg-green-500'
                          }`}>
                            {item.status}
                          </span>
                        </div>
                      </div>
                    </div>
                    
                    <div className="space-y-1 mb-3 text-sm text-gray-600">
                      <div>Location: {item.location}</div>
                      <div>Reported by: {item.reportedBy}</div>
                      {item.description && (
                        <p>{item.description}</p>
                      )}
                    </div>
                    
                    {item.claimedBy && (
                      <div className="mb-3 p-2 bg-green-50 border border-green-300 rounded text-sm text-green-700">
                        Claimed by {item.claimedBy}
                      </div>
                    )}
                    
                    <div className="flex items-center justify-between mt-3 pt-3 border-t border-gray-200">
                      <p className="text-xs text-gray-400">Created: {new Date(item.createdAt).toLocaleString()}</p>
                      <button
                        onClick={() => handleDeleteItem(item._id, 'found')}
                        className="px-3 py-1 bg-red-600 hover:bg-red-700 text-white rounded text-sm font-medium"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
